// Each transparent mask is made from two copies of its predecessor. Keeping
// these as local 512px images bounds runtime paint cost even beyond 2048.
const fs=require('node:fs'),path=require('node:path');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const {OrnekArt:A}=require('../play/art.js');
(async()=>{
 const out=path.join(__dirname,'../play/ornaments');fs.mkdirSync(out,{recursive:true});
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
 try{
  const p=await b.newPage();
  const images=await p.evaluate(async({seed,joins})=>{
   const size=512,results=[];let previous;
   const image=new Image();image.src='data:image/svg+xml;base64,'+btoa('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><g fill="white" transform="translate(50 50)">'+seed+'</g></svg>');await image.decode();
   for(let rank=1;rank<=30;rank++){
    const canvas=document.createElement('canvas');canvas.width=canvas.height=size;const ctx=canvas.getContext('2d');
    if(rank===1)ctx.drawImage(image,0,0,size,size);
    else for(const t of joins[rank]){ctx.save();ctx.scale(size/100,size/100);ctx.translate(50,50);ctx.transform(...t);ctx.drawImage(previous,-50,-50,100,100);ctx.restore();}
    if(rank>=5&&rank%2){ctx.save();ctx.scale(size/100,size/100);ctx.translate(50,50);ctx.fillStyle='white';ctx.fill(new Path2D('M-6 0 0-5 6 0 0 5ZM-3 0 0 2 3 0 0-2Z'),'evenodd');ctx.restore();}
    results.push(canvas.toDataURL('image/png').split(',')[1]);previous=canvas;
   }
   return results;
  },{seed:A.seed,joins:Array.from({length:31},(_,r)=>r?A.joins(r):[])});
  images.forEach((png,i)=>fs.writeFileSync(path.join(out,String(i+1).padStart(2,'0')+'.png'),Buffer.from(png,'base64')));
  console.log('Rendered 30 locally bundled ornament masks.');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
