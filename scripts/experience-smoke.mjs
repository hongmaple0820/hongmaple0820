import { chromium } from "playwright";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { resolve, extname, sep } from "node:path";
import { mkdir } from "node:fs/promises";

const root=resolve("experience");
const out=resolve("artifacts/experience-smoke");
const themes=["maple","newyear","christmas","spring","lantern","mayday","dragonboat","midautumn","national"];
const mime={".html":"text/html; charset=utf-8",".js":"text/javascript; charset=utf-8",".mjs":"text/javascript; charset=utf-8",".css":"text/css; charset=utf-8"};
const server=createServer(async(req,res)=>{
 try{
  const pathname=new URL(req.url,"http://127.0.0.1").pathname;
  const file=resolve(root,"."+ (pathname==="/"?"/index.html":pathname));
  if(file!==root&&!file.startsWith(root+sep)){res.writeHead(403).end();return;}
  const body=await readFile(file);res.writeHead(200,{"content-type":mime[extname(file)]||"application/octet-stream","cache-control":"no-store"});res.end(body);
 }catch{res.writeHead(404).end("Not found");}
});
await mkdir(out,{recursive:true});
await new Promise(resolveListen=>server.listen(4178,"127.0.0.1",resolveListen));
const browser=await chromium.launch({headless:true,args:["--enable-webgl","--ignore-gpu-blocklist","--use-gl=angle","--use-angle=swiftshader"]});
const failures=[];
try{
 for(const viewport of [{name:"desktop",width:1440,height:900},{name:"mobile",width:390,height:844}]){
  const page=await browser.newPage({viewport:{width:viewport.width,height:viewport.height},deviceScaleFactor:1});
  page.setDefaultTimeout(25000);
  page.on("pageerror",error=>failures.push(viewport.name+" pageerror: "+error.message));
  for(const theme of themes){
   const url="http://127.0.0.1:4178/?theme="+theme;
   await page.goto(url,{waitUntil:"domcontentloaded",timeout:30000});
   await page.waitForFunction(()=>document.body.dataset.sceneReady==="true"||document.body.dataset.sceneReady==="fallback");
   if(theme==="newyear")await page.waitForFunction(()=>Number(document.body.dataset.fireworkBursts||0)>0,null,{timeout:10000});
   if(theme==="newyear")await page.waitForTimeout(1400);
   if(theme==="dragonboat")await page.waitForFunction(()=>Number(document.body.dataset.waterTicks||0)>3,null,{timeout:10000});
   if(theme==="national")await page.waitForFunction(()=>Number(document.body.dataset.flagTicks||0)>3,null,{timeout:10000});
   if(theme==="midautumn")await page.waitForFunction(()=>Number(document.body.dataset.driftTicks||0)>3,null,{timeout:10000});
   if(theme==="maple")await page.waitForFunction(()=>Number(document.body.dataset.mapleLeafTicks||0)>3,null,{timeout:10000});
   if(theme==="mayday")await page.waitForFunction(()=>Number(document.body.dataset.gearTicks||0)>3,null,{timeout:10000});
   const state=await page.evaluate(()=>{
    const canvas=document.querySelector("#world");
    const gl=canvas?.getContext("webgl2");
    return {theme:document.body.dataset.theme,ready:document.body.dataset.sceneReady,drawCalls:Number(document.body.dataset.drawCalls||0),width:canvas?.width||0,height:canvas?.height||0,webgl:!!gl,fallbackDisplay:getComputedStyle(document.querySelector("#fallback")).display,countdownHidden:document.querySelector("#countdown").hidden,countdownDisplay:getComputedStyle(document.querySelector("#countdown")).display,headline:document.querySelector("#headline")?.innerText||"",footer:document.querySelector("#scene-status")?.innerText||""};
   });
   if(state.ready!=="true")throw new Error(viewport.name+"/"+theme+" did not start WebGL scene: "+JSON.stringify(state));
   if(state.theme!==theme)throw new Error(viewport.name+"/"+theme+" theme mismatch: "+JSON.stringify(state));
   if(!state.webgl||state.width<100||state.height<100||state.drawCalls<1)throw new Error(viewport.name+"/"+theme+" renderer did not draw: "+JSON.stringify(state));
   if(state.fallbackDisplay!=="none")throw new Error(viewport.name+"/"+theme+" hidden fallback is intercepting the scene: "+JSON.stringify(state));
   if(theme==="maple"&&(!state.countdownHidden||state.countdownDisplay!=="none"))throw new Error(viewport.name+" hidden countdown is visible: "+JSON.stringify(state));
   if(!state.headline.trim())throw new Error(viewport.name+"/"+theme+" headline missing");
   if(!state.footer.includes("DRAWS")||/\b0 DRAWS\b/.test(state.footer))throw new Error(viewport.name+"/"+theme+" renderer footer is stale: "+state.footer);
   await page.screenshot({path:resolve(out,viewport.name+"-"+theme+".png"),animations:"disabled"});
   if(theme==="maple"){
    await page.locator('[data-theme="newyear"].theme-button').click();
    await page.waitForFunction(()=>document.body.dataset.theme==="newyear");
    await page.locator("#auto-theme").click();
    await page.waitForFunction(()=>document.body.dataset.theme.length>0);
   }
  }
  await page.close();
 }
}finally{
 await browser.close();
 await new Promise(resolveClose=>server.close(resolveClose));
}
if(failures.length)throw new Error(failures.join("\n"));
console.log(JSON.stringify({status:"passed",themes:themes.length,viewports:["desktop","mobile"],screenshots:themes.length*2,output:"artifacts/experience-smoke"},null,2));
