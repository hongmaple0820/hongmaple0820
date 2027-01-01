// Procedural WebAudio soundscape for the seasonal worlds — no audio files.
// Every sound is synthesized: fireworks (rocket whistle, layered explosion, crackle tail, stereo pan),
// plus per-world interaction cues. The context is only created after a real user gesture so
// browsers never block it, and a single persisted toggle mutes the whole engine.

const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));

export function createAudioEngine({storageKey="hm-experience-sound"}={}){
 let ctx=null,master=null,compressor=null,noiseBuffer=null,enabled=true,unlocked=false,lastExplosion=0,chargeOsc=null,chargeGain=null;
 try{if(localStorage.getItem(storageKey)==="off")enabled=false;}catch{}

 function ensure(){
  if(ctx)return ctx;
  const AC=typeof window!=="undefined"&&(window.AudioContext||window.webkitAudioContext);
  if(!AC)return null;
  try{
   ctx=new AC();
   compressor=ctx.createDynamicsCompressor();
   compressor.threshold.value=-16;compressor.knee.value=16;compressor.ratio.value=6;compressor.attack.value=.004;compressor.release.value=.24;
   master=ctx.createGain();master.gain.value=.55;
   compressor.connect(master);master.connect(ctx.destination);
   const len=Math.floor(ctx.sampleRate*1.2),buffer=ctx.createBuffer(1,len,ctx.sampleRate),data=buffer.getChannelData(0);
   for(let i=0;i<len;i++)data[i]=Math.random()*2-1;
   noiseBuffer=buffer;
  }catch{ctx=null;}
  return ctx;
 }
 function unlock(){
  unlocked=true;
  const c=ensure();if(!c)return;
  if(c.state==="suspended")c.resume().catch(()=>{});
 }
 function setEnabled(v){enabled=!!v;try{localStorage.setItem(storageKey,enabled?"on":"off");}catch{}return enabled;}
 function toggle(){return setEnabled(!enabled);}
 function ready(){return !!ctx&&enabled&&ctx.state==="running";}
 function state(){return {enabled,unlocked,context:ctx?ctx.state:"none"};}
 function connectOut(node,pan){
  if(ctx.createStereoPanner){
   const panner=ctx.createStereoPanner();panner.pan.value=clamp(pan||0,-1,1);
   node.connect(panner);panner.connect(compressor);
  }else node.connect(compressor);
 }
 function noise({type="lowpass",freq=1200,endFreq=null,q=.8,peak=.2,attack=.005,decay=.4,pan=0,when=0}){
  if(!ready())return;
  try{
   const t=ctx.currentTime+when,src=ctx.createBufferSource();src.buffer=noiseBuffer;src.loop=true;
   const filter=ctx.createBiquadFilter();filter.type=type;filter.Q.value=q;
   filter.frequency.setValueAtTime(freq,t);
   if(endFreq)filter.frequency.exponentialRampToValueAtTime(Math.max(40,endFreq),t+attack+decay);
   const gain=ctx.createGain();
   gain.gain.setValueAtTime(.0001,t);
   gain.gain.exponentialRampToValueAtTime(Math.max(.0002,peak),t+attack);
   gain.gain.exponentialRampToValueAtTime(.0001,t+attack+decay);
   src.connect(filter);filter.connect(gain);connectOut(gain,pan);
   src.start(t);src.stop(t+attack+decay+.05);
  }catch{}
 }
 function tone({wave="sine",freq=440,endFreq=null,peak=.2,attack=.005,decay=.35,pan=0,when=0}){
  if(!ready())return;
  try{
   const t=ctx.currentTime+when,osc=ctx.createOscillator();osc.type=wave;
   osc.frequency.setValueAtTime(freq,t);
   if(endFreq)osc.frequency.exponentialRampToValueAtTime(Math.max(20,endFreq),t+attack+decay);
   const gain=ctx.createGain();
   gain.gain.setValueAtTime(.0001,t);
   gain.gain.exponentialRampToValueAtTime(Math.max(.0002,peak),t+attack);
   gain.gain.exponentialRampToValueAtTime(.0001,t+attack+decay);
   osc.connect(gain);connectOut(gain,pan);
   osc.start(t);osc.stop(t+attack+decay+.05);
  }catch{}
 }

 /* ---- fireworks: rocket whistle + multi-stage explosion with stereo pan ---- */
 function rocket(pan=0){
  noise({type:"bandpass",freq:640,endFreq:2800,q:2.6,peak:.13,attack:.09,decay:.82,pan});
  tone({wave:"triangle",freq:280,endFreq:1250,peak:.035,attack:.05,decay:.8,pan});
 }
 function explosion(pan=0,{size=1,kind=0}={}){
  if(!ready())return;
  const now=performance.now(),gap=now-lastExplosion;lastExplosion=now;
  const damp=gap<120?.4:gap<260?.7:1; // keep rapid salvos from clipping or sounding harsh
  const s=clamp(size,.5,2.2);
  tone({wave:"sine",freq:156-kind*9,endFreq:36,peak:.5*s*damp,attack:.008,decay:.55+s*.15,pan:pan*.55});
  noise({type:"lowpass",freq:2900+kind*260,endFreq:210,q:.7,peak:.4*s*damp,attack:.004,decay:.3,pan});
  noise({type:"highpass",freq:4200,q:.6,peak:.09*s*damp,attack:.05,decay:1.1,pan:pan*.8});
  const pops=5+Math.floor(s*7);
  for(let i=0;i<pops;i++){
   noise({type:"bandpass",freq:1700+Math.random()*2800,q:1.5,peak:.07+Math.random()*.09,attack:.002,decay:.05,pan:clamp(pan+(Math.random()-.5)*.5,-1,1),when:.1+Math.random()*(.45+s*.3)});
  }
 }

 /* ---- per-world interaction cues ---- */
 function leafShake(){
  noise({type:"bandpass",freq:1500,endFreq:2500,q:.9,peak:.2,attack:.05,decay:.75});
  noise({type:"highpass",freq:3300,q:.7,peak:.09,attack:.09,decay:.95});
 }
 function snowShower(){
  noise({type:"highpass",freq:5200,q:.8,peak:.075,attack:.1,decay:.95});
  for(let i=0;i<4;i++)tone({wave:"sine",freq:1500+i*430+Math.random()*160,peak:.05,attack:.01,decay:.55,when:i*.08});
 }
 function ripple(pan=0){
  tone({wave:"sine",freq:540,endFreq:210,peak:.14,attack:.006,decay:.3,pan});
  noise({type:"bandpass",freq:950,q:1.2,peak:.05,attack:.03,decay:.35,pan,when:.05});
 }
 function gearClick(){
  for(let i=0;i<4;i++)tone({wave:"triangle",freq:760+i*130,endFreq:520+i*95,peak:.1*(1-i*.14),attack:.003,decay:.07,when:i*.07});
  noise({type:"bandpass",freq:2300,q:2.2,peak:.07,attack:.004,decay:.14});
 }
 function chime(){
  const notes=[880,1174.7,1318.5,1760];
  notes.forEach((f,i)=>tone({wave:"sine",freq:f,peak:.075,attack:.005,decay:.5,when:i*.055}));
  noise({type:"highpass",freq:5200,q:.8,peak:.05,attack:.02,decay:.5});
 }
 function cardOpen(){tone({wave:"sine",freq:523.25,peak:.09,attack:.01,decay:.24});tone({wave:"sine",freq:783.99,peak:.075,attack:.01,decay:.4,when:.09});}
 function cardClose(){tone({wave:"sine",freq:659.25,peak:.07,attack:.01,decay:.2});tone({wave:"sine",freq:440,peak:.06,attack:.01,decay:.3,when:.07});}
 function tick(){tone({wave:"sine",freq:1180,peak:.05,attack:.004,decay:.08});}
 function whoosh(){
  noise({type:"bandpass",freq:320,endFreq:1200,q:1.1,peak:.08,attack:.12,decay:.55});
  tone({wave:"sine",freq:196,endFreq:294,peak:.03,attack:.08,decay:.5});
 }

 /* ---- charge hold: a soft rising tone while holding before a firework launch ---- */
 function startCharge(){
  if(!ready())return;
  try{
   if(chargeOsc)return;
   chargeOsc=ctx.createOscillator();chargeOsc.type="triangle";chargeOsc.frequency.value=180;
   chargeGain=ctx.createGain();chargeGain.gain.value=.0001;
   chargeOsc.connect(chargeGain);chargeGain.connect(compressor);chargeOsc.start();
  }catch{chargeOsc=null;}
 }
 function updateCharge(level){
  if(!chargeOsc||!chargeGain||!ctx)return;
  try{
   const t=ctx.currentTime,l=clamp(level,0,1);
   chargeOsc.frequency.setTargetAtTime(180+l*540,t,.05);
   chargeGain.gain.setTargetAtTime(.0001+l*.035,t,.05);
  }catch{}
 }
 function stopCharge(){
  if(!chargeOsc)return;
  try{
   const t=ctx.currentTime,osc=chargeOsc,gain=chargeGain;
   chargeOsc=null;chargeGain=null;
   gain.gain.setTargetAtTime(.0001,t,.04);
   setTimeout(()=>{try{osc.stop();gain.disconnect();}catch{}},220);
  }catch{chargeOsc=null;chargeGain=null;}
 }

 return {unlock,setEnabled,toggle,state,rocket,explosion,leafShake,snowShower,ripple,gearClick,chime,cardOpen,cardClose,tick,whoosh,startCharge,updateCharge,stopCharge};
}
