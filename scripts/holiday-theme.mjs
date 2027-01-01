import { writeFile, mkdir } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const OUTPUT = resolve(ROOT, "assets/holiday-scene.svg");
const PORTALS_DIR = resolve(ROOT, "assets/portals");
const FOOTER_OUTPUT = resolve(ROOT, "assets/hongmaple-footer.svg");
const TZ = "Asia/Shanghai";
export const EXPERIENCE_URL = "https://hongmaple0820.github.io/hongmaple0820/";
export const THEMES = {
  newyear:{title:"新年快乐",en:"HAPPY NEW YEAR",subtitle:"A new chapter begins · 下一章，从今夜起笔",palette:["#101A2C","#263D59","#F5B85C","#F27A52"]},
  spring:{title:"新春 · 万象更新",en:"LUNAR NEW YEAR",subtitle:"A bright beginning, a year of possibility",palette:["#321B28","#702D32","#F2B85C","#E65C45"]},
  lantern:{title:"元宵 · 灯火映团圆",en:"LANTERN FESTIVAL",subtitle:"Under the lantern-lit sky",palette:["#251C38","#56345D","#F5C86A","#E98555"]},
  dragonboat:{title:"端午 · 竞渡逐浪",en:"DRAGON BOAT FESTIVAL",subtitle:"Tradition in motion",palette:["#102E35","#1E5960","#D7C58C","#69B8A7"]},
  mayday:{title:"五一 · 致敬每一份创造",en:"MAY DAY",subtitle:"Built with care, made by hand",palette:["#243A38","#48645A","#F2C27A","#E17B4A"]},
  midautumn:{title:"中秋 · 月满人间",en:"MID-AUTUMN FESTIVAL",subtitle:"A quiet moment beneath the moon",palette:["#151E35","#334A69","#F2D89A","#C98E68"]},
  national:{title:"山河锦绣 · 盛世华章",en:"NATIONAL DAY",subtitle:"A horizon shaped by hope",palette:["#251E2A","#58333B","#F1C477","#C84B43"]},
  christmas:{title:"圣诞快乐",en:"MERRY CHRISTMAS",subtitle:"A little warmth for the winter",palette:["#142B2A","#244A43","#E8D4A7","#C85B48"]},
  maple:{title:"鸿枫 · 开源与创造",en:"HONGMAPLE · OPEN SOURCE",subtitle:"Independent work. Thoughtful engineering.",palette:["#24282D","#3B4148","#E17B4A","#B74735"]}
};
export const PORTAL_ORDER = ["maple","newyear","christmas","spring","lantern","mayday","dragonboat","midautumn","national"];
function parts(date) {
 const a=new Intl.DateTimeFormat("en-CA",{timeZone:TZ,year:"numeric",month:"numeric",day:"numeric"}).formatToParts(date);
 return Object.fromEntries(a.filter(x=>x.type!=="literal").map(x=>[x.type,Number(x.value)]));
}
function rawLunarParts(date) {
 const a=new Intl.DateTimeFormat("en-u-ca-chinese",{timeZone:TZ,month:"numeric",day:"numeric"}).formatToParts(date);
 const raw=a.find(x=>x.type==="month")?.value||"", m=raw.match(/^(\d+)/);
 return {month:m?Number(m[1]):0,day:Number(a.find(x=>x.type==="day")?.value||0),leap:/bis/i.test(raw)};
}
// Hong Kong Observatory's published lunar-new-year civil dates. ICU can place
// a conjunction near midnight on an adjacent civil day; calibrate each lunar
// year against the official day-one boundary, then apply that offset all year.
const LUNAR_YEAR_STARTS = [
 "2025-01-29","2026-02-17","2027-02-06","2028-01-26","2029-02-13",
 "2030-02-03","2031-01-23","2032-02-11","2033-01-31","2034-02-19"
];
export function lunarParts(date) {
 const p=parts(date), key=p.year+"-"+String(p.month).padStart(2,"0")+"-"+String(p.day).padStart(2,"0");
 let start=null;
 for(const value of LUNAR_YEAR_STARTS)if(value<=key)start=value;
 if(!start)return rawLunarParts(date);
 const [y,m,d]=start.split("-").map(Number);
 const boundary=new Date(Date.UTC(y,m-1,d,4)-8*3600000);
 let offset=0;
 for(const candidate of [0,1,-1]) {
   const probe=rawLunarParts(new Date(boundary.getTime()+candidate*86400000));
   if(probe.month===1&&probe.day===1&&!probe.leap){offset=candidate;break;}
 }
 return rawLunarParts(new Date(date.getTime()+offset*86400000));
}
const utc=p=>Date.UTC(p.year,p.month-1,p.day);
const diff=(a,b)=>Math.round((utc(b)-utc(a))/86400000);
function nextLunar(now,month,day,minOffset=0) {
 for(let i=minOffset;i<=370;i++){const d=new Date(now.getTime()+i*86400000),l=lunarParts(d);if(!l.leap&&l.month===month&&l.day===day)return parts(d);}
 throw new Error("Could not locate lunar festival");
}
function nextDate(now,month,day) {
 const p=parts(now),t={year:p.year,month,day};
 if(diff(p,t)<=0)t.year++;
 return t;
}
export function selectFestival(date) {
 const p=parts(date),l=lunarParts(date);
 if((p.month===12&&p.day>=28)||(p.month===1&&p.day<=2))return {id:"newyear",...THEMES.newyear,countdown:nextDate(date,1,1),countdownLabel:"DAYS TO THE NEW YEAR"};
 if(p.month===12&&p.day>=20&&p.day<=26)return {id:"christmas",...THEMES.christmas};
 if(l.month===1&&l.day>=1&&l.day<=3&&!l.leap)return {id:"spring",...THEMES.spring,countdown:nextLunar(date,1,1,330),countdownLabel:"距离下一个春节"};
 if(l.month===1&&l.day>=14&&l.day<=16&&!l.leap)return {id:"lantern",...THEMES.lantern};
 if(l.month===5&&l.day>=4&&l.day<=6&&!l.leap)return {id:"dragonboat",...THEMES.dragonboat};
 if(l.month===8&&l.day>=14&&l.day<=16&&!l.leap)return {id:"midautumn",...THEMES.midautumn};
 if(p.month===5&&p.day>=1&&p.day<=5)return {id:"mayday",...THEMES.mayday};
 if(p.month===10&&p.day>=1&&p.day<=7)return {id:"national",...THEMES.national};
 return {id:"maple",...THEMES.maple};
}
const esc=s=>String(s).replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;");
const SERIF="'Noto Serif SC','Source Han Serif SC','Songti SC','STSong','SimSun',Georgia,serif";
const MONO="'SFMono-Regular',Consolas,'Liberation Mono',Menlo,monospace";
const SANS="'Noto Sans SC','PingFang SC','Microsoft YaHei',Arial,sans-serif";

/* ----------------------------- shared motifs ----------------------------- */
function stars(){return Array.from({length:42},(_,i)=>'<circle cx="'+((i*197+43)%1180+10)+'" cy="'+((i*83+19)%190+8)+'" r="'+((i%3)*.35+.55).toFixed(2)+'" fill="#F8E7C7" opacity="'+(.22+(i%5)*.12).toFixed(2)+'"/>').join("");}
// A firework is composed of an OUTER <g transform="translate(x y)"> that places it in the sky
// and an INNER <g class="burst"> that only carries the CSS scale/opacity animation. Putting
// both on one node lets the CSS transform override the SVG translate and the burst collapses
// to the top-left corner (invisible) — keep the two layers separate.
function burstCore(color,r,rays,core){
 const spokes=Array.from({length:rays},(_,i)=>{
  const ang=(i*360/rays).toFixed(1),len=(r*(i%2?.66:1)).toFixed(1);
  return '<path d="M0 -'+(r*.24).toFixed(1)+'V-'+len+'" transform="rotate('+ang+')"/>';
 }).join("");
 const embers=Array.from({length:Math.round(rays/2)},(_,i)=>{
  const ang=(i*720/rays+11)*Math.PI/180,rad=r*(i%2?.86:.72);
  return '<circle cx="'+(Math.sin(ang)*rad).toFixed(1)+'" cy="'+(-Math.cos(ang)*rad).toFixed(1)+'" r="'+(Math.max(1.2,r*.075)).toFixed(1)+'" fill="'+color+'" stroke="none"/>';
 }).join("");
 return '<circle r="'+(r*1.35).toFixed(1)+'" fill="url(#fwGlow)" stroke="none"/>'+
  '<circle class="fw-ring" r="'+(r*.36).toFixed(1)+'" fill="none" stroke="'+color+'" stroke-width="1.4" stroke-opacity=".8"/>'+
  '<g stroke="'+color+'" stroke-width="2.1" stroke-linecap="round">'+spokes+'</g>'+embers+
  '<circle r="'+(Math.max(2.4,r*.085)).toFixed(1)+'" fill="'+(core||"#FFF0C8")+'" stroke="none"/>';
}
function fireworks(color,coords,delayStep=.47){
 return coords.map(([x,y,r],n)=>{
  const len=coords.length,delay=+(n*delayStep).toFixed(2);
  return '<g transform="translate('+x+' '+y+')"><g class="burst" style="--delay:'+delay+'s">'+burstCore(color,r,18)+'</g>'+
   '<g transform="translate('+(x+4)+' '+(y+6)+')"><g class="burst" style="--delay:'+(delay+.09).toFixed(2)+'s">'+burstCore("#F4D48B",r*.62,12,"#FFF6DC")+'</g></g></g>';
 }).join("");
}
function city(fill="#182C38",opacity=".86"){
 return '<g fill="'+fill+'" opacity="'+opacity+'"><path d="M0 270V205H65V170H112V225H165V185H220V270Z"/><path d="M710 270V200H770V150H810V210H865V175H920V270Z"/><path d="M1000 270V190H1060V155H1110V215H1200V270Z"/></g>'+
 '<g fill="#F6C96D" opacity=".72"><rect x="26" y="216" width="4" height="6"/><rect x="40" y="216" width="4" height="6"/><rect x="54" y="216" width="4" height="6"/><rect x="76" y="182" width="4" height="6"/><rect x="90" y="182" width="4" height="6"/><rect x="76" y="198" width="4" height="6"/><rect x="104" y="182" width="4" height="6"/><rect x="128" y="198" width="4" height="6"/><rect x="128" y="212" width="4" height="6"/><rect x="146" y="198" width="4" height="6"/><rect x="728" y="214" width="4" height="6"/><rect x="742" y="214" width="4" height="6"/><rect x="782" y="164" width="4" height="6"/><rect x="796" y="164" width="4" height="6"/><rect x="782" y="180" width="4" height="6"/><rect x="824" y="196" width="4" height="6"/><rect x="838" y="210" width="4" height="6"/><rect x="878" y="190" width="4" height="6"/><rect x="892" y="190" width="4" height="6"/><rect x="1016" y="204" width="4" height="6"/><rect x="1030" y="204" width="4" height="6"/><rect x="1072" y="170" width="4" height="6"/><rect x="1086" y="170" width="4" height="6"/><rect x="1072" y="186" width="4" height="6"/><rect x="1122" y="202" width="4" height="6"/><rect x="1136" y="202" width="4" height="6"/></g>';
}
function lantern(x,y,scale=1){return '<g transform="translate('+x+' '+y+') scale('+scale+')"><path d="M0 -34V-18" stroke="#D7B77A" stroke-width="2"/><path d="M-17 -18Q-25 0 -17 20Q0 32 17 20Q25 0 17 -18Z" fill="#B83F38" stroke="#F2C779" stroke-width="2"/><path d="M-9 -13Q0 -19 9 -13V17Q0 24 -9 17Z" fill="#D85B48" opacity=".55"/><path d="M-9 24V34M0 25V39M9 24V34" stroke="#E8B85F" stroke-width="2"/><path d="M-11 0H11" stroke="#F8DDA9" opacity=".5"/></g>';}
function tree(){return '<g transform="translate(910 0)"><ellipse cx="0" cy="272" rx="105" ry="15" fill="#081D1B" opacity=".6"/><path d="M0 258V105" stroke="#8D6547" stroke-width="16"/>'+[0,1,2,3,4].map(i=>'<path d="M0 '+(75+i*39)+'L-'+(62-i*6)+' '+(143+i*30)+'Q0 '+(160+i*30)+' '+(62-i*6)+' '+(143+i*30)+'Z" fill="'+(i%2?'#174A3E':'#23624E')+'" stroke="#78A88A" stroke-opacity=".28" stroke-width="2"/>').join("")+'<path d="M0 48L-11 70H11Z" fill="#F6D58B" stroke="#FFF0C8"/>'+Array.from({length:13},(_,i)=>'<circle class="twinkle" style="--delay:'+((i%4)*.7)+'s" cx="'+(Math.sin(i*2.2)*42)+'" cy="'+(105+i*12)+'" r="5" fill="'+(i%3===0?'#D95E4E':i%3===1?'#F2C66D':'#D9E4C8')+'" stroke="#FCE9C4" stroke-width=".8"/>').join("")+'<path d="M-86 270Q0 240 86 270" fill="none" stroke="#D9C49A" stroke-width="2" opacity=".45"/></g>';}
function moon(b){return '<g><circle cx="940" cy="112" r="70" fill="#F6E2AE" opacity=".08"/><circle cx="940" cy="112" r="51" fill="#F6E2AE"/><circle cx="925" cy="97" r="51" fill="'+b+'"/><circle cx="940" cy="112" r="62" fill="none" stroke="#F6E2AE" stroke-opacity=".28" stroke-width="1.5"/></g>';}
function boat(){return '<g transform="translate(810 245)"><path d="M-155 0Q0 58 155 0L124 30H-124Z" fill="#A64C3D" stroke="#E8C68C" stroke-width="3"/><path d="M-125 4Q-60 22 0 18T125 4" fill="none" stroke="#F3D9A5" stroke-width="2" opacity=".55"/><path d="M-90 -3Q0 -78 90 -3" fill="none" stroke="#E8C68C" stroke-width="5"/><path d="M0 -70V-5" stroke="#E8C68C" stroke-width="3"/><path d="M-180 42Q-90 17 0 42T180 42M-210 58Q-105 34 0 58T210 58" fill="none" stroke="#83C5B8" stroke-width="3" opacity=".7"/></g>';}
function art(id,a,b){
 const skyline=city();
 if(id==="christmas")return '<g opacity=".28"><path d="M0 100Q260 190 520 100T1200 120" fill="none" stroke="#D7E6E0" stroke-width="1.5"/><path d="M0 135Q260 225 520 135T1200 155" fill="none" stroke="#D7E6E0" stroke-width="1"/></g>'+tree()+'<g>'+Array.from({length:22},(_,i)=>'<circle class="twinkle" style="--delay:'+((i%5)*.5)+'s" cx="'+((i*137+55)%1180)+'" cy="'+((i*71+20)%230)+'" r="'+(i%3+1)+'" fill="#F5E9D2" opacity=".65"/>').join("")+'</g>'+skyline;
 if(id==="spring")return '<g>'+lantern(160,104,1.1)+lantern(370,78,.8)+lantern(610,110,1.2)+lantern(1080,84,.9)+'</g>'+fireworks(a,[[820,105,32],[1010,65,24],[690,45,19]])+'<path d="M0 250Q250 205 500 250T1000 245T1200 250" fill="none" stroke="#E4B66E" stroke-width="2" opacity=".45"/>'+skyline;
 if(id==="lantern")return '<g>'+lantern(160,100,1.25)+lantern(350,74,.9)+lantern(570,115,1.15)+lantern(800,72,.85)+lantern(1080,102,1.2)+'</g>'+fireworks(a,[[700,52,23],[930,88,32],[1080,35,17]])+'<path d="M0 270Q300 230 600 270T1200 260" fill="none" stroke="#F1C779" stroke-width="2" opacity=".35"/>'+skyline;
 if(id==="newyear")return fireworks(a,[[720,88,48],[930,58,34],[1080,125,43],[620,38,22],[1140,200,18]])+fireworks("#F4D48B",[[850,180,18],[1020,155,22]])+'<g fill="#F6C96D" opacity=".8">'+Array.from({length:20},(_,i)=>'<circle cx="'+((i*59+400)%800+350)+'" cy="'+((i*37+90)%180)+'" r="1.6"/>').join("")+'</g>'+skyline;
 if(id==="dragonboat")return '<path d="M0 185Q120 155 240 185T480 185T720 185T960 185T1200 185" fill="none" stroke="#A2D5C9" stroke-opacity=".24" stroke-width="2"/>'+boat()+'<g fill="none" stroke="#79BEB0" stroke-width="3" opacity=".6"><path d="M0 300Q180 265 360 300T720 300T1200 300"/><path d="M0 320Q180 285 360 320T720 320T1200 320"/></g>';
 if(id==="midautumn")return moon(b)+'<g fill="#F2D89A" opacity=".7"><circle cx="825" cy="65" r="2"/><circle cx="1060" cy="68" r="1.5"/><circle cx="1100" cy="170" r="2"/><circle cx="760" cy="155" r="1.4"/></g><path d="M0 270Q170 245 340 270T680 265T1020 270T1200 260" fill="none" stroke="#D6B67D" stroke-width="2" opacity=".5"/><path d="M0 290Q200 265 400 290T800 285T1200 290" fill="none" stroke="#D6B67D" stroke-width="1.5" opacity=".32"/>';
 if(id==="mayday")return '<g transform="translate(880 165)"><circle cy="-60" r="42" fill="#F2C27A" opacity=".13"/><g class="spin" style="transform-origin:0px -60px"><circle cx="0" cy="-60" r="34" fill="none" stroke="#F2C27A" stroke-width="3" opacity=".45" stroke-dasharray="8 7"/></g><path d="M0 78V-70M0 -25L-64 -64M0 5L65 -44" stroke="#E7C18A" stroke-width="9" stroke-linecap="round"/><path d="M-64 -64L-73 -106L-39 -77M65 -44L90 -88L97 -43" fill="none" stroke="#D8B06F" stroke-width="7"/><path d="M-30 78H30" stroke="#D8B06F" stroke-width="5"/></g>'+skyline;
 if(id==="national")return '<g opacity=".8"><path d="M0 250H1200" stroke="#D8A85D" stroke-width="2"/><path d="M600 250V85M600 85L820 125L600 165Z" fill="#B74735" stroke="#F1C477" stroke-width="2"/><path d="M600 85L820 125" stroke="#F1C477" stroke-width="2"/></g>'+skyline;
 return '<g transform="translate(930 160)"><g class="drift"><path d="M0 -64C-38 -24 -36 22 0 54C36 22 38 -24 0 -64Z" fill="'+a+'" opacity=".9"/><path d="M0 -44C-22 -17 -20 14 0 34C20 14 22 -17 0 -44Z" fill="#F4C17A"/></g></g>'+skyline;
}

/* ------------------------- cinematic seasonal banner ---------------------- */
function beams(a,b){
 const specs=[[118,26,150,-36,.16],[300,34,210,-72,.11],[520,22,140,-18,.09],[1010,30,180,54,.13],[1130,24,150,40,.1]];
 return specs.map(([x,tw,bw,lean,op],i)=>'<polygon class="beam" style="--dur:'+(11+i*2.4)+'s;--delay:-'+(i*2.1)+'s" points="'+(x-tw/2)+',0 '+(x+tw/2)+',0 '+(x+lean+bw/2)+',360 '+(x+lean-bw/2)+',360" fill="url(#beamGrad)" opacity="'+op+'"/>').join("");
}
function bokeh(a,b){
 const specs=[[640,96,7,.5],[720,172,4,.36],[840,60,10,.32],[980,214,6,.4],[1090,92,5,.34],[520,214,5,.3],[1146,176,8,.24],[420,64,4,.26],[700,300,9,.22],[300,286,6,.24],[890,300,12,.18],[160,310,10,.2]];
 return specs.map(([x,y,r,op],i)=>'<circle class="bokeh" style="--dur:'+(9+i%4*2.2)+'s;--delay:-'+(i*1.35)+'s" cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+(i%3===0?a:i%3===1?"#FFF3D6":b)+'" opacity="'+op+'"/>').join("");
}
function countdownBlock(theme,days){
 if(days===null)return "";
 const [,,accent]=theme.palette;
 const label=theme.id==="spring"?"距春节还有 · DAYS TO LUNAR NEW YEAR":theme.id==="newyear"?"距新年还有 · DAYS TO THE NEW YEAR":theme.title+" · "+theme.en;
 return '<g transform="translate(58 236)"><rect width="318" height="72" rx="20" fill="url(#glass)" stroke="'+accent+'" stroke-opacity=".5"/>'+
 '<circle cx="30" cy="36" r="10" fill="'+accent+'" fill-opacity=".16" stroke="'+accent+'" stroke-opacity=".7"/><path d="M26 36 L30 29 L34 36 L30 43 Z" fill="'+accent+'"/>'+
 '<text x="52" y="26" fill="#EADFCB" font-family="'+MONO+'" font-size="9" letter-spacing="1.6" opacity=".86">'+esc(label)+'</text>'+
 '<text x="52" y="57" fill="#FFF3DC" font-family="'+SERIF+'" font-size="30" font-weight="700">'+days+'<tspan font-family="'+SANS+'" font-size="11" dx="8" letter-spacing="1.6" fill="'+accent+'">天 · DAYS</tspan></text></g>';
}
export function renderScene(theme,now=new Date()){
 const [top,bottom,accent,a2]=theme.palette,p=parts(now);
 const days=theme.countdown?Math.max(0,diff(p,theme.countdown)):null;
 const zh=theme.title||"";
 const titleSize=zh.length<=4?54:zh.length<=8?46:40;
 const sceneArt=art(theme.id,accent,a2);
 return '<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="360" viewBox="0 0 1200 360" role="img" aria-labelledby="title desc">'+
 '<title id="title">'+esc(zh)+' · '+esc(theme.en||"HongMaple")+'</title><desc id="desc">'+esc(theme.en||"")+' — '+esc(theme.subtitle||"")+' HongMaple seasonal profile scene.</desc>'+
 '<defs>'+
 '<linearGradient id="sky" x2="0" y2="1"><stop stop-color="'+top+'"/><stop offset=".62" stop-color="'+bottom+'"/><stop offset="1" stop-color="#070C13"/></linearGradient>'+
 '<radialGradient id="halo"><stop stop-color="'+accent+'" stop-opacity=".34"/><stop offset="1" stop-color="'+accent+'" stop-opacity="0"/></radialGradient>'+
 '<radialGradient id="fwGlow"><stop stop-color="#FFF3D2" stop-opacity=".6"/><stop offset=".45" stop-color="'+accent+'" stop-opacity=".26"/><stop offset="1" stop-color="'+accent+'" stop-opacity="0"/></radialGradient>'+
 '<linearGradient id="beamGrad" x2="0" y2="1"><stop stop-color="#FFF4DC" stop-opacity=".85"/><stop offset=".55" stop-color="'+accent+'" stop-opacity=".3"/><stop offset="1" stop-color="'+accent+'" stop-opacity="0"/></linearGradient>'+
 '<linearGradient id="glass" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#FFFFFF" stop-opacity=".16"/><stop offset="1" stop-color="#FFFFFF" stop-opacity=".04"/></linearGradient>'+
 '<linearGradient id="floor" x2="0" y2="1"><stop stop-color="#101820" stop-opacity="0"/><stop offset="1" stop-color="#070B11" stop-opacity=".88"/></linearGradient>'+
 '<linearGradient id="reflFade" x1="0" y1="0" x2="0" y2="1"><stop offset=".66" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff" stop-opacity="1"/></linearGradient>'+
 '<linearGradient id="sheenGrad" x1="0" y1="0" x2="1" y2="0"><stop stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".2"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>'+
 '<mask id="reflMask"><rect width="1200" height="360" fill="url(#reflFade)"/></mask>'+
 '<clipPath id="frameClip"><rect width="1200" height="360" rx="0"/></clipPath>'+
 '</defs>'+
 '<style>'+
 '.burst{transform-box:fill-box;transform-origin:center;animation:burst 3.2s cubic-bezier(.2,.7,.2,1) infinite;animation-delay:var(--delay,0s)}@keyframes burst{0%{opacity:0;transform:scale(.25)}12%{opacity:1;transform:scale(.9)}34%{opacity:1;transform:scale(1.08)}62%{opacity:.62;transform:scale(1.16)}100%{opacity:0;transform:scale(1.24)}}'+
 '.fw-ring{box-sizing:border-box;transform-box:fill-box;transform-origin:center;animation:fwRing 3.2s ease-out infinite;animation-delay:var(--delay,0s)}@keyframes fwRing{0%{transform:scale(.3);opacity:.9}45%{opacity:.35}100%{transform:scale(2.8);opacity:0}}'+
 '.drift{animation:drift 16s ease-in-out infinite alternate;transform-box:fill-box}@keyframes drift{from{transform:translateX(-6px) rotate(-2deg)}to{transform:translateX(8px) rotate(2deg)}}'+
 '.beam{transform-box:view-box;animation:beamSway var(--dur,13s) ease-in-out infinite alternate;animation-delay:var(--delay,0s)}@keyframes beamSway{0%{transform:translateX(-18px) skewX(-2deg);opacity:.55}100%{transform:translateX(22px) skewX(3deg);opacity:1}}'+
 '.bokeh{animation:bokehFloat var(--dur,10s) ease-in-out infinite alternate;animation-delay:var(--delay,0s)}@keyframes bokehFloat{0%{transform:translateY(14px);opacity:.2}100%{transform:translateY(-22px);opacity:.75}}'+
 '.twinkle{animation:twinkle 2.4s ease-in-out infinite;animation-delay:var(--delay,0s)}@keyframes twinkle{0%,100%{opacity:.35}50%{opacity:1}}'+
 '.spin{animation:spin 14s linear infinite}@keyframes spin{to{transform:rotate(360deg)}}'+
 '.sheen{animation:sheen 7s ease-in-out infinite}@keyframes sheen{0%{transform:translateX(-260px)}55%,100%{transform:translateX(1280px)}}'+
 '.scene-link:hover .frame{stroke:#FFF0C8;stroke-width:2}'+
 '@media(prefers-reduced-motion:reduce){.burst,.fw-ring,.drift,.beam,.bokeh,.twinkle,.spin,.sheen{animation:none}}'+
 '</style>'+
 '<rect width="1200" height="360" fill="url(#sky)"/>'+
 '<circle cx="860" cy="150" r="290" fill="url(#halo)" class="halo"/>'+
 '<g>'+stars()+'</g>'+
 '<g clip-path="url(#frameClip)">'+beams(accent,a2)+'</g>'+
 '<g>'+bokeh(accent,bottom)+'</g>'+
 // reflection of the foreground scene on a polished floor
 '<g mask="url(#reflMask)" opacity=".22"><g transform="translate(0 538) scale(1 -1)">'+sceneArt+'</g></g>'+
 '<g class="drift">'+sceneArt+'</g>'+
 '<path d="M0 268 Q160 185 330 248 T690 235 T1200 245 V360 H0Z" fill="#101C29" opacity=".48"/>'+
 '<path d="M0 295 Q210 230 430 290 T860 275 T1200 280 V360 H0Z" fill="#0B151F" opacity=".62"/>'+
 '<rect y="266" width="1200" height="94" fill="url(#floor)"/>'+
 '<rect y="264" width="1200" height="2" fill="'+accent+'" opacity=".26"/>'+
 // headline block
 '<g transform="translate(58 56)">'+
 '<text fill="'+accent+'" font-family="'+MONO+'" font-size="10.5" letter-spacing="3.4">HONGMAPLE <tspan fill="#F4EDE2" opacity=".72">/ 四季数字世界 · SEASONAL EDITION</tspan></text>'+
 '<text y="'+(38+titleSize)+'" fill="#FFF7E9" font-family="'+SERIF+'" font-size="'+titleSize+'" font-weight="600" letter-spacing="2">'+esc(zh)+'</text>'+
 '<text y="'+(38+titleSize+30)+'" fill="'+accent+'" font-family="'+MONO+'" font-size="11.5" letter-spacing="3">'+esc(theme.en||"")+'</text>'+
 '<text y="'+(38+titleSize+54)+'" fill="#E9DCC8" font-family="'+SANS+'" font-size="13" opacity=".9">'+esc(theme.subtitle||"")+'</text>'+
 '</g>'+
 countdownBlock(theme,days)+
 // interactive CTA pill
 '<g transform="translate(936 300)"><rect width="212" height="34" rx="17" fill="url(#glass)" stroke="'+accent+'" stroke-opacity=".55"/><text x="22" y="21.5" fill="#FFF3DC" font-family="'+SANS+'" font-size="11.5" letter-spacing="1.2">进入可交互 3D 世界 <tspan font-family="'+MONO+'" font-size="10">ENTER ↗</tspan></text></g>'+
 // frame + glass sheen
 '<rect x="1.5" y="1.5" width="1197" height="357" rx="20" fill="none" stroke="#FFFFFF" stroke-opacity=".16" class="frame" style="transition:stroke .3s"/>'+
 '<g clip-path="url(#frameClip)"><rect class="sheen" x="0" y="0" width="180" height="360" fill="url(#sheenGrad)" transform="skewX(-18)"/></g>'+
 '<a class="scene-link" href="'+EXPERIENCE_URL+'" target="_blank"><rect class="frame" x="2" y="2" width="1196" height="356" rx="20" fill="#FFFFFF" fill-opacity=".001" stroke="none"/></a>'+
 '</svg>';
}

/* ------------------------------ portal cards ----------------------------- */
function portalMotif(id,a,b){
 // Same two-layer rule as the banner: translate on the outer <g>, animation on the inner <g class="burst">.
 const fireworksMini=(coords,color)=>coords.map(([x,y,r],n)=>'<g transform="translate('+x+' '+y+')"><g class="burst" style="--delay:'+(n*.5).toFixed(2)+'s">'+burstCore(color,r,12,"#FFF0C8")+'</g></g>').join("");
 switch(id){
  case "maple":return '<g class="float">'+[[262,74,30,.95,"#E17B4A"],[318,112,24,.82,"#F2B98C"],[232,126,20,.7,"#C65F46"],[300,54,16,.6,"#F4C17A"]].map(([x,y,s,op,col],i)=>'<g transform="translate('+x+' '+y+') rotate('+(i*28-18)+') scale('+s+')"><path d="M0 -1.3C-.62 -.5 -.58 .42 0 .95C.58 .42 .62 -.5 0 -1.3Z" fill="'+col+'" opacity="'+op+'"/><path d="M0 -.8V.7" stroke="#FFF1DE" stroke-width=".07" opacity=".55"/></g>').join("")+'</g>';
  case "newyear":return fireworksMini([[272,74,30],[326,110,22],[238,118,18]],a)+'<g fill="#141C28"><path d="M196 178V142H222V156H246V128H274V150H300V136H332V160H352V178Z"/></g>';
  case "christmas":return '<g transform="translate(282 44)"><path d="M0 118V24" stroke="#8D6547" stroke-width="7"/><path d="M0 12 L-30 44H-16L-42 76H-24L-50 110H50L24 76H42L16 44H30Z" fill="#2E6B58" stroke="#9CC4A9" stroke-opacity=".35"/><circle cx="0" cy="10" r="5" fill="#F6D58B"/>'+Array.from({length:7},(_,i)=>'<circle class="twinkle" style="--delay:'+(i*.4)+'s" cx="'+((i%3-1)*22)+'" cy="'+(40+Math.floor(i/3)*24)+'" r="3" fill="'+(i%2?'#F2C66D':'#D95E4E')+'"/>').join("")+'</g>'+Array.from({length:10},(_,i)=>'<circle class="bokeh" style="--dur:'+(5+i%3*2)+'s;--delay:-'+(i*.6)+'s" cx="'+(206+((i*53)%150))+'" cy="'+(30+((i*41)%130))+'" r="2.4" fill="#F5E9D2" opacity=".7"/>').join("");
  case "spring":return '<g class="float">'+lantern(268,60,.62)+lantern(318,86,.72)+lantern(240,112,.5)+'</g>'+fireworksMini([[330,48,16]],a);
  case "lantern":return '<g class="float">'+lantern(250,70,.7)+lantern(310,54,.55)+lantern(288,114,.62)+'</g><path d="M196 168Q270 148 356 168" fill="none" stroke="'+a+'" stroke-opacity=".45" stroke-width="2"/>';
  case "mayday":return '<g transform="translate(286 104)"><g class="spin" style="transform-origin:0px 0px"><circle r="34" fill="none" stroke="'+a+'" stroke-width="4" stroke-dasharray="10 8"/></g><g class="spin-rev" style="transform-origin:0px 0px"><circle r="17" fill="none" stroke="'+a+'" stroke-width="4" stroke-dasharray="7 6"/></g><circle r="5" fill="'+a+'"/></g>';
  case "dragonboat":return '<g transform="translate(272 118)"><path d="M-62 0Q0 24 62 0L50 14H-50Z" fill="#A64C3D" stroke="#E8C68C" stroke-width="2"/><path d="M-34 -2Q0 -34 34 -2" fill="none" stroke="#E8C68C" stroke-width="2.4"/><g fill="none" stroke="#79BEB0" stroke-width="2.4" opacity=".7"><path d="M-78 26Q-30 12 0 26T78 26"/><path d="M-92 38Q-40 24 0 38T92 38"/></g></g>';
  case "midautumn":return '<g><circle cx="292" cy="88" r="46" fill="'+a+'" opacity=".12"/><circle cx="292" cy="88" r="32" fill="'+a+'"/><circle cx="282" cy="79" r="32" fill="#1B2A46"/><g class="drift"><path d="M206 112Q240 100 276 112T348 110" fill="none" stroke="#D6B67D" stroke-width="2.4" opacity=".55"/></g></g>';
  case "national":return '<g><path d="M244 148V56" stroke="#E8C68C" stroke-width="3"/><g class="wave"><path d="M244 58L334 72L322 92L334 112L244 100Z" fill="#B74735" stroke="'+a+'" stroke-width="2"/></g><path d="M210 160Q286 146 364 160" fill="none" stroke="'+a+'" stroke-opacity=".4" stroke-width="2"/></g>';
  default:return "";
 }
}
export function renderPortal(id,now=new Date()){
 const themeId=THEMES[id]?id:"maple",theme=THEMES[themeId];
 const [top,bottom,accent,a2]=theme.palette;
 const index=String(PORTAL_ORDER.indexOf(themeId)+1).padStart(2,"0");
 const zh=theme.title,size=zh.length<=4?28:zh.length<=7?24:20;
 return '<svg xmlns="http://www.w3.org/2000/svg" width="380" height="220" viewBox="0 0 380 220" role="img" aria-labelledby="title desc">'+
 '<title id="title">'+esc(zh)+' · '+esc(theme.en)+'</title><desc id="desc">'+esc(theme.en)+' interactive seasonal world — click to enter the HongMaple 3D experience.</desc>'+
 '<defs><linearGradient id="bg" x2="1" y2="1"><stop stop-color="'+top+'"/><stop offset=".7" stop-color="'+bottom+'"/><stop offset="1" stop-color="#0B1118"/></linearGradient>'+
 '<radialGradient id="glow"><stop stop-color="'+accent+'" stop-opacity=".38"/><stop offset="1" stop-color="'+accent+'" stop-opacity="0"/></radialGradient>'+
 '<radialGradient id="fwGlow"><stop stop-color="#FFF3D2" stop-opacity=".62"/><stop offset=".45" stop-color="'+accent+'" stop-opacity=".28"/><stop offset="1" stop-color="'+accent+'" stop-opacity="0"/></radialGradient>'+
 '<linearGradient id="glass" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#FFFFFF" stop-opacity=".16"/><stop offset="1" stop-color="#FFFFFF" stop-opacity=".03"/></linearGradient></defs>'+
 '<style>'+
 '.burst{transform-box:fill-box;transform-origin:center;animation:burst 2.9s cubic-bezier(.2,.7,.2,1) infinite;animation-delay:var(--delay,0s)}@keyframes burst{0%{opacity:0;transform:scale(.3)}15%{opacity:1;transform:scale(.94)}42%{opacity:1;transform:scale(1.1)}76%{opacity:.35;transform:scale(1.18)}100%{opacity:0;transform:scale(1.24)}}'+
 '.fw-ring{transform-box:fill-box;transform-origin:center;animation:fwRing 2.9s ease-out infinite;animation-delay:var(--delay,0s)}@keyframes fwRing{0%{transform:scale(.35);opacity:.9}45%{opacity:.3}100%{transform:scale(2.6);opacity:0}}'+
 '.float{animation:float 6s ease-in-out infinite alternate}@keyframes float{from{transform:translateY(-5px)}to{transform:translateY(7px)}}'+
 '.bokeh{animation:bokeh 5s ease-in-out infinite alternate;animation-delay:var(--delay,0s)}@keyframes bokeh{0%{transform:translateY(8px);opacity:.25}100%{transform:translateY(-10px);opacity:.9}}'+
 '.twinkle{animation:tw 2s ease-in-out infinite;animation-delay:var(--delay,0s)}@keyframes tw{0%,100%{opacity:.35}50%{opacity:1}}'+
 '.spin{animation:spin 10s linear infinite}@keyframes spin{to{transform:rotate(360deg)}}'+
 '.spin-rev{animation:spinRev 6s linear infinite}@keyframes spinRev{to{transform:rotate(-360deg)}}'+
 '.drift{animation:drift 7s ease-in-out infinite alternate}@keyframes drift{from{transform:translateX(-10px)}to{transform:translateX(12px)}}'+
 '.wave{animation:wave 2.4s ease-in-out infinite alternate;transform-box:fill-box;transform-origin:left center}@keyframes wave{from{transform:skewY(-3deg)}to{transform:skewY(4deg)}}'+
 '@media(prefers-reduced-motion:reduce){.burst,.fw-ring,.float,.bokeh,.twinkle,.spin,.spin-rev,.drift,.wave{animation:none}}'+
 '</style>'+
 '<rect width="380" height="220" rx="22" fill="url(#bg)"/>'+
 '<circle cx="292" cy="96" r="128" fill="url(#glow)"/>'+
 '<g opacity=".6">'+Array.from({length:14},(_,i)=>'<circle cx="'+((i*67+31)%360+8)+'" cy="'+((i*43+17)%180+10)+'" r="'+((i%3)*.3+.5).toFixed(1)+'" fill="#F8E7C7" opacity="'+(.25+(i%4)*.14)+'"/>').join("")+'</g>'+
 portalMotif(themeId,accent,a2)+
 '<rect x="1" y="1" width="378" height="218" rx="21" fill="none" stroke="#FFFFFF" stroke-opacity=".16"/>'+
 '<text x="26" y="42" fill="'+accent+'" font-family="'+MONO+'" font-size="10" letter-spacing="2.4">'+index+' / HONGMAPLE WORLD</text>'+
 '<text x="26" y="'+(88+(size<24?4:0))+'" fill="#FFF7E9" font-family="'+SERIF+'" font-size="'+size+'" font-weight="600" letter-spacing="1">'+esc(zh)+'</text>'+
 '<text x="26" y="'+(size<24?126:122)+'" fill="'+accent+'" font-family="'+MONO+'" font-size="9.5" letter-spacing="2">'+esc(theme.en)+'</text>'+
 '<g transform="translate(26 168)"><rect width="148" height="30" rx="15" fill="url(#glass)" stroke="'+accent+'" stroke-opacity=".55"/><text x="16" y="19.5" fill="#FFF3DC" font-family="'+SANS+'" font-size="10.5" letter-spacing="1">点击进入 <tspan font-family="'+MONO+'" font-size="9">ENTER ↗</tspan></text></g>'+
 '<a href="'+EXPERIENCE_URL+'?theme='+themeId+'&amp;lang=zh" target="_blank"><rect x="0" y="0" width="380" height="220" rx="22" fill="#fff" fill-opacity=".001"/></a>'+
 '</svg>';
}

/* ------------------------------- profile footer -------------------------- */
export function renderFooter(now=new Date()){
 const nodes=[["枫季",0],["跨年",51],["圣诞",103],["春节",154],["元宵",206],["五一",257],["端午",309]];
 const orbit=nodes.map(([label,deg],i)=>{
  const rad=deg*Math.PI/180,rx=452,ry=66,cx=600,cy=166;
  const x=cx+Math.cos(rad)*rx,y=cy+Math.sin(rad)*ry;
  const col=["#E17B4A","#F5B85C","#9CC4A9","#E65C45","#F2C66B","#D7C58C","#69B8A7"][i];
  return '<g transform="translate('+x.toFixed(1)+' '+y.toFixed(1)+')"><g class="twinkle" style="animation-delay:'+(i*.45)+'s"><circle r="16" fill="'+col+'" fill-opacity=".14" stroke="'+col+'" stroke-opacity=".5"/><circle r="4.5" fill="'+col+'"/></g><text y="-24" text-anchor="middle" fill="#EADFCB" font-family="'+SANS+'" font-size="10.5" opacity=".88">'+label+'</text></g>';
 }).join("");
 return '<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="300" viewBox="0 0 1200 300" role="img" aria-labelledby="title desc">'+
 '<title id="title">鸿枫 HongMaple · 开源轨道</title><desc id="desc">Orbiting nodes of the HongMaple open-source worlds above a glass plaque that links to the interactive 3D experience.</desc>'+
 '<defs><linearGradient id="bg" x2="0" y2="1"><stop stop-color="#121922"/><stop offset="1" stop-color="#0A0F16"/></linearGradient>'+
 '<radialGradient id="glow"><stop stop-color="#E17B4A" stop-opacity=".3"/><stop offset="1" stop-color="#E17B4A" stop-opacity="0"/></radialGradient>'+
 '<linearGradient id="glass" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#FFFFFF" stop-opacity=".14"/><stop offset="1" stop-color="#FFFFFF" stop-opacity=".03"/></linearGradient></defs>'+
 '<style>'+
 '.twinkle{animation:tw 2.8s ease-in-out infinite}@keyframes tw{0%,100%{opacity:.45}50%{opacity:1}}'+
 '.orbit{animation:dash 14s linear infinite}@keyframes dash{to{stroke-dashoffset:-160}}'+
 '.leaf{transform-box:fill-box;transform-origin:center;animation:leaf 7s ease-in-out infinite alternate}@keyframes leaf{from{transform:translate(-12px,-8px) rotate(-10deg)}to{transform:translate(14px,10px) rotate(14deg)}}'+
 '.pulse{animation:pulse 3.4s ease-in-out infinite}@keyframes pulse{0%,100%{opacity:.35}50%{opacity:.85}}'+
 '@media(prefers-reduced-motion:reduce){.twinkle,.orbit,.leaf,.pulse{animation:none}}'+
 '</style>'+
 '<rect width="1200" height="300" fill="url(#bg)"/>'+
 '<circle cx="600" cy="148" r="300" fill="url(#glow)"/>'+
 // orbital rings (tilted ellipses — the "open-source orbit")
 '<g transform="rotate(-4 600 166)"><ellipse class="orbit" cx="600" cy="166" rx="452" ry="66" fill="none" stroke="#E9DCC8" stroke-opacity=".2" stroke-dasharray="3 7"/><ellipse cx="600" cy="166" rx="322" ry="46" fill="none" stroke="#E9DCC8" stroke-opacity=".1"/></g>'+
 '<g>'+orbit+'</g>'+
 // maple leaf drifting
 '<g transform="translate(1066 56)"><g class="leaf"><path d="M0 -16C-10 -6 -9 6 0 14C9 6 10 -6 0 -16Z" fill="#E17B4A" opacity=".85"/><path d="M0 -8V10" stroke="#F8C9A4" stroke-width="1.2" opacity=".7"/></g></g>'+
 // center glass plaque
 '<g transform="translate(600 166)"><circle r="48" fill="#0B1118" fill-opacity=".66" stroke="#E17B4A" stroke-opacity=".55"/><circle r="40" fill="none" stroke="#E9DCC8" stroke-opacity=".14" class="pulse"/><text y="-2" text-anchor="middle" fill="#FFF3DC" font-family="'+SERIF+'" font-size="22" font-weight="600" letter-spacing="2">鸿枫</text><text y="17" text-anchor="middle" fill="#E17B4A" font-family="'+MONO+'" font-size="8.5" letter-spacing="2.4">HONGMAPLE</text></g>'+
 // bilingual tagline + CTA
 '<text x="600" y="33" text-anchor="middle" fill="#F4EDE2" font-family="'+SERIF+'" font-size="19" letter-spacing="1.5">把认真做过的事，留在光里。</text>'+
 '<text x="600" y="51" text-anchor="middle" fill="#C9C1B4" font-family="'+MONO+'" font-size="9" letter-spacing="2.4" opacity=".8">BUILT WITH CARE · LEFT IN THE LIGHT</text>'+
 '<g transform="translate(600 270)"><a href="'+EXPERIENCE_URL+'?lang=zh" target="_blank"><rect x="-166" y="-17" width="332" height="34" rx="17" fill="url(#glass)" stroke="#E17B4A" stroke-opacity=".55"/><text y="4" text-anchor="middle" fill="#FFF3DC" font-family="'+SANS+'" font-size="11.5" letter-spacing="1.4">进入可交互 3D 世界 · 拖拽旋转 · 点击有彩蛋 <tspan font-family="'+MONO+'" font-size="10">EN ↗</tspan></text></a></g>'+
 '<text x="58" y="292" fill="#7E7A73" font-family="'+MONO+'" font-size="8.5" letter-spacing="1.6">OPEN SOURCE · INDEPENDENT ENGINEERING</text>'+
 '<text x="1142" y="292" text-anchor="end" fill="#7E7A73" font-family="'+MONO+'" font-size="8.5" letter-spacing="1.6">HONGMAPLE.TOP</text>'+
 '</svg>';
}

async function main(){
 const now=new Date(),theme=selectFestival(now);
 await writeFile(OUTPUT,renderScene(theme,now),"utf8");
 await mkdir(PORTALS_DIR,{recursive:true});
 for(const id of PORTAL_ORDER)await writeFile(resolve(PORTALS_DIR,id+".svg"),renderPortal(id,now),"utf8");
 await writeFile(FOOTER_OUTPUT,renderFooter(now),"utf8");
 console.log("Rendered "+theme.id+" seasonal profile scene, "+PORTAL_ORDER.length+" portal cards and the footer for "+TZ+".");
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href)main().catch(e=>{console.error(e);process.exitCode=1;});
