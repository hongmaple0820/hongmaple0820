import { chromium } from "playwright";
import { readFile, mkdir, writeFile } from "node:fs/promises";
import { validateManifest, sha256 } from "./capture-audit-core.mjs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
const root=resolve(dirname(fileURLToPath(import.meta.url)),"..");
const manifest=JSON.parse(await readFile(resolve(root,"assets/online/sites.json"),"utf8"));
const out=resolve(root,"artifacts/website-audit");
validateManifest(manifest);
await mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true});
const report={schemaVersion:1,generatedAt:new Date().toISOString(),policy:"audit-only; never replaces published profile artwork",results:[]};
try{
 for(const site of manifest.sites){
  const page=await browser.newPage({viewport:manifest.viewport,deviceScaleFactor:1});
  page.setDefaultTimeout(20000);
  const errors=[];page.on("pageerror",e=>errors.push("pageerror: "+e.message));page.on("requestfailed",r=>errors.push("requestfailed: "+r.url()+" "+(r.failure()?.errorText||"")));
  const item={id:site.id,url:site.url,status:"failed",errors};
  try{
   const response=await page.goto(site.url,{waitUntil:"domcontentloaded",timeout:30000});
   item.httpStatus=response?.status()??null;item.finalUrl=page.url();
   if(!response||!response.ok())throw new Error("Navigation did not return a successful HTTP response");
   await page.waitForFunction(min=>document.body&&document.body.innerText.trim().length>=min,site.minTextLength,{timeout:25000});
   await page.evaluate(async()=>{const timeout=(promise,ms,label)=>Promise.race([promise,new Promise((_,reject)=>setTimeout(()=>reject(new Error(label+" timed out")),ms))]);await timeout(document.fonts.ready,8000,"Font readiness");const imgs=[...document.images].filter(i=>{const r=i.getBoundingClientRect();return r.top<innerHeight&&r.bottom>0&&r.width>0&&r.height>0});await timeout(Promise.all(imgs.map(i=>i.decode().catch(()=>null))),10000,"Visible image decode");});
   const visual=await page.evaluate(()=>({title:document.title,textLength:document.body.innerText.trim().length,images:[...document.images].filter(i=>{const r=i.getBoundingClientRect();return r.top<innerHeight&&r.bottom>0&&r.width>0&&r.height>0}).map(i=>({src:i.currentSrc||i.src,loaded:i.complete&&i.naturalWidth>0,width:i.naturalWidth,height:i.naturalHeight})),canvases:[...document.querySelectorAll("canvas")].map(c=>({width:c.width,height:c.height,visible:!!(c.getBoundingClientRect().width&&c.getBoundingClientRect().height)}))}));
   item.title=visual.title;item.textLength=visual.textLength;item.visibleImages=visual.images.length;item.brokenVisibleImages=visual.images.filter(i=>!i.loaded).length;item.canvases=visual.canvases;
   if(!visual.title||visual.textLength<site.minTextLength)throw new Error("Page content is incomplete");
   if(item.brokenVisibleImages)throw new Error("Visible images failed to load");
   if(site.requiresCanvas&&!visual.canvases.some(c=>c.visible&&c.width>0&&c.height>0))throw new Error("Expected a visible rendered canvas but none was found");
   await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
   const path=resolve(out,site.id+".png");const image=await page.screenshot({path,animations:"disabled",timeout:30000});
   item.screenshot=path.replace(root+"/","");item.sha256=sha256(image);item.bytes=image.length;item.status=errors.length?"passed-with-console-errors":"passed";
  }catch(e){item.error=e.message}
  report.results.push(item);await page.close();
 }
}finally{await browser.close()}
await writeFile(resolve(out,"report.json"),JSON.stringify(report,null,2)+"\n");
console.log(JSON.stringify(report,null,2));
if(report.results.some(x=>x.status==="failed"))process.exitCode=1;
