const fs=require('node:fs'),vm=require('node:vm');
fs.mkdirSync('.work',{recursive:true});
vm.runInThisContext(fs.readFileSync('shaders.js','utf8'));
vm.runInThisContext(fs.readFileSync('atmosphere.js','utf8'));
const sources={'advect.frag':transport,'div.frag':divergence,'pressure.frag':relaxPressure,'project.frag':projectFlow,'lightFlow.frag':lightFlow,'depth.vert':vertex(true),'scene.vert':vertex(false),'screen.vert':screenVertex,'shadow.frag':reflectFS,'reflection.frag':reflection,'opaque.frag':surface,'post.frag':post,'medium.frag':medium,'motes.vert':moteVertex,'motes.frag':moteFragment,'resolve.frag':temporal,'optics.frag':lens};
for(const [file,src] of Object.entries(sources))fs.writeFileSync('.work/'+file,src);
