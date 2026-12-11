// Build local masks. High ranks use full-size silhouettes, never recursive copies.
const fs=require('node:fs'),path=require('node:path');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const {OrnekArt:A}=require('../play/art.js');
(async()=>{
 const out=path.join(__dirname,'../play/ornaments');fs.mkdirSync(out,{recursive:true});
 const sheet=fs.readFileSync(path.join(__dirname,'../art-source/selected-ornaments.png')).toString('base64');
 const highSheet=fs.readFileSync(path.join(__dirname,'../art-source/high-ornaments.png')).toString('base64');
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
 try{
  const page=await browser.newPage();
  const images=await page.evaluate(async({sheet,highSheet,joins})=>{
   const size=512,results=[];let previous;
   const canvas=()=>{const c=document.createElement('canvas');c.width=c.height=size;return c};
   const image=new Image();image.src='data:image/png;base64,'+sheet;await image.decode();
   const source=document.createElement('canvas');source.width=image.width;source.height=image.height;
   const sx=source.getContext('2d');sx.drawImage(image,0,0);const pixels=sx.getImageData(0,0,source.width,source.height).data;
   const cores=[];
   for(let col=0;col<3;col++){
    const start=Math.floor(col*source.width/3),end=Math.floor((col+1)*source.width/3);let left=end,right=start,top=source.height,bottom=0;
    for(let y=0;y<source.height;y++)for(let x=start;x<end;x++)if(pixels[(y*source.width+x)*4+3]>32){left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y)}
    if(right<=left||bottom<=top||left-start<8||end-right<8)throw new Error('Expected three separated glyphs in the atlas');
    const c=canvas(),w=right-left+1,h=bottom-top+1,scale=440/Math.max(w,h);
    c.getContext('2d').drawImage(image,left,top,w,h,(size-w*scale)/2,(size-h*scale)/2,w*scale,h*scale);cores.push(c);
   }
   const highImage=new Image();highImage.src='data:image/png;base64,'+highSheet;await highImage.decode();
   const highSource=document.createElement('canvas');highSource.width=highImage.width;highSource.height=highImage.height;
   const hx=highSource.getContext('2d');hx.drawImage(highImage,0,0);const hp=hx.getImageData(0,0,highSource.width,highSource.height).data;
   const highCores=[];
   for(let row=0;row<2;row++)for(let col=0;col<3;col++){
    const x0=Math.floor(col*highImage.width/3),x1=Math.floor((col+1)*highImage.width/3),y0=Math.floor(row*highImage.height/2),y1=Math.floor((row+1)*highImage.height/2);
    let left=x1,right=x0,top=y1,bottom=y0;
    for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++)if(hp[(y*highImage.width+x)*4+3]>32){left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y)}
    if(right<=left||bottom<=top||left-x0<8||x1-right<8||top-y0<8||y1-bottom<8)throw new Error('Expected six separated high-rank glyphs');
    const c=canvas(),w=right-left+1,h=bottom-top+1,scale=440/Math.max(w,h);
    c.getContext('2d').drawImage(highImage,left,top,w,h,(size-w*scale)/2,(size-h*scale)/2,w*scale,h*scale);highCores.push(c);
   }
   for(let rank=1;rank<=30;rank++){
    const c=canvas(),ctx=c.getContext('2d');
    if(rank===1)ctx.drawImage(cores[0],0,0,size/2,size,size/4,0,size/2,size);
    else if(rank<=4)ctx.drawImage(cores[rank-2],0,0);
    else if(rank>=7){
     const core=highCores[(rank-7)%6],cycle=Math.floor((rank-7)/6);
     if(cycle===0)ctx.drawImage(core,0,0);
     else{
      // One large motif with a simple outer frame. Complexity stays bounded
      // even at rank 30; no earlier mask is shrunk and repeated.
      ctx.drawImage(core,72,72,368,368);ctx.strokeStyle='#000';ctx.lineWidth=18;ctx.lineJoin='round';ctx.beginPath();
      if(cycle===1)ctx.arc(256,256,226,0,Math.PI*2);
      else if(cycle===2)ctx.roundRect(30,30,452,452,48);
      else{for(let i=0;i<8;i++){const a=(i+.5)*Math.PI/4,x=256+236*Math.cos(a),y=256+236*Math.sin(a);if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y)}ctx.closePath()}
      ctx.stroke();
     }
    }else{
     for(const t of joins[rank]){ctx.save();ctx.scale(size/100,size/100);ctx.translate(50,50);ctx.transform(...t);ctx.drawImage(previous,-50,-50,100,100);ctx.restore();}
     if(rank%2){ctx.save();ctx.scale(size/100,size/100);ctx.translate(50,50);ctx.fillStyle='#004c45';ctx.fill(new Path2D('M-6 0 0-5 6 0 0 5ZM-3 0 0 2 3 0 0-2Z'),'evenodd');ctx.restore();}
    }
    results.push(c.toDataURL('image/png').split(',')[1]);previous=c;
   }
   return results;
  },{sheet,highSheet,joins:Array.from({length:31},(_,r)=>r?A.joins(r):[])});
  images.forEach((png,i)=>fs.writeFileSync(path.join(out,String(i+1).padStart(2,'0')+'.png'),Buffer.from(png,'base64')));
  console.log('Rendered 30 masks with bounded, full-size high-rank ornaments.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
