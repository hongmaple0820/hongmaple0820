// Procedural WebAudio soundscape for HongMaple's worlds — no audio files.
// Inspired by the layered ambience engine of MapleSky:
//   · a pre-generated white / pink / brown noise bed run through resonant filters and slow LFOs
//   · per-world ambient layers (wind, water, night air, chimes, plucks, crickets, drums)
//   · a soft reverb bus, gentle master dynamics and stereo placement for every cue
//   · interaction sounds (fireworks, leaves, snow, water, gears, cards) tuned to be warm, not harsh
// The context is only created after a real user gesture, and one persisted toggle mutes everything.

const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const rnd=(a,b)=>a+Math.random()*(b-a);

export function createAudioEngine({storageKey="hm-experience-sound"}={}){
 let ctx=null,compressor=null,master=null,sfxBus=null,ambientBus=null,reverb=null,reverbGain=null;
 let whiteBuf=null,pinkBuf=null,brownBuf=null;
 let enabled=true,unlocked=false,lastExplosion=0,chargeOsc=null,chargeGain=null;
 let sceneKind="maple",ambientNodes=[],ambTimer=0,nextEvent=0,ducked=false,started=false;
 try{if(localStorage.getItem(storageKey)==="off")enabled=false;}catch{}

 /* ------------------------------------------------------------------ *
  * Graph: voices → sfxBus / ambientBus → compressor → master → out
  *                         ↘ reverb → reverbGain ↗
  * ------------------------------------------------------------------ */
 function makeNoiseBuffer(kind,seconds=3){
  const len=Math.floor(ctx.sampleRate*seconds),buf=ctx.createBuffer(2,len,ctx.sampleRate);
  for(let ch=0;ch<2;ch++){
   const d=buf.getChannelData(ch);
   if(kind==="white"){for(let i=0;i<len;i++)d[i]=Math.random()*2-1;}
   else if(kind==="pink"){
    // Paul Kellet's refined pink-noise approximation.
    let b0=0,b1=0,b2=0,b3=0,b4=0,b5=0,b6=0;
    for(let i=0;i<len;i++){
     const w=Math.random()*2-1;
     b0=.99886*b0+w*.0555179;b1=.99332*b1+w*.0750759;b2=.969*b2+w*.153852;
     b3=.8665*b3+w*.3104856;b4=.55*b4+w*.5329522;b5=-.7616*b5-w*.016898;
     d[i]=(b0+b1+b2+b3+b4+b5+b6+w*.5362)*.11;b6=w*.115926;
    }
   }else{
    // Brown noise: leaky integrator with soft clipping.
    let last=0;
    for(let i=0;i<len;i++){const w=Math.random()*2-1;last=(last+.02*w)/1.02;d[i]=last*3.4;}
   }
  }
  return buf;
 }
 function makeImpulse(seconds=2.6,decay=3.1){
  const len=Math.floor(ctx.sampleRate*seconds),buf=ctx.createBuffer(2,len,ctx.sampleRate);
  for(let ch=0;ch<2;ch++){
   const d=buf.getChannelData(ch);let lp=0;
   for(let i=0;i<len;i++){
    const t=i/len;const n=(Math.random()*2-1)*Math.pow(1-t,decay);
    lp=lp*.62+n*.38; // darken the tail: warm room, never metallic
    d[i]=lp*(1-t*.35);
   }
  }
  return buf;
 }
 function ensure(){
  if(ctx)return ctx;
  const AC=typeof window!=="undefined"&&(window.AudioContext||window.webkitAudioContext);
  if(!AC)return null;
  try{
   ctx=new AC();
   compressor=ctx.createDynamicsCompressor();
   compressor.threshold.value=-15;compressor.knee.value=18;compressor.ratio.value=3.6;compressor.attack.value=.006;compressor.release.value=.24;
   master=ctx.createGain();master.gain.value=enabled?.72:.0001;
   compressor.connect(master);master.connect(ctx.destination);
   sfxBus=ctx.createGain();sfxBus.gain.value=.9;sfxBus.connect(compressor);
   ambientBus=ctx.createGain();ambientBus.gain.value=ducked?.2:1;ambientBus.connect(compressor);
   reverb=ctx.createConvolver();reverb.buffer=makeImpulse();
   reverbGain=ctx.createGain();reverbGain.gain.value=.34;
   reverb.connect(reverbGain);reverbGain.connect(compressor);
   whiteBuf=makeNoiseBuffer("white");pinkBuf=makeNoiseBuffer("pink");brownBuf=makeNoiseBuffer("brown");
  }catch{ctx=null;}
  return ctx;
 }
 function noiseBuf(kind){return kind==="pink"?pinkBuf:kind==="brown"?brownBuf:whiteBuf;}
 function unlock(){
  unlocked=true;
  const c=ensure();if(!c)return;
  if(c.state==="suspended")c.resume().catch(()=>{});
  if(enabled)startAmbient();
 }
 function setEnabled(v){
  enabled=!!v;
  try{localStorage.setItem(storageKey,enabled?"on":"off");}catch{}
  if(ctx){
   const t=ctx.currentTime;
   master.gain.cancelScheduledValues(t);master.gain.setTargetAtTime(enabled?.72:.0001,t,.08);
  }
  if(enabled){if(unlocked){const c=ensure();if(c&&c.state==="suspended")c.resume().catch(()=>{});startAmbient();}}
  else stopAmbient();
  return enabled;
 }
 function toggle(){return setEnabled(!enabled);}
 function ready(){return !!ctx&&enabled&&ctx.state==="running";}
 function state(){return {enabled,unlocked,context:ctx?ctx.state:"none",scene:sceneKind,ambient:ambientNodes.length>0,ducked};}
 /** Lower the ambient bed while voice narration plays (0..1). */
 function duck(level=.22){
  ducked=level<.95;
  if(!ctx||!ambientBus)return;
  const t=ctx.currentTime;ambientBus.gain.cancelScheduledValues(t);ambientBus.gain.setTargetAtTime(clamp(level,.02,1),t,.18);
 }
 function unduck(){duck(1);}

 /* ------------------------------------------------------------------ *
  * Voice primitives. Every voice fades through its own gain, so nothing
  * ever clicks or clips, and a share is sent to the shared reverb.
  * ------------------------------------------------------------------ */
 function connectOut(node,pan=0,send=0,gainMul=1){
  if(ctx.createStereoPanner){
   const panner=ctx.createStereoPanner();panner.pan.value=clamp(pan||0,-1,1);
   node.connect(panner);panner.connect(sfxBus);panner.gain&&(panner.gain.value=1);
   if(send>0){const sg=ctx.createGain();sg.gain.value=send;node.connect(sg);sg.connect(reverb);}
   return panner;
  }
  node.connect(sfxBus);
  if(send>0){const sg=ctx.createGain();sg.gain.value=send;node.connect(sg);sg.connect(reverb);}
  return null;
 }
 function noise({buffer="white",type="lowpass",freq=1200,endFreq=null,q=.8,peak=.2,attack=.005,decay=.4,pan=0,when=0,send=0}){
  if(!ready())return;
  try{
   const t=ctx.currentTime+when,src=ctx.createBufferSource();src.buffer=noiseBuf(buffer);src.loop=true;
   const filter=ctx.createBiquadFilter();filter.type=type;filter.Q.value=q;
   filter.frequency.setValueAtTime(Math.max(30,freq),t);
   if(endFreq)filter.frequency.exponentialRampToValueAtTime(Math.max(30,endFreq),t+attack+decay);
   const gain=ctx.createGain();
   gain.gain.setValueAtTime(.0001,t);
   gain.gain.exponentialRampToValueAtTime(Math.max(.0002,peak),t+attack);
   gain.gain.exponentialRampToValueAtTime(.0001,t+attack+decay);
   src.connect(filter);filter.connect(gain);connectOut(gain,pan,send);
   src.start(t,Math.random()*2);src.stop(t+attack+decay+.06);
  }catch{}
 }
 function tone({wave="sine",freq=440,endFreq=null,peak=.2,attack=.005,decay=.35,pan=0,when=0,send=0,detune=0}){
  if(!ready())return;
  try{
   const t=ctx.currentTime+when,osc=ctx.createOscillator();osc.type=wave;
   osc.frequency.setValueAtTime(Math.max(20,freq),t);if(detune)osc.detune.value=detune;
   if(endFreq)osc.frequency.exponentialRampToValueAtTime(Math.max(20,endFreq),t+attack+decay);
   const gain=ctx.createGain();
   gain.gain.setValueAtTime(.0001,t);
   gain.gain.exponentialRampToValueAtTime(Math.max(.0002,peak),t+attack);
   gain.gain.exponentialRampToValueAtTime(.0001,t+attack+decay);
   osc.connect(gain);connectOut(gain,pan,send);
   osc.start(t);osc.stop(t+attack+decay+.06);
  }catch{}
 }
 /** Warm bell / wooden pluck with inharmonic partials and a reverb tail. */
 function bell(freq,{peak=.08,decay=1.5,pan=0,when=0,send=.55,partial=2.01}={}){
  tone({wave:"sine",freq,peak,attack:.004,decay,pan,when,send});
  tone({wave:"sine",freq:freq*partial,peak:peak*.22,attack:.003,decay:decay*.5,pan,when,send:send*.5});
  tone({wave:"triangle",freq:freq*3.01,peak:peak*.07,attack:.002,decay:decay*.22,pan,when,send:send*.3});
 }
 /** Guzheng-like pluck: bright attack, fast lowpass closure, mellow tail. */
 function pluck(freq,{peak=.075,decay=1.1,pan=0,when=0}={}){
  if(!ready())return;
  try{
   const t=ctx.currentTime+when,osc=ctx.createOscillator();osc.type="triangle";osc.frequency.setValueAtTime(freq,t);
   const osc2=ctx.createOscillator();osc2.type="sine";osc2.frequency.setValueAtTime(freq*2.002,t);
   const filter=ctx.createBiquadFilter();filter.type="lowpass";filter.Q.value=.7;
   filter.frequency.setValueAtTime(Math.min(6000,freq*6),t);filter.frequency.exponentialRampToValueAtTime(Math.max(240,freq*1.6),t+decay*.55);
   const g=ctx.createGain(),g2=ctx.createGain();
   g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(peak,t+.008);g.gain.exponentialRampToValueAtTime(.0001,t+decay);
   g2.gain.setValueAtTime(.0001,t);g2.gain.exponentialRampToValueAtTime(peak*.22,t+.006);g2.gain.exponentialRampToValueAtTime(.0001,t+decay*.45);
   osc.connect(filter);osc2.connect(g2);g2.connect(filter);filter.connect(g);
   connectOut(g,pan,.6);
   osc.start(t);osc2.start(t);osc.stop(t+decay+.05);osc2.stop(t+decay+.05);
  }catch{}
 }

 /* ------------------------------------------------------------------ *
  * Ambient engine — quiet, evolving layers per world.
  * ------------------------------------------------------------------ */
 function stopAmbient(){
  if(ambTimer){clearInterval(ambTimer);ambTimer=0;}
  const t=ctx?ctx.currentTime:0;
  for(const n of ambientNodes){
   try{
    if(n.gain){n.gain.gain.cancelScheduledValues(t);n.gain.gain.setTargetAtTime(.0001,t,.35);}
    setTimeout(()=>{try{n.stop&&n.stop();n.disconnect&&n.disconnect();}catch{}},1600);
   }catch{}
  }
  ambientNodes=[];
 }
 function layerNoise({kind="pink",type="bandpass",freq=500,q=.6,gain=.05,pan=0,lfoHz=.08,freqDepth=120,gainDepth=.012,lfoPhase=0}){
  if(!ctx)return;
  try{
   const t=ctx.currentTime,src=ctx.createBufferSource();src.buffer=noiseBuf(kind);src.loop=true;
   const filter=ctx.createBiquadFilter();filter.type=type;filter.Q.value=q;filter.frequency.value=freq;
   const g=ctx.createGain();g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(gain,t+2.2);
   const panner=ctx.createStereoPanner?ctx.createStereoPanner():null;if(panner)panner.pan.value=clamp(pan,-1,1);
   src.connect(filter);filter.connect(g);
   if(panner){g.connect(panner);panner.connect(ambientBus);}else g.connect(ambientBus);
   if(lfoHz>0){
    const lfo=ctx.createOscillator();lfo.frequency.value=lfoHz;lfo.start(t+lfoPhase);
    const fg=ctx.createGain();fg.gain.value=freqDepth;lfo.connect(fg);fg.connect(filter.frequency);
    const gg=ctx.createGain();gg.gain.value=gainDepth;const lfo2=ctx.createOscillator();lfo2.frequency.value=lfoHz*.77;lfo2.start(t+lfoPhase);lfo2.connect(gg);gg.connect(g.gain);
    ambientNodes.push({stop(){try{lfo.stop();lfo2.stop();}catch{}},disconnect(){try{lfo.disconnect();lfo2.disconnect();fg.disconnect();gg.disconnect();}catch{}}});
   }
   src.start(t,Math.random()*2);
   ambientNodes.push({gain:g,stop(){try{src.stop();}catch{}},disconnect(){try{src.disconnect();filter.disconnect();g.disconnect();panner&&panner.disconnect();}catch{}}});
  }catch{}
 }
 function layerPad(notes,{gain=.018,type="sine",lfoHz=.11,pan=0}={}){
  if(!ctx)return;
  notes.forEach((f,i)=>{
   try{
    const t=ctx.currentTime,osc=ctx.createOscillator();osc.type=type;osc.frequency.value=f;
    const osc2=ctx.createOscillator();osc2.type="triangle";osc2.frequency.value=f*.9985;
    const filter=ctx.createBiquadFilter();filter.type="lowpass";filter.frequency.value=740;filter.Q.value=.4;
    const g=ctx.createGain();g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(gain*(1-i*.14),t+3.2);
    const panner=ctx.createStereoPanner?ctx.createStereoPanner():null;if(panner)panner.pan.value=clamp(pan+(i%2?.28:-.28),-1,1);
    const lfo=ctx.createOscillator();lfo.frequency.value=lfoHz+i*.037;const lg=ctx.createGain();lg.gain.value=gain*.32;lfo.connect(lg);lg.connect(g.gain);
    osc.connect(filter);osc2.connect(filter);filter.connect(g);
    if(panner){g.connect(panner);panner.connect(ambientBus);}else g.connect(ambientBus);
    osc.start(t);osc2.start(t);lfo.start(t);
    ambientNodes.push({gain:g,stop(){try{osc.stop();osc2.stop();lfo.stop();}catch{}},disconnect(){try{osc.disconnect();osc2.disconnect();filter.disconnect();g.disconnect();lfo.disconnect();lg.disconnect();panner&&panner.disconnect();}catch{}}});
   }catch{}
  });
 }
 const AMBIENCE={
  maple:{noise:[{kind:"pink",type:"bandpass",freq:440,q:.55,gain:.05,lfoHz:.07,freqDepth:150,gainDepth:.018},{kind:"brown",type:"lowpass",freq:180,q:.4,gain:.045,lfoHz:.05,freqDepth:30,gainDepth:.01}],pad:[[110,146.83,220]],events:["leaf","chime"]},
  newyear:{noise:[{kind:"brown",type:"lowpass",freq:150,q:.4,gain:.05,lfoHz:.06,freqDepth:25,gainDepth:.012},{kind:"pink",type:"bandpass",freq:620,q:.5,gain:.022,lfoHz:.09,freqDepth:180,gainDepth:.008}],pad:[[98,146.83,196]],events:["sparkle"]},
  christmas:{noise:[{kind:"pink",type:"highpass",freq:900,q:.5,gain:.022,lfoHz:.08,freqDepth:200,gainDepth:.008},{kind:"brown",type:"lowpass",freq:200,q:.5,gain:.04,lfoHz:.05,freqDepth:40,gainDepth:.01}],pad:[[130.81,196,261.63]],events:["bell","sparkle"]},
  spring:{noise:[{kind:"pink",type:"bandpass",freq:520,q:.6,gain:.04,lfoHz:.07,freqDepth:140,gainDepth:.015}],pad:[[110,164.81,246.94]],events:["pluck","chime"]},
  lantern:{noise:[{kind:"pink",type:"bandpass",freq:720,q:.9,gain:.04,lfoHz:.22,freqDepth:200,gainDepth:.018},{kind:"brown",type:"lowpass",freq:190,q:.4,gain:.035,lfoHz:.07,freqDepth:30,gainDepth:.01}],pad:[[146.83,220,293.66]],events:["pluck","water"]},
  mayday:{noise:[{kind:"brown",type:"lowpass",freq:240,q:.5,gain:.04,lfoHz:.06,freqDepth:40,gainDepth:.01},{kind:"pink",type:"bandpass",freq:900,q:1.2,gain:.018,lfoHz:.12,freqDepth:200,gainDepth:.008}],pad:[[98,146.83,220]],events:["tick"]},
  dragonboat:{noise:[{kind:"pink",type:"bandpass",freq:640,q:.8,gain:.055,lfoHz:.3,freqDepth:220,gainDepth:.022},{kind:"brown",type:"lowpass",freq:170,q:.4,gain:.04,lfoHz:.08,freqDepth:30,gainDepth:.012}],pad:[[110,146.83,196]],events:["drum","water"]},
  midautumn:{noise:[{kind:"pink",type:"highpass",freq:3400,q:1.4,gain:.012,lfoHz:.35,freqDepth:260,gainDepth:.008},{kind:"brown",type:"lowpass",freq:190,q:.5,gain:.04,lfoHz:.05,freqDepth:30,gainDepth:.01}],pad:[[130.81,196,329.63]],events:["cricket","flute"]},
  national:{noise:[{kind:"pink",type:"bandpass",freq:480,q:.55,gain:.045,lfoHz:.06,freqDepth:150,gainDepth:.016},{kind:"brown",type:"lowpass",freq:170,q:.4,gain:.04,lfoHz:.05,freqDepth:30,gainDepth:.01}],pad:[[110,164.81,220]],events:["chime"]},
  works:{noise:[{kind:"pink",type:"highpass",freq:2400,q:.6,gain:.014,lfoHz:.1,freqDepth:300,gainDepth:.01}],pad:[[87.31,130.81,196,329.63]],events:["sparkle","chime"]},
  globe:{noise:[{kind:"pink",type:"bandpass",freq:560,q:.5,gain:.03,lfoHz:.06,freqDepth:160,gainDepth:.012},{kind:"brown",type:"lowpass",freq:160,q:.4,gain:.045,lfoHz:.05,freqDepth:25,gainDepth:.01}],pad:[[110,164.81,246.94,329.63]],events:["ping","chime"]}
 };
 const PENTA=[261.63,293.66,329.63,392,440,523.25];
 const PENTA_HI=[523.25,587.33,659.25,783.99,880];
 function ambEvent(){
  if(!ready())return;
  const list=AMBIENCE[sceneKind]?.events||[];if(!list.length)return;
  const pick=list[Math.floor(Math.random()*list.length)];
  const pan=rnd(-.55,.55);
  if(pick==="leaf")noise({buffer:"pink",type:"bandpass",freq:rnd(1600,2500),q:1.1,peak:.035,attack:.06,decay:rnd(.35,.7),pan});
  else if(pick==="chime")bell(PENTA[Math.floor(Math.random()*PENTA.length)]*2,{peak:.028,decay:2.2,pan,send:.8});
  else if(pick==="sparkle")tone({wave:"sine",freq:rnd(1800,3200),endFreq:rnd(2400,3800),peak:.018,attack:.02,decay:.9,pan,send:.8});
  else if(pick==="bell")bell(PENTA_HI[Math.floor(Math.random()*PENTA_HI.length)],{peak:.03,decay:1.6,pan,send:.7});
  else if(pick==="pluck")pluck(PENTA[Math.floor(Math.random()*PENTA.length)],{peak:.04,decay:1.5,pan});
  else if(pick==="water")tone({wave:"sine",freq:rnd(420,560),endFreq:rnd(180,240),peak:.03,attack:.01,decay:.32,pan,send:.5});
  else if(pick==="tick")noise({buffer:"white",type:"bandpass",freq:rnd(1500,2100),q:3,peak:.022,attack:.004,decay:.09,pan:rnd(-.3,.3)});
  else if(pick==="drum")tone({wave:"sine",freq:82,endFreq:46,peak:.09,attack:.01,decay:.42,pan:rnd(-.2,.2),send:.35});
  else if(pick==="cricket"){
   for(let i=0;i<3;i++)tone({wave:"sine",freq:rnd(4100,4600),peak:.008,attack:.005,decay:.045,pan,when:i*.07});
  }
  else if(pick==="flute"){tone({wave:"sine",freq:rnd(392,523),peak:.026,attack:.09,decay:1.4,pan,send:.85});tone({wave:"sine",freq:rnd(784,1046),peak:.01,attack:.1,decay:1.1,pan,send:.85});}
  else if(pick==="ping"){bell(rnd(740,880),{peak:.026,decay:1.8,pan,send:.8,partial:2.6});}
 }
 function startAmbient(){
  if(!ctx||!enabled||ambientNodes.length)return;
  const spec=AMBIENCE[sceneKind]||AMBIENCE.maple;
  for(const n of spec.noise)layerNoise(n);
  if(spec.pad)layerPad(spec.pad,{gain:.016});
  nextEvent=performance.now()+rnd(1500,3800);
  if(!ambTimer)ambTimer=setInterval(()=>{if(!ready())return;if(performance.now()>=nextEvent){nextEvent=performance.now()+rnd(2600,7200);ambEvent();}},500);
 }
 /** Switch the ambient bed to the active world (called from setScene). */
 function setScene(kind){
  sceneKind=AMBIENCE[kind]?kind:"maple";
  if(ambientNodes.length){stopAmbient();if(unlocked&&enabled)setTimeout(()=>{if(unlocked&&enabled)startAmbient();},120);}
  else if(unlocked&&enabled)startAmbient();
 }

 /* ---- fireworks: soft rocket whoosh + layered, warm multi-stage bloom ---- */
 function rocket(pan=0){
  if(!ready())return;
  noise({buffer:"pink",type:"bandpass",freq:rnd(420,560),endFreq:rnd(1700,2300),q:1.6,peak:.075,attack:.14,decay:1.05,pan,send:.25});
  tone({wave:"sine",freq:rnd(220,280),endFreq:rnd(760,980),peak:.022,attack:.08,decay:.92,pan,send:.3});
 }
 function explosion(pan=0,{size=1,kind=0}={}){
  if(!ready())return;
  const now=performance.now(),gap=now-lastExplosion;lastExplosion=now;
  const damp=gap<110?.45:gap<240?.72:1;
  const s=clamp(size,.5,2.2),tune=1-kind*.045;
  // 1. sub-bass bloom
  tone({wave:"sine",freq:92*tune,endFreq:34,peak:.3*s*damp,attack:.012,decay:.52+s*.12,pan:pan*.45,send:.25});
  // 2. body: low-passed noise burst that closes quickly
  noise({buffer:"pink",type:"lowpass",freq:1900*tune,endFreq:170,q:.7,peak:.26*s*damp,attack:.006,decay:.42,pan,send:.3});
  // 3. airy shimmer that lingers
  noise({buffer:"white",type:"highpass",freq:4600,q:.6,peak:.032*s*damp,attack:.06,decay:1.25,pan:pan*.8,send:.55});
  // 4. scattered embers
  const pops=4+Math.floor(s*5);
  for(let i=0;i<pops;i++){
   noise({buffer:"white",type:"bandpass",freq:rnd(1500,3200),q:2,peak:rnd(.018,.038)*damp,attack:.003,decay:rnd(.06,.14),pan:clamp(pan+rnd(-.5,.5),-1,1),when:rnd(.12,.55+s*.25),send:.5});
  }
  // 5. distant echo tail
  noise({buffer:"brown",type:"lowpass",freq:260,endFreq:110,q:.6,peak:.07*s*damp,attack:.09,decay:1.5,pan,send:.4,when:.08});
 }

 /* ---- per-world interaction cues ---- */
 function leafShake(){
  if(!ready())return;
  for(let i=0;i<3;i++)noise({buffer:"pink",type:"bandpass",freq:rnd(1200,2100),endFreq:rnd(1900,2900),q:1.3,peak:.085-i*.014,attack:.05,decay:rnd(.45,.8),pan:rnd(-.5,.5),when:i*.07,send:.3});
  noise({buffer:"white",type:"highpass",freq:3600,q:.7,peak:.028,attack:.1,decay:.95,send:.35});
 }
 function snowShower(){
  if(!ready())return;
  noise({buffer:"pink",type:"highpass",freq:2800,q:.7,peak:.05,attack:.16,decay:1.15,send:.5});
  [1046.5,1318.5,1567.98].forEach((f,i)=>bell(f,{peak:.032,decay:1.1,pan:rnd(-.4,.4),when:i*.09,send:.8}));
 }
 function ripple(pan=0){
  if(!ready())return;
  tone({wave:"sine",freq:rnd(520,620),endFreq:rnd(230,290),peak:.08,attack:.008,decay:.34,pan,send:.45});
  tone({wave:"sine",freq:rnd(820,960),endFreq:rnd(420,500),peak:.03,attack:.006,decay:.22,pan:clamp(pan+.12,-1,1),when:.07,send:.5});
  noise({buffer:"pink",type:"bandpass",freq:900,q:1.1,peak:.025,attack:.04,decay:.42,pan,when:.04,send:.3});
 }
 function sonar(pan=0){
  if(!ready())return;
  bell(784,{peak:.055,decay:1.9,pan,send:.9,partial:2.4});
  tone({wave:"sine",freq:1174.66,peak:.02,attack:.02,decay:1.4,pan,when:.12,send:.9});
 }
 function gearClick(){
  if(!ready())return;
  for(let i=0;i<3;i++)tone({wave:"triangle",freq:rnd(420,500)-i*24,endFreq:rnd(300,360),peak:.055*(1-i*.2),attack:.004,decay:.09,when:i*.085});
  noise({buffer:"white",type:"bandpass",freq:2100,q:3,peak:.03,attack:.004,decay:.12,when:.02,send:.35});
 }
 function chime(){
  if(!ready())return;
  [523.25,659.25,783.99,1046.5].forEach((f,i)=>bell(f,{peak:.055-i*.006,decay:1.5+i*.15,pan:(i%2?.22:-.22),when:i*.075,send:.75}));
 }
 function cardOpen(){
  if(!ready())return;
  bell(440,{peak:.045,decay:.7,send:.6,partial:2});
  bell(659.25,{peak:.04,decay:.95,when:.075,send:.75,partial:2});
 }
 function cardClose(){
  if(!ready())return;
  bell(587.33,{peak:.036,decay:.55,send:.6,partial:2});
  bell(392,{peak:.032,decay:.75,when:.06,send:.65,partial:2});
 }
 function tick(){
  if(!ready())return;
  tone({wave:"sine",freq:760,endFreq:520,peak:.035,attack:.004,decay:.075,send:.25});
  noise({buffer:"white",type:"bandpass",freq:1700,q:4,peak:.022,attack:.003,decay:.05});
 }
 function whoosh(){
  if(!ready())return;
  noise({buffer:"pink",type:"bandpass",freq:280,endFreq:1150,q:1.1,peak:.06,attack:.18,decay:.7,send:.4});
  noise({buffer:"pink",type:"bandpass",freq:1150,endFreq:300,q:1.2,peak:.035,attack:.24,decay:.75,when:.22,send:.4});
  tone({wave:"sine",freq:196,endFreq:293.66,peak:.018,attack:.12,decay:.62,send:.5});
 }

 /* ---- charge hold: a soft rising tone while holding before a firework launch ---- */
 function startCharge(){
  if(!ready())return;
  try{
   if(chargeOsc)return;
   chargeOsc=ctx.createOscillator();chargeOsc.type="triangle";chargeOsc.frequency.value=170;
   const sub=ctx.createOscillator();sub.type="sine";sub.frequency.value=85;
   const filter=ctx.createBiquadFilter();filter.type="lowpass";filter.frequency.value=900;
   chargeGain=ctx.createGain();chargeGain.gain.value=.0001;
   chargeOsc.connect(filter);sub.connect(filter);filter.connect(chargeGain);chargeGain.connect(sfxBus);
   const sg=ctx.createGain();sg.gain.value=.25;chargeGain.connect(sg);sg.connect(reverb);
   chargeOsc.start();sub.start();chargeOsc.userDataSub=sub;
  }catch{chargeOsc=null;}
 }
 function updateCharge(level){
  if(!chargeOsc||!chargeGain||!ctx)return;
  try{
   const t=ctx.currentTime,l=clamp(level,0,1);
   chargeOsc.frequency.setTargetAtTime(170+l*480,t,.06);
   chargeGain.gain.setTargetAtTime(.0001+l*.026,t,.06);
  }catch{}
 }
 function stopCharge(){
  if(!chargeOsc)return;
  try{
   const t=ctx.currentTime,osc=chargeOsc,gain=chargeGain,sub=osc.userDataSub;
   chargeOsc=null;chargeGain=null;
   gain.gain.setTargetAtTime(.0001,t,.04);
   setTimeout(()=>{try{osc.stop();sub&&sub.stop();gain.disconnect();}catch{}},260);
  }catch{chargeOsc=null;chargeGain=null;}
 }

 // Keep the ambience running after mobile browsers re-suspend and re-resume the context.
 if(typeof document!=="undefined"){
  document.addEventListener("visibilitychange",()=>{if(!document.hidden&&unlocked&&enabled&&ctx&&ctx.state==="running"&&!ambientNodes.length)startAmbient();});
 }

 return {unlock,setEnabled,toggle,state,duck,unduck,setScene,rocket,explosion,leafShake,snowShower,ripple,sonar,gearClick,chime,cardOpen,cardClose,tick,whoosh,startCharge,updateCharge,stopCharge};
}
