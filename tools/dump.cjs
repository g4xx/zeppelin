const fs=require('node:fs'),vm=require('node:vm');
for(const [,file] of fs.readFileSync('index.html','utf8').matchAll(/src="(.*?\.js)"/g)){
  if(!['game.js','render.js','assets.js','shaders.js','atmosphere.js'].includes(file))
    vm.runInThisContext(fs.readFileSync(file,'utf8'),{filename:file});
}
for(const [k,fn] of Object.entries({town:avenue,ship:ship})){
  const a=mesh(fn);
  if(!a.every(Number.isFinite)||a.length%(3*stride)) throw Error('invalid '+k+' data');
  fs.writeFileSync('tools/'+k+'.tmp',Buffer.from(a.buffer,a.byteOffset,a.byteLength));
  console.log(k,a.length/(3*stride),'triangles');
}
