// Render the shared SVG emblem as native launcher and launch-screen assets.
// PLAYWRIGHT_MODULE and CHROMIUM_PATH may point to an existing local installation.
const fs=require('node:fs'),path=require('node:path');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
(async()=>{
 const root=path.join(__dirname,'..'),res=path.join(root,'android-app/android/app/src/main/res');
 const mask=fs.readFileSync(path.join(root,'play/ornaments/02.png')).toString('base64');
 const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs><mask id="emblem" x="0" y="0" width="100" height="100" maskUnits="userSpaceOnUse" style="mask-type:alpha"><image href="data:image/png;base64,'+mask+'" width="100" height="100"/></mask></defs><rect width="100" height="100" rx="23" fill="#233e36"/><rect x="4" y="4" width="92" height="92" rx="20" stroke="#d2b77d" fill="none"/><g transform="translate(7 7) scale(.86)"><rect width="100" height="100" fill="#e0c58e" mask="url(#emblem)"/></g></svg>';
 fs.writeFileSync(path.join(root,'play/icon.svg'),svg+'\n');
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
 try{
  const page=await browser.newPage();
  async function render(file,w,h,kind){
   const data=await page.evaluate(async({svg,w,h,kind})=>{
    const img=new Image();img.src='data:image/svg+xml;base64,'+btoa(svg);await img.decode();
    const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');
    if(kind!=='foreground'){x.fillStyle='#233e36';x.fillRect(0,0,w,h);}
    let size=Math.min(w,h)*(kind==='splash'?.3:kind==='foreground'?.62:.96);
    if(kind==='round'){x.beginPath();x.arc(w/2,h/2,w/2,0,Math.PI*2);x.clip();}
    x.drawImage(img,(w-size)/2,(h-size)/2,size,size);
    return c.toDataURL('image/png').split(',')[1];
   },{svg,w,h,kind});
   fs.writeFileSync(file,Buffer.from(data,'base64'));
  }
  await render(path.join(root,'icon.png'),512,512,'icon');
  for(const dir of fs.readdirSync(res)){
   const folder=path.join(res,dir);if(!fs.statSync(folder).isDirectory())continue;
   for(const name of fs.readdirSync(folder)){
    if(!/^(ic_launcher(_foreground|_round)?|splash)\.png$/.test(name))continue;
    const file=path.join(folder,name),old=fs.readFileSync(file),w=old.readUInt32BE(16),h=old.readUInt32BE(20);
    await render(file,w,h,name==='splash.png'?'splash':name.includes('foreground')?'foreground':name.includes('round')?'round':'icon');
   }
  }
  console.log('Rendered the Sheber emblem for Android and web.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
