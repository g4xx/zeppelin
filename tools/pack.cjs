const fs=require('node:fs');
const bytes=f=>fs.readFileSync(f).toString('base64');
const maps={sizes:{},spanX:36,contact:bytes('tools/contact.tmp'),cloud:bytes('tools/cloud.tmp')};
// A second channel in the contact mask stores the continuous pavement
// elevation below the water plane. 5 cm samples share its UV transform.
require('node:vm').runInThisContext(fs.readFileSync('ground.js','utf8'));
const groundSamples=Buffer.alloc(400*2048);
for(let row=0;row<2048;row++)for(let col=0;col<400;col++){
  const y=roadHeight((col+.5)/20-10,12-(row+.5)/20);
  groundSamples[row*400+col]=Math.round(255*Math.max(0,Math.min(1,.5+3*y)));
}
maps.elevation=groundSamples.toString('base64');
for(const name of ['albedo','plants','ruin','earth','print','detail','asphalt','relay']){
  const png=name==='plants';
  const file=png?'art/plants.png':'.work/'+name+'.jpg';
  maps.sizes[name]=[1254,1254];
  maps[name]='data:image/'+(png?'png':'jpeg')+';base64,'+bytes(file);
}
// The fine and city-wide volumes each use two bricks side by side. Duplicate
// the seam for trilinear sampling and stack the five lighting bands along Y.
// This keeps all three extents within WebGL 2's guaranteed size of 256.
const records=fs.readFileSync('.work/light.bin');
if(records.length!==64*32*480*20)throw Error('Incorrect probe count');
const field=Buffer.alloc(128*232*242*4);
for(const [start,count,base] of [[0,320,0],[320,160,161]]){
  const half=count/2;
  for(let z=0;z<=half;z++)for(let tile=0;tile<2;tile++){
    const source=start+Math.min(count-1,z+half*tile);
    for(let y=0;y<32;y++)for(let x=0;x<64;x++){
      const src=((source*32+y)*64+x)*20;
      const dst=(((base+z)*232+y)*128+tile*64+x)*4;
      for(let j=0;j<20;j++)field[dst+(j>>2)*32*128*4+(j&3)]=records[src+j];
    }
  }
}
// Reserve the last 72 rows for the indirect scanner response and direction.
const sweep=fs.readFileSync('.work/scanner.bin');
if(sweep.length!==32*12*30*96*8)throw Error('Incorrect scanner sweep size');
for(let phase=0;phase<96;phase++){
  const ox=32*(phase%4),oy=160+12*(Math.floor(phase/4)%3),oz=30*Math.floor(phase/12);
  for(let z=0;z<30;z++)for(let y=0;y<12;y++)for(let x=0;x<32;x++){
    const src=(((phase*30+z)*12+y)*32+x)*8;
    const dst=(((oz+z)*232+oy+y)*128+ox+x)*4;
    for(let i=0;i<4;i++){
      field[dst+i]=sweep[src+i];
      field[dst+36*128*4+i]=sweep[src+i+4];
    }
  }
}
maps.probes=field.toString('base64');
const sdf=fs.readFileSync('.work/distance.bin');
if(sdf.length!==160*48*720)throw Error('Incorrect distance field size');
const bytesPerSlice=160*48;
const packed=Buffer.alloc(bytesPerSlice*3*241);
for(let z=0;z<=240;z++)for(let row=0;row<3;row++){
  const src=Math.min(719,z+240*row)*bytesPerSlice;
  sdf.copy(packed,(z*3+row)*bytesPerSlice,src,src+bytesPerSlice);
}
maps.obstacles=packed.toString('base64');
maps.occlusion=bytes('.work/occlusion.bin');
fs.writeFileSync('assets.js','const maps='+JSON.stringify(maps)+';\n');
