// Convert the cleaned three-glyph atlas to local game masks. The first four
// stages retain the selected reference silhouettes; later ranks pair copies.
const fs=require('node:fs'),path=require('node:path');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const {OrnekArt:A}=require('../play/art.js');
(async()=>{
 const out=path.join(__dirname,'../play/ornaments');fs.mkdirSync(out,{recursive:true});
 const sheet=fs.readFileSync(path.join(__dirname,'../art-source/selected-ornaments.png')).toString('base64');
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
 try{
  const page=await browser.newPage();
  const images=await page.evaluate(async({sheet,joins})=>{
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
   for(let rank=1;rank<=30;rank++){
    const c=canvas(),ctx=c.getContext('2d');
    if(rank===1)ctx.drawImage(cores[0],0,0,size/2,size,size/4,0,size/2,size);
    else if(rank<=4)ctx.drawImage(cores[rank-2],0,0);
    else{
     for(const t of joins[rank]){ctx.save();ctx.scale(size/100,size/100);ctx.translate(50,50);ctx.transform(...t);ctx.drawImage(previous,-50,-50,100,100);ctx.restore();}
     if(rank%2){ctx.save();ctx.scale(size/100,size/100);ctx.translate(50,50);ctx.fillStyle='#004c45';ctx.fill(new Path2D('M-6 0 0-5 6 0 0 5ZM-3 0 0 2 3 0 0-2Z'),'evenodd');ctx.restore();}
    }
    results.push(c.toDataURL('image/png').split(',')[1]);previous=c;
   }
   return results;
  },{sheet,joins:Array.from({length:31},(_,r)=>r?A.joins(r):[])});
  images.forEach((png,i)=>fs.writeFileSync(path.join(out,String(i+1).padStart(2,'0')+'.png'),Buffer.from(png,'base64')));
  console.log('Rendered 30 masks from the three selected Kazakh ornament references.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
