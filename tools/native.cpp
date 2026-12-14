// Node binding for the subset of WebGL used by Dustfall. Only the offline
// preview uses this file. The game has no native dependencies.
#include <node_api.h>
#include <GLES3/gl3.h>
#include <EGL/egl.h>
#include <png.h>
#include <jpeglib.h>
#include <cstdio>
#include <cstdlib>
#include <stdexcept>
#include <string>
#include <vector>
#include <algorithm>
using std::string;
static napi_value js(napi_env env,double d){
    napi_value n;napi_create_double(env,d,&n);return n;
}
static string str(napi_env env,napi_value n){
    size_t len=0;napi_get_value_string_utf8(env,n,nullptr,0,&len);
    string s(len,0);napi_get_value_string_utf8(env,n,s.data(),len+1,&len);
    return s;
}
static napi_value bind(napi_env env,napi_callback_info info){
    size_t argc=16; napi_value argv[16]{};
    napi_get_cb_info(env,info,&argc,argv,nullptr,nullptr);
    auto name=str(env,argv[0]);
    auto fail=[&](string why)->napi_value{napi_throw_error(env,nullptr,(name+" "+why).c_str());return nullptr;};
    auto data=[&](int i,size_t minimum)->void*{
        napi_typedarray_type type;size_t length;void* ptr=nullptr;
        if(napi_get_typedarray_info(env,argv[i],&type,&length,&ptr,nullptr,nullptr)!=napi_ok)
            throw std::runtime_error("expected typed array");
        if(type==napi_float32_array||type==napi_uint32_array)length*=4;
        if(length<minimum)throw std::runtime_error("insufficient bytes");
        return ptr;
    };
    double v[16]={};
    for(size_t i=1;i<argc;i++)napi_get_value_double(env,argv[i],v+i);
    unsigned a=v[1],b=v[2],c=v[3],d=v[4],e=v[5],f=v[6],g=v[7],h=v[8];
    GLuint id=0;
    try{
        if(name=="initialize"){
            auto dis=eglGetDisplay(EGL_DEFAULT_DISPLAY);
            if(!eglInitialize(dis,nullptr,nullptr))return fail("eglInitialize");
            EGLConfig cfg;EGLint count;
            EGLint opts[]={EGL_SURFACE_TYPE,EGL_PBUFFER_BIT,EGL_RENDERABLE_TYPE,EGL_OPENGL_ES3_BIT,
                EGL_RED_SIZE,8,EGL_GREEN_SIZE,8,EGL_BLUE_SIZE,8,EGL_ALPHA_SIZE,8,EGL_NONE};
            EGLint ctx_opts[]={EGL_CONTEXT_CLIENT_VERSION,3,EGL_NONE};
            EGLint size[]={EGL_WIDTH,(int)a,EGL_HEIGHT,(int)b,EGL_NONE};
            if(!eglChooseConfig(dis,opts,&cfg,1,&count)||count==0)return fail("no framebuffer");
            auto ctx=eglCreateContext(dis,cfg,EGL_NO_CONTEXT,ctx_opts);
            auto win=eglCreatePbufferSurface(dis,cfg,size);
            if(!eglMakeCurrent(dis,win,win,ctx))return fail("eglMakeCurrent");
        }else if(name=="decode"){
            // Decode the same embedded JPEG/PNG bytes the browser loads.
            auto bytes=(unsigned char*)data(1,b);void* pixels; napi_value out;
            if(bytes[0]==0xff){
                jpeg_decompress_struct j{};jpeg_error_mgr err{};
                j.err=jpeg_std_error(&err);jpeg_create_decompress(&j);
                jpeg_mem_src(&j,bytes,b);jpeg_read_header(&j,TRUE);
                j.out_color_space=JCS_EXT_RGBA;jpeg_start_decompress(&j);
                if(c!=j.output_width||d!=j.output_height)return fail("mismatched JPEG size");
                napi_create_buffer(env,c*d*4,&pixels,&out);
                while(j.output_scanline<d){
                    JSAMPROW row=(unsigned char*)pixels+c*j.output_scanline*4;
                    jpeg_read_scanlines(&j,&row,1);
                }
                jpeg_finish_decompress(&j);jpeg_destroy_decompress(&j);
            }else{
                png_image im{};im.version=PNG_IMAGE_VERSION;
                if(!png_image_begin_read_from_memory(&im,bytes,b))return fail("png header");
                if(c!=im.width||d!=im.height)return fail("mismatched PNG size");
                im.format=PNG_FORMAT_RGBA;
                napi_create_buffer(env,PNG_IMAGE_SIZE(im),&pixels,&out);
                if(!png_image_finish_read(&im,nullptr,pixels,0,nullptr))return fail("bad png");
                png_image_free(&im);
            }
            return out;
        }else if(name=="readFloat"){
            if(a>4096||b>4096)return fail("readback bounds");
            glReadPixels(0,0,a,b,GL_RGBA,GL_FLOAT,data(3,16*size_t(a)*b));
        }else if(name=="save"){
            string path=str(env,argv[3]); std::vector<unsigned char> row(4*a*b);
            glReadPixels(0,0,a,b,GL_RGBA,GL_UNSIGNED_BYTE,row.data());
            if(glGetError())return fail("readback");
            png_image im{};im.version=PNG_IMAGE_VERSION;im.width=a;im.height=b;im.format=PNG_FORMAT_RGBA;
            if(!png_image_write_to_file(&im,path.c_str(),false,row.data(),-4*int(a),nullptr))return fail("png");
        }else if(name=="createProgram")id=glCreateProgram();
        else if(name=="createShader")id=glCreateShader(a);
        else if(name=="shaderSource"){
            string source=str(env,argv[2]);auto ptr=source.c_str();glShaderSource(a,1,&ptr,nullptr);
        }else if(name=="compileShader"||name=="linkProgram"){
            int ok;char log[4096]={};
            if(name=="compileShader"){
                glCompileShader(a);glGetShaderiv(a,GL_COMPILE_STATUS,&ok);
                if(!ok)glGetShaderInfoLog(a,sizeof(log),nullptr,log);
            }else{
                glLinkProgram(a);glGetProgramiv(a,GL_LINK_STATUS,&ok);
                if(!ok)glGetProgramInfoLog(a,sizeof(log),nullptr,log);
            }
            if(!ok)return fail(log);
        }else if(name=="getShaderParameter"||name=="getProgramParameter")return js(env,1);
        else if(name=="attachShader")glAttachShader(a,b);
        else if(name=="deleteShader")glDeleteShader(a);
        else if(name=="createVertexArray")glGenVertexArrays(1,&id);
        else if(name=="bindVertexArray")glBindVertexArray(a);
        else if(name=="createBuffer")glGenBuffers(1,&id);
        else if(name=="bindBuffer")glBindBuffer(a,b);
        else if(name=="bufferData")glBufferData(a,b,data(3,b),d);
        else if(name=="enableVertexAttribArray")glEnableVertexAttribArray(a);
        else if(name=="vertexAttribPointer")glVertexAttribPointer(a,b,c,d,e,(void*)(uintptr_t)f);
        else if(name=="createFramebuffer")glGenFramebuffers(1,&id);
        else if(name=="bindFramebuffer")glBindFramebuffer(a,b);
        else if(name=="framebufferTexture2D")glFramebufferTexture2D(a,b,c,d,e);
        else if(name=="checkFramebufferStatus")id=glCheckFramebufferStatus(a);
        else if(name=="createTexture")glGenTextures(1,&id);
        else if(name=="bindTexture")glBindTexture(a,b);
        else if(name=="texImage2D"){
            int size=g==GL_RED?1:g==GL_RG?2:g==GL_RGB?3:4;
            glTexImage2D(a,b,c,d,e,f,g,h,argc>9?data(9,size_t(d)*e*size):nullptr);
        }else if(name=="texImage3D"){
            int size=h==GL_RED?1:h==GL_RGB?3:4;
            glTexImage3D(a,b,c,d,e,f,g,h,v[9],data(10,size_t(d)*e*f*size));
        }else if(name=="generateMipmap")glGenerateMipmap(a);
        else if(name=="texParameteri")glTexParameteri(a,b,(int)v[3]);
        else if(name=="texParameterf")glTexParameterf(a,b,v[3]);
        else if(name=="activeTexture")glActiveTexture(a);
        else if(name=="deleteFramebuffer")glDeleteFramebuffers(1,&a);
        else if(name=="deleteTexture")glDeleteTextures(1,&a);
        else if(name=="getParameter"){GLint x;glGetIntegerv(a,&x);id=x;}
        else if(name=="viewport")glViewport(a,b,c,d);
        else if(name=="clearColor")glClearColor(v[1],v[2],v[3],v[4]);
        else if(name=="clear")glClear(a);
        else if(name=="enable")glEnable(a);
        else if(name=="disable")glDisable(a);
        else if(name=="blendFunc")glBlendFunc(a,b);
        else if(name=="depthFunc")glDepthFunc(a);
        else if(name=="depthMask")glDepthMask(a);
        else if(name=="pixelStorei")glPixelStorei(a,b);
        else if(name=="useProgram")glUseProgram(a);
        else if(name=="getUniformLocation")return js(env,glGetUniformLocation(a,str(env,argv[2]).c_str()));
        else if(name=="uniform1f")glUniform1f(a,v[2]);
        else if(name=="uniform1i")glUniform1i(a,b);
        else if(name=="uniform2f")glUniform2f(a,v[2],v[3]);
        else if(name=="uniform3f")glUniform3f(a,v[2],v[3],v[4]);
        else if(name=="uniform4f")glUniform4f(a,v[2],v[3],v[4],v[5]);
        else if(name=="drawArrays")glDrawArrays(a,b,c);
        else if(name=="drawElements")glDrawElements(a,b,c,(void*)(uintptr_t)d);
        else return fail("not implemented");
    }catch(const std::exception&ex){return fail(ex.what());}
    GLenum err=glGetError();
    if(err)return fail("OpenGL ES error "+std::to_string(err));
    return js(env,id);
}
static napi_value init(napi_env env,napi_value){
    napi_value run;napi_create_function(env,"gl",NAPI_AUTO_LENGTH,bind,nullptr,&run);
    return run;
}
NAPI_MODULE(NODE_GYP_MODULE_NAME,init)
