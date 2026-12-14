const fs = require('node:fs');
const native = require('../.work/native.node');
const enums = {};
const headers = fs.readFileSync('/usr/include/GLES3/gl3.h', 'utf8');
for (const m of headers.matchAll(/^#define GL_(\w+)\s+(0x[\dA-Fa-f]+|[01])\b/gm)) enums[m[1]] = Number(m[2]);

function context(width,height) {
  native('initialize',width,height);
  const api = {
    ...enums,
    getExtension(name) {
      if (name==='EXT_texture_filter_anisotropic') return {TEXTURE_MAX_ANISOTROPY_EXT:0x84FE,MAX_TEXTURE_MAX_ANISOTROPY_EXT:0x84FF};
      return name==='EXT_color_buffer_float';
    },
    shaderSource:(s,src)=>native('shaderSource',s,src),
    getUniformLocation:(p,k)=>{
      const loc=native('getUniformLocation',p,k);
      return loc<0?null:loc;
    },
    texImage2D(...args) {
      if(args.length===6) {
        const [target,level,fmt,type,mode,img]=args;
        return native('texImage2D',target,level,fmt,img.width,img.height,0,type,mode,img.pixels);
      }
      if(args.at(-1)===null)args.pop();
      return native('texImage2D',...args);
    },
    bufferData:(type,data,usage)=>native('bufferData',type,data.byteLength,data,usage),
    uniform1i:(l,a)=>{ if(l!==null)native('uniform1i',l,a); },
    uniform2fv:(l,a)=>native('uniform2f',l,...a),
    uniform3fv:(l,a)=>native('uniform3f',l,...a),
    uniform4fv:(l,a)=>native('uniform4f',l,...a),
    save:path=>native('save',width,height,path),
  };
  return new Proxy(api,{get(obj,k){
    if(k in obj)return obj[k];
    if(k.toUpperCase()===k)throw Error('Missing enum '+k);
    return (...args)=>native(k,...args.map(x=>typeof x==='boolean'?+x:x));
  }});
}
function decode(src,w,h){
  const bytes=Buffer.from(src.split(',')[1],'base64');
  return {width:w,height:h,pixels:native('decode',bytes,bytes.length,w,h)};
}
module.exports={context,decode};
