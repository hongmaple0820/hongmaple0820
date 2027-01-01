import { chromium } from "playwright";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { resolve, extname, sep } from "node:path";
import { mkdir } from "node:fs/promises";

const root=resolve("experience");
const out=resolve("artifacts/experience-smoke");
const themes=["maple","globe","newyear","christmas","spring","lantern","mayday","dragonboat","midautumn","national","works"];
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
const launchOptions={headless:true,args:["--enable-webgl","--ignore-gpu-blocklist","--use-gl=angle","--use-angle=swiftshader"]};
if(process.env.PW_CHANNEL)launchOptions.channel=process.env.PW_CHANNEL;
const browser=await chromium.launch(launchOptions);
const failures=[];
try{
 for(const viewport of [{name:"desktop",width:1440,height:900},{name:"mobile",width:390,height:844}]){
  const page=await browser.newPage({viewport:{width:viewport.width,height:viewport.height},deviceScaleFactor:1});
  if(viewport.name==="desktop"){
   // Deterministic Web Speech stub for headless CI: drives the real voice.mjs state machine
   // (chunk queue, pause/resume, stop, ducking) without depending on OS voice packs.
   await page.addInitScript(()=>{
    const voices=[
     {name:"Microsoft Xiaoxiao Online (Natural) - Chinese (Simplified)",lang:"zh-CN",localService:false},
     {name:"Microsoft Huihui - Chinese (Simplified, PRC)",lang:"zh-CN",localService:true},
     {name:"Mock English",lang:"en-US",localService:true}
    ];
    let timer=0,current=null;
    const synth={
     speaking:false,pending:false,paused:false,
     getVoices:()=>voices,
     addEventListener(){},removeEventListener(){},
     cancel(){if(timer){clearTimeout(timer);timer=0;}current=null;synth.speaking=false;},
     pause(){},resume(){},
     speak(u){
      current=u;synth.speaking=true;
      timer=setTimeout(()=>{
       if(current!==u)return;
       if(u.onstart)u.onstart();
       timer=setTimeout(()=>{
        if(current!==u)return;
        current=null;synth.speaking=false;
        if(u.onend)u.onend();
       },520);
      },30);
     }
    };
    Object.defineProperty(window,"speechSynthesis",{value:synth,configurable:true});
    window.SpeechSynthesisUtterance=function(text){this.text=text;this.lang="";this.rate=1;this.pitch=1;this.volume=1;};
   });
  }
  const requests=[];
  page.setDefaultTimeout(25000);
  page.on("pageerror",error=>failures.push(viewport.name+"/"+page.__theme+" pageerror: "+(error.stack||error.message)));
  page.on("console",message=>{if(message.type()==="error")failures.push(viewport.name+"/"+page.__theme+" console: "+message.text());});
  page.on("request",request=>requests.push(request.url()));
  page.__theme="boot";
  for(const theme of themes){
   page.__theme=theme;
   const url="http://127.0.0.1:4178/?theme="+theme;
   await page.goto(url,{waitUntil:"domcontentloaded",timeout:30000});
   await page.waitForFunction(()=>document.body.dataset.sceneReady==="true"||document.body.dataset.sceneReady==="fallback");
   await page.waitForFunction(()=>document.querySelector("#boot").hidden===true,null,{timeout:5000});
   if(theme==="newyear")await page.waitForFunction(()=>Number(document.body.dataset.fireworkBursts||0)>0,null,{timeout:10000});
   if(theme==="newyear")await page.waitForTimeout(1400);
   if(theme==="globe")await page.waitForFunction(()=>Number(document.body.dataset.globeTicks||0)>3&&Number(document.body.dataset.globeMarkers||0)===7,null,{timeout:10000});
   if(theme==="dragonboat")await page.waitForFunction(()=>Number(document.body.dataset.waterTicks||0)>3,null,{timeout:10000});
   if(theme==="national")await page.waitForFunction(()=>Number(document.body.dataset.flagTicks||0)>3,null,{timeout:10000});
   if(theme==="midautumn")await page.waitForFunction(()=>Number(document.body.dataset.driftTicks||0)>3,null,{timeout:10000});
   if(theme==="maple")await page.waitForFunction(()=>Number(document.body.dataset.mapleLeafTicks||0)>3,null,{timeout:10000});
   if(theme==="mayday")await page.waitForFunction(()=>Number(document.body.dataset.gearTicks||0)>3,null,{timeout:10000});
   const state=await page.evaluate(()=>{
    const canvas=document.querySelector("#world");
    const gl=canvas?.getContext("webgl2");
    return {theme:document.body.dataset.theme,ready:document.body.dataset.sceneReady,drawCalls:Number(document.body.dataset.drawCalls||0),width:canvas?.width||0,height:canvas?.height||0,webgl:!!gl,fallbackDisplay:getComputedStyle(document.querySelector("#fallback")).display,countdownHidden:document.querySelector("#countdown").hidden,countdownDisplay:getComputedStyle(document.querySelector("#countdown")).display,headline:document.querySelector("#headline")?.innerText||"",footer:document.querySelector("#scene-status")?.innerText||"",lang:document.documentElement.lang,langButton:document.querySelector("#lang-toggle")?.textContent.trim()||"",countLabel:document.querySelector("#count-label")?.textContent||"",bootHidden:document.querySelector("#boot").hidden};
   });
   if(state.ready!=="true")throw new Error(viewport.name+"/"+theme+" did not start WebGL scene: "+JSON.stringify(state));
   if(state.theme!==theme)throw new Error(viewport.name+"/"+theme+" theme mismatch: "+JSON.stringify(state));
   if(!state.webgl||state.width<100||state.height<100||state.drawCalls<1)throw new Error(viewport.name+"/"+theme+" renderer did not draw: "+JSON.stringify(state));
   if(state.fallbackDisplay!=="none")throw new Error(viewport.name+"/"+theme+" hidden fallback is intercepting the scene: "+JSON.stringify(state));
   if(theme==="maple"&&(!state.countdownHidden||state.countdownDisplay!=="none"))throw new Error(viewport.name+" hidden countdown is visible: "+JSON.stringify(state));
   if(!state.headline.trim())throw new Error(viewport.name+"/"+theme+" headline missing");
   if(!(state.footer.includes("DRAWS")||state.footer.includes("次绘制"))||/\b0 DRAWS\b|·\s*0 次绘制/.test(state.footer))throw new Error(viewport.name+"/"+theme+" renderer footer is stale: "+state.footer);
   if(state.lang!=="zh-CN"||state.langButton!=="EN")throw new Error(viewport.name+"/"+theme+" default language is not Chinese: "+JSON.stringify({lang:state.lang,button:state.langButton}));
   if(!state.bootHidden)throw new Error(viewport.name+"/"+theme+" boot overlay never dismissed");
   if(theme==="maple"&&!state.headline.includes("一叶知秋"))throw new Error(viewport.name+" default headline is not Chinese: "+state.headline);
   if(theme==="newyear"&&(!state.countLabel.includes("新年")||!state.footer.includes("次绘制")))throw new Error(viewport.name+" Chinese countdown/footer missing: "+JSON.stringify({label:state.countLabel,footer:state.footer}));
   if(requests.some(u=>/jsdelivr|unpkg|cdnjs|fonts\.googleapis/.test(u)))throw new Error("external CDN request leaked: "+requests.filter(u=>/jsdelivr|unpkg|cdnjs|fonts\.googleapis/.test(u)).join(", "));
   await page.screenshot({path:resolve(out,viewport.name+"-"+theme+".png"),animations:"disabled"});

   if(viewport.name==="mobile"&&theme==="globe"){
    const bar=await page.evaluate(()=>{
     const mark=document.querySelector(".wordmark .mark").getBoundingClientRect();
     const voice=document.querySelector("#voice-toggle").getBoundingClientRect();
     return {gap:voice.left-mark.right,overflow:document.documentElement.scrollWidth>innerWidth+1};
    });
    if(bar.gap<4||bar.overflow)throw new Error("mobile top bar overlaps or overflows with the voice button: "+JSON.stringify(bar));
   }

   if(viewport.name==="desktop"&&theme==="globe"){
    const before=await page.evaluate(()=>({yaw:Number(document.body.dataset.camYaw),dist:Number(document.body.dataset.camDist),markers:Number(document.body.dataset.globeMarkers||0)}));
    if(before.markers!==7)throw new Error("globe world did not register seven city beacons: "+JSON.stringify(before));
    // Hover & click a front-facing city beacon (before dragging so East Asia still faces the camera).
    const node=await page.evaluate(()=>window.__hm.project("memloom"));
    if(!node)throw new Error("globe beacon projection missing");
    await page.mouse.move(node.x-6,node.y-4);await page.mouse.move(node.x,node.y,{steps:3});await page.waitForTimeout(180);
    const hover=await page.evaluate(()=>({hovered:window.__hm.state().hovered,tipHidden:document.querySelector("#work-tip").hidden,tip:document.querySelector("#work-tip").textContent,markers:window.__hm.state().globeMarkers}));
    if(!hover.hovered||!hover.markers.includes(hover.hovered)||hover.tipHidden||!hover.tip.includes(" · ")||!/(北京|杭州|深圳|上海|成都|武汉|广州)/.test(hover.tip))throw new Error("hovering a globe beacon did not show work + city: "+JSON.stringify({node,hover}));
    await page.mouse.click(node.x,node.y);await page.waitForTimeout(500);
    const card=await page.evaluate(()=>({hidden:document.querySelector("#work-card-backdrop").hidden,active:document.body.dataset.activeWork||"",title:document.querySelector("#work-card-title").textContent}));
    if(card.hidden||!hover.markers.includes(card.active)||!card.title.trim())throw new Error("clicking a globe beacon did not open its project card: "+JSON.stringify({hover:hover.hovered,card}));
    await page.keyboard.press("Escape");await page.waitForTimeout(350);
    const beforePing=await page.evaluate(()=>Number(document.body.dataset.globePings||0));
    await page.mouse.click(1280,770);await page.waitForTimeout(450);
    const ping=await page.evaluate(()=>({pings:Number(document.body.dataset.globePings||0),pokes:Number(document.body.dataset.userPokes||0)}));
    if(ping.pings<=beforePing||ping.pokes<1)throw new Error("clicking open water on the globe did not sonar-ping: "+JSON.stringify({beforePing,ping}));
    const globeSound=await page.evaluate(()=>window.__hm.sound());
    if(!globeSound.unlocked||!globeSound.enabled||!globeSound.ambient||globeSound.scene!=="globe")throw new Error("globe ambience did not start after the first gesture: "+JSON.stringify(globeSound));
    // Drag to turn the globe and wheel to zoom.
    await page.mouse.move(860,470);await page.mouse.down();await page.mouse.move(1030,500,{steps:10});await page.mouse.up();await page.waitForTimeout(520);
    const afterDrag=await page.evaluate(()=>({yaw:Number(document.body.dataset.camYaw),dist:Number(document.body.dataset.camDist)}));
    if(Math.abs(afterDrag.yaw-before.yaw)<.08)throw new Error("drag did not orbit the globe world: "+JSON.stringify({before,afterDrag}));
    await page.mouse.move(900,460);await page.mouse.wheel(0,-500);await page.waitForTimeout(600);
    const afterZoom=await page.evaluate(()=>Number(document.body.dataset.camDist));
    if(!(afterZoom<afterDrag.dist-.4))throw new Error("wheel did not zoom the globe: "+JSON.stringify({afterDrag,afterZoom}));
    // Voice guide: open panel → chapter play → pause → resume → stop → play all → Escape.
    await page.locator("#voice-toggle").click();await page.waitForTimeout(360);
    const panel=await page.evaluate(()=>({open:!document.querySelector("#voice-panel").hidden&&document.querySelector("#voice-panel").classList.contains("open"),chapters:document.querySelectorAll(".voice-chapter").length,expanded:document.querySelector("#voice-toggle").getAttribute("aria-expanded"),supported:window.__hm.voice().supported}));
    if(!panel.open||panel.chapters!==3||panel.expanded!=="true"||!panel.supported)throw new Error("voice panel did not open with three chapters: "+JSON.stringify(panel));
    await page.locator('.voice-chapter[data-chapter="summary2026"]').click();
    await page.waitForFunction(()=>document.body.dataset.voiceState==="playing",null,{timeout:5000});
    await page.waitForTimeout(280);
    const playing=await page.evaluate(()=>({state:window.__hm.voice(),label:document.querySelector("#voice-now-label").textContent,subtitle:document.querySelector("#voice-subtitle").textContent,btn:document.querySelector("#voice-toggle-label").textContent,ducked:window.__hm.sound().ducked,chapter:document.body.dataset.voiceChapter,pressed:document.querySelector('.voice-chapter[data-chapter="summary2026"]').getAttribute("aria-pressed"),voiceBtn:document.querySelector("#voice-toggle").className}));
    if(playing.state.status!=="playing"||playing.state.chapterId!=="summary2026"||playing.state.lang!=="zh-CN"||!playing.subtitle.trim()||!playing.label.includes("2026 年度总结")||!playing.ducked||playing.pressed!=="true"||playing.btn!=="播报中"||!playing.voiceBtn.includes("speaking"))throw new Error("voice narration did not start correctly: "+JSON.stringify(playing));
    const chapterTotal=playing.state.total;
    await page.locator("#voice-play").click();
    await page.waitForFunction(()=>document.body.dataset.voiceState==="paused",null,{timeout:5000});
    const paused=await page.evaluate(()=>({state:window.__hm.voice(),play:document.querySelector("#voice-play").textContent,cls:document.querySelector("#voice-panel").className}));
    if(!paused.state.paused||paused.state.status!=="paused"||paused.play!=="继续播放"||!paused.cls.includes("paused"))throw new Error("voice pause did not stick: "+JSON.stringify(paused));
    await page.locator("#voice-play").click();
    await page.waitForFunction(()=>document.body.dataset.voiceState==="playing",null,{timeout:5000});
    await page.waitForTimeout(180);
    await page.locator("#voice-stop").click();
    await page.waitForFunction(()=>document.body.dataset.voiceState==="idle",null,{timeout:5000});
    const stopped=await page.evaluate(()=>({state:window.__hm.voice(),subtitle:document.querySelector("#voice-subtitle").textContent,ducked:window.__hm.sound().ducked,stopHidden:document.querySelector("#voice-stop").hidden,btn:document.querySelector("#voice-toggle-label").textContent}));
    if(stopped.state.status!=="idle"||stopped.state.speaking||stopped.ducked||!stopped.stopHidden||stopped.btn!=="语音导览")throw new Error("voice stop did not reset the guide: "+JSON.stringify(stopped));
    await page.locator("#voice-play").click();
    await page.waitForFunction(()=>document.body.dataset.voiceState==="playing",null,{timeout:5000});
    await page.waitForTimeout(200);
    const allState=await page.evaluate(()=>window.__hm.voice());
    if(allState.scope!=="all"||!(allState.total>chapterTotal))throw new Error("play-all did not queue every chapter: "+JSON.stringify({chapterTotal,allState}));
    await page.locator("#voice-stop").click();
    await page.waitForFunction(()=>document.body.dataset.voiceState==="idle",null,{timeout:5000});
    await page.keyboard.press("Escape");await page.waitForTimeout(380);
    const panelClosed=await page.evaluate(()=>document.querySelector("#voice-panel").hidden);
    if(!panelClosed)throw new Error("Escape did not close the voice panel");
   }

   if(viewport.name==="desktop"&&theme==="newyear"){
    const before=await page.evaluate(()=>({yaw:Number(document.body.dataset.camYaw),dist:Number(document.body.dataset.camDist)}));
    await page.mouse.move(980,520);await page.mouse.down();await page.mouse.move(1130,540,{steps:10});await page.mouse.up();
    await page.waitForTimeout(520);
    const afterDrag=await page.evaluate(()=>({yaw:Number(document.body.dataset.camYaw),dist:Number(document.body.dataset.camDist)}));
    if(Math.abs(afterDrag.yaw-before.yaw)<.08)throw new Error("drag did not orbit the world: "+JSON.stringify({before,afterDrag}));
    await page.mouse.move(980,420);await page.mouse.wheel(0,-500);await page.waitForTimeout(600);
    const afterZoom=await page.evaluate(()=>Number(document.body.dataset.camDist));
    if(!(afterZoom<afterDrag.dist-.4))throw new Error("wheel did not zoom the camera: "+JSON.stringify({afterDrag,afterZoom}));
    const burstsBefore=Number(await page.evaluate(()=>document.body.dataset.fireworkBursts||0));
    await page.mouse.click(1040,300);await page.waitForTimeout(600);
    const poke=await page.evaluate(()=>({pokes:Number(document.body.dataset.userPokes||0),userBursts:Number(document.body.dataset.userBursts||0),bursts:Number(document.body.dataset.fireworkBursts||0)}));
    if(poke.pokes<1||poke.userBursts<1||poke.bursts<=burstsBefore)throw new Error("clicking the sky did not launch a firework: "+JSON.stringify({burstsBefore,poke}));
    const sound=await page.evaluate(()=>window.__hm&&window.__hm.sound());
    if(!sound||!sound.unlocked||!sound.enabled)throw new Error("sound engine did not unlock after the first gesture: "+JSON.stringify(sound));
    if(!sound.ambient||sound.scene!=="newyear")throw new Error("newyear ambience did not engage: "+JSON.stringify(sound));
    // Press-and-hold charges the shell; releasing launches a stronger burst.
    const burstsBeforeCharge=poke.bursts;
    await page.mouse.move(1000,330);await page.mouse.down();await page.waitForTimeout(820);
    const chargeLevel=await page.evaluate(()=>({charge:Number(document.body.dataset.charge||0),ringVisible:!document.querySelector("#charge").hidden}));
    await page.mouse.up();await page.waitForTimeout(650);
    const charged=await page.evaluate(()=>({power:Number(document.body.dataset.burstPower||0),userBursts:Number(document.body.dataset.userBursts||0),bursts:Number(document.body.dataset.fireworkBursts||0)}));
    if(!(chargeLevel.charge>1.6)||!chargeLevel.ringVisible)throw new Error("holding the pointer did not charge the shell: "+JSON.stringify(chargeLevel));
    if(!(charged.power>=1.6)||charged.bursts<=burstsBeforeCharge||charged.userBursts<poke.userBursts+1)throw new Error("charged release did not launch a stronger firework: "+JSON.stringify({burstsBeforeCharge,charged}));
    // Mute toggle flips aria-pressed and the engine state, then restores it.
    await page.locator("#sound-toggle").click();await page.waitForTimeout(180);
    const muted=await page.evaluate(()=>({pressed:document.querySelector("#sound-toggle").getAttribute("aria-pressed"),enabled:window.__hm.sound().enabled}));
    if(muted.pressed!=="false"||muted.enabled)throw new Error("sound toggle did not mute the scene: "+JSON.stringify(muted));
    await page.locator("#sound-toggle").click();await page.waitForTimeout(180);
    const unmuted=await page.evaluate(()=>({pressed:document.querySelector("#sound-toggle").getAttribute("aria-pressed"),enabled:window.__hm.sound().enabled}));
    if(unmuted.pressed!=="true"||!unmuted.enabled)throw new Error("sound toggle did not restore sound: "+JSON.stringify(unmuted));
   }
   if(viewport.name==="desktop"&&theme==="christmas"){
    const gift=await page.evaluate(()=>window.__hm&&window.__hm.project("gift"));
    if(!gift)throw new Error("christmas gift projection missing");
    await page.mouse.click(gift.x,gift.y);await page.waitForTimeout(600);
    const popped=await page.evaluate(()=>({giftOpens:Number(document.body.dataset.giftOpens||0),pokes:Number(document.body.dataset.userPokes||0)}));
    if(popped.giftOpens<1||popped.pokes<1)throw new Error("clicking a gift box did not pop it: "+JSON.stringify({gift,popped}));
   }
   if(viewport.name==="desktop"&&theme==="maple"){
    const target=await page.evaluate(()=>window.__hm&&window.__hm.project("tree"));
    if(!target)throw new Error("maple tree projection missing");
    await page.mouse.click(target.x,target.y);await page.waitForTimeout(600);
    const burst=await page.evaluate(()=>({leafBursts:Number(document.body.dataset.leafBursts||0),pokes:Number(document.body.dataset.userPokes||0)}));
    if(burst.leafBursts<1||burst.pokes<1)throw new Error("clicking the maple tree did not shake its leaves: "+JSON.stringify({target,burst}));
   }
   if(theme==="works"){
    if(viewport.name==="desktop"){
     const node=await page.evaluate(()=>window.__hm&&window.__hm.project("scale-engine"));
     if(!node)throw new Error("works star projection missing");
     await page.mouse.move(node.x,node.y);await page.waitForTimeout(450);
     const hover=await page.evaluate(()=>({hovered:window.__hm.state().hovered,tipHidden:document.querySelector("#work-tip").hidden,tipText:document.querySelector("#work-tip").textContent}));
     if(hover.hovered!=="scale-engine"||hover.tipHidden||!hover.tipText.includes("SCALE Engine"))throw new Error("hovering a works star did not reveal its label: "+JSON.stringify({node,hover}));
     await page.mouse.click(node.x,node.y);await page.waitForTimeout(500);
     const card=await page.evaluate(()=>({hidden:document.querySelector("#work-card-backdrop").hidden,title:document.querySelector("#work-card-title").textContent,active:document.body.dataset.activeWork||""}));
     if(card.hidden||card.title!=="SCALE Engine"||card.active!=="scale-engine")throw new Error("clicking a works star did not open its card: "+JSON.stringify(card));
     await page.locator("#work-card-next").click();await page.waitForTimeout(420);
     const nextCard=await page.evaluate(()=>({title:document.querySelector("#work-card-title").textContent,active:document.body.dataset.activeWork||"",index:document.querySelector("#work-card-index").textContent}));
     if(nextCard.active==="scale-engine"||!nextCard.index.startsWith("2 / 7"))throw new Error("next button did not advance the project card: "+JSON.stringify(nextCard));
     await page.keyboard.press("ArrowLeft");await page.waitForTimeout(380);
     const backCard=await page.evaluate(()=>({active:document.body.dataset.activeWork||"",hidden:document.querySelector("#work-card-backdrop").hidden}));
     if(backCard.hidden||backCard.active!=="scale-engine")throw new Error("ArrowLeft did not return to the previous project: "+JSON.stringify(backCard));
     await page.keyboard.press("Escape");await page.waitForTimeout(350);
     const closed=await page.evaluate(()=>({hidden:document.querySelector("#work-card-backdrop").hidden,active:document.body.dataset.activeWork||""}));
     if(!closed.hidden||closed.active)throw new Error("Escape did not close the project card: "+JSON.stringify(closed));
    }
   }
   if(viewport.name==="desktop"&&theme==="maple"){
    await page.locator("#lang-toggle").click();await page.waitForTimeout(420);
    const en=await page.evaluate(()=>({lang:document.documentElement.lang,body:document.body.className,headline:document.querySelector("#headline").innerText,eyebrow:document.querySelector("#eyebrow").innerText,button:document.querySelector("#lang-toggle").textContent.trim(),footer:document.querySelector("#scene-status").innerText,stateLang:window.__hm.state().lang,stored:localStorage.getItem("hm-experience-lang")}));
    if(en.lang!=="en"||!en.body.includes("lang-en")||en.stateLang!=="en"||en.stored!=="en"||!en.headline.includes("A world in")||en.button!=="中文"||!en.footer.includes("DRAWS"))throw new Error("language toggle did not switch to English: "+JSON.stringify(en));
    await page.locator("#lang-toggle").click();await page.waitForTimeout(420);
    const zh=await page.evaluate(()=>({lang:document.documentElement.lang,body:document.body.className,headline:document.querySelector("#headline").innerText,button:document.querySelector("#lang-toggle").textContent.trim(),footer:document.querySelector("#scene-status").innerText,stateLang:window.__hm.state().lang}));
    if(zh.lang!=="zh-CN"||!zh.body.includes("lang-zh")||zh.stateLang!=="zh"||!zh.headline.includes("一叶知秋")||zh.button!=="EN"||!zh.footer.includes("次绘制"))throw new Error("language toggle did not switch back to Chinese: "+JSON.stringify(zh));
   }
   if(theme==="maple"){
    await page.locator('[data-theme="newyear"].theme-button').click();
    await page.waitForFunction(()=>document.body.dataset.theme==="newyear");
    await page.locator("#auto-theme").click();
    await page.waitForFunction(()=>document.body.dataset.theme.length>0);
   }
  }
  await page.close();
  if(!requests.some(u=>u.includes("/vendor/three.module.min.js")))throw new Error(viewport.name+" never loaded the self-hosted Three.js module");
  if(requests.some(u=>/cdn\.jsdelivr|unpkg\.com|cdnjs|fonts\.googleapis/.test(u)))throw new Error(viewport.name+" made external CDN requests: "+requests.filter(u=>/cdn\.jsdelivr|unpkg\.com|cdnjs|fonts\.googleapis/.test(u)).join(", "));
 }
}finally{
 await browser.close();
 await new Promise(resolveClose=>server.close(resolveClose));
}
if(failures.length)throw new Error(failures.join("\n"));
console.log(JSON.stringify({status:"passed",themes:themes.length,viewports:["desktop","mobile"],screenshots:themes.length*2,interactions:["orbit-drag","wheel-zoom","click-firework","sound-unlock","charge-firework","sound-toggle","globe-drag","globe-zoom","globe-beacon-hover","globe-beacon-open","globe-ocean-sonar","voice-panel","voice-play","voice-pause","voice-resume","voice-stop","voice-play-all","voice-escape","shake-maple","pop-gift","hover-works-star","open-project-card","next-project-card","prev-project-arrow","close-card-escape","language-toggle-zh-en-zh"],cinema:["local-three-module","boot-overlay-dismiss","three-point-lighting","volumetric-beams","shockwave-ring","burst-point-lights","wind-field","3d-globe","voice-guide","adaptive-ambience"],output:"artifacts/experience-smoke"},null,2));
