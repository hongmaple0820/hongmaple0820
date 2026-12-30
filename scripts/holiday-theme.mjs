import { writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const OUTPUT = resolve(ROOT, "assets/holiday-scene.svg");
const TZ = "Asia/Shanghai";
const THEMES = {
  newyear:{title:"HAPPY NEW YEAR",subtitle:"A new chapter begins",palette:["#101A2C","#263D59","#F5B85C","#F27A52"]},
  spring:{title:"新春 · 万象更新",subtitle:"A bright beginning, a year of possibility",palette:["#321B28","#702D32","#F2B85C","#E65C45"]},
  lantern:{title:"元宵 · 灯火映团圆",subtitle:"Under the lantern-lit sky",palette:["#251C38","#56345D","#F5C86A","#E98555"]},
  dragonboat:{title:"端午 · 竞渡逐浪",subtitle:"Tradition in motion",palette:["#102E35","#1E5960","#D7C58C","#69B8A7"]},
  mayday:{title:"五一 · 致敬每一份创造",subtitle:"Built with care, made by hand",palette:["#243A38","#48645A","#F2C27A","#E17B4A"]},
  midautumn:{title:"中秋 · 月满人间",subtitle:"A quiet moment beneath the moon",palette:["#151E35","#334A69","#F2D89A","#C98E68"]},
  national:{title:"山河锦绣 · 盛世华章",subtitle:"A horizon shaped by hope",palette:["#251E2A","#58333B","#F1C477","#C84B43"]},
  christmas:{title:"MERRY CHRISTMAS",subtitle:"A little warmth for the winter",palette:["#142B2A","#244A43","#E8D4A7","#C85B48"]},
  maple:{title:"HONGMAPLE · OPEN SOURCE",subtitle:"Independent work. Thoughtful engineering.",palette:["#24282D","#3B4148","#E17B4A","#B74735"]}
};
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
 if(diff(p,t)<0)t.year++;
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
function stars(){return Array.from({length:42},(_,i)=>'<circle cx="'+((i*197+43)%1180+10)+'" cy="'+((i*83+19)%190+8)+'" r="'+((i%3)*.35+.55).toFixed(2)+'" fill="#F8E7C7" opacity="'+(.22+(i%5)*.12).toFixed(2)+'"/>').join("");}
function bursts(color){return [760,930,1080,650].map((x,n)=>'<g class="burst" style="--delay:'+(n*.65)+'s" transform="translate('+x+' '+[86,54,118,34][n]+')">'+Array.from({length:12},(_,i)=>'<path d="M0 -12 L0 -'+[26,18,32,14][n]+'" transform="rotate('+(i*30)+')" stroke="'+color+'" stroke-width="2" stroke-linecap="round"/>').join("")+'<circle r="2.5" fill="#FFF0C8"/></g>').join("");}
function art(id,a,b){
 const city='<g fill="#182C38" opacity=".86"><path d="M0 270V205H65V170H112V225H165V185H220V270Z"/><path d="M710 270V200H770V150H810V210H865V175H920V270Z"/><path d="M1000 270V190H1060V155H1110V215H1200V270Z"/></g>';
 const lantern=(x,y,scale=1)=>'<g transform="translate('+x+' '+y+') scale('+scale+')"><path d="M0 -34V-18" stroke="#D7B77A" stroke-width="2"/><path d="M-17 -18Q-25 0 -17 20Q0 32 17 20Q25 0 17 -18Z" fill="#B83F38" stroke="#F2C779" stroke-width="2"/><path d="M-9 -13Q0 -19 9 -13V17Q0 24 -9 17Z" fill="#D85B48" opacity=".55"/><path d="M-9 24V34M0 25V39M9 24V34" stroke="#E8B85F" stroke-width="2"/><path d="M-11 0H11" stroke="#F8DDA9" opacity=".5"/></g>';
 const tree='<g transform="translate(910 0)"><ellipse cx="0" cy="272" rx="105" ry="15" fill="#081D1B" opacity=".6"/><path d="M0 258V105" stroke="#8D6547" stroke-width="16"/>'+[0,1,2,3,4].map(i=>'<path d="M0 '+(75+i*39)+'L-'+(62-i*6)+' '+(143+i*30)+'Q0 '+(160+i*30)+' '+(62-i*6)+' '+(143+i*30)+'Z" fill="'+(i%2?'#174A3E':'#23624E')+'" stroke="#78A88A" stroke-opacity=".28" stroke-width="2"/>').join("")+'<path d="M0 48L-11 70H11Z" fill="#F6D58B" stroke="#FFF0C8"/>'+Array.from({length:13},(_,i)=>'<circle cx="'+(Math.sin(i*2.2)*42)+'" cy="'+(105+i*12)+'" r="5" fill="'+(i%3===0?'#D95E4E':i%3===1?'#F2C66D':'#D9E4C8')+'" stroke="#FCE9C4" stroke-width=".8"/>').join("")+'<path d="M-86 270Q0 240 86 270" fill="none" stroke="#D9C49A" stroke-width="2" opacity=".45"/></g>';
 const moon='<g><circle cx="940" cy="112" r="70" fill="#F6E2AE" opacity=".08"/><circle cx="940" cy="112" r="51" fill="#F6E2AE"/><circle cx="925" cy="97" r="51" fill="'+b+'"/><circle cx="940" cy="112" r="62" fill="none" stroke="#F6E2AE" stroke-opacity=".28" stroke-width="1.5"/></g>';
 const boat='<g transform="translate(810 245)"><path d="M-155 0Q0 58 155 0L124 30H-124Z" fill="#A64C3D" stroke="#E8C68C" stroke-width="3"/><path d="M-125 4Q-60 22 0 18T125 4" fill="none" stroke="#F3D9A5" stroke-width="2" opacity=".55"/><path d="M-90 -3Q0 -78 90 -3" fill="none" stroke="#E8C68C" stroke-width="5"/><path d="M0 -70V-5" stroke="#E8C68C" stroke-width="3"/><path d="M-180 42Q-90 17 0 42T180 42M-210 58Q-105 34 0 58T210 58" fill="none" stroke="#83C5B8" stroke-width="3" opacity=".7"/></g>';
 const fireworks=(color,coords)=>coords.map(([x,y,r],n)=>'<g class="burst" style="--delay:'+(n*.47)+'s" transform="translate('+x+' '+y+')" stroke="'+color+'" stroke-width="2.2" stroke-linecap="round">'+Array.from({length:16},(_,i)=>'<path d="M0 -'+(r*.55)+'V-'+r+'" transform="rotate('+(i*22.5)+')"/>').join("")+'<circle r="3" fill="#FFF0C8" stroke="none"/><circle r="'+(r*.32)+'" fill="none" stroke="'+color+'" stroke-opacity=".35"/></g>').join("");
 const hills='<path d="M0 274Q160 185 330 248T690 235T1200 245V360H0Z" fill="#101C29" opacity=".48"/><path d="M0 295Q210 230 430 290T860 275T1200 280V360H0Z" fill="#0B151F" opacity=".62"/>';
 if(id==="christmas")return '<g opacity=".28"><path d="M0 100Q260 190 520 100T1200 120" fill="none" stroke="#D7E6E0" stroke-width="1.5"/><path d="M0 135Q260 225 520 135T1200 155" fill="none" stroke="#D7E6E0" stroke-width="1"/></g>'+tree+'<g>'+Array.from({length:22},(_,i)=>'<circle cx="'+((i*137+55)%1180)+'" cy="'+((i*71+20)%230)+'" r="'+(i%3+1)+'" fill="#F5E9D2" opacity=".65"/>').join("")+'</g>'+city;
 if(id==="spring")return '<g>'+lantern(160,104,1.1)+lantern(370,78,.8)+lantern(610,110,1.2)+lantern(1080,84,.9)+'</g>'+fireworks(a,[[820,105,32],[1010,65,24],[690,45,19]])+'<path d="M0 250Q250 205 500 250T1000 245T1200 250" fill="none" stroke="#E4B66E" stroke-width="2" opacity=".45"/>'+city;
 if(id==="lantern")return '<g>'+lantern(160,100,1.25)+lantern(350,74,.9)+lantern(570,115,1.15)+lantern(800,72,.85)+lantern(1080,102,1.2)+'</g>'+fireworks(a,[[700,52,23],[930,88,32],[1080,35,17]])+'<path d="M0 270Q300 230 600 270T1200 260" fill="none" stroke="#F1C779" stroke-width="2" opacity=".35"/>'+city;
 if(id==="newyear")return fireworks(a,[[720,88,48],[930,58,34],[1080,125,43],[620,38,22],[1140,200,18]])+fireworks("#F4D48B",[[850,180,18],[1020,155,22]])+'<g fill="#F6C96D" opacity=".8">'+Array.from({length:20},(_,i)=>'<circle cx="'+((i*59+400)%800+350)+'" cy="'+((i*37+90)%180)+'" r="1.6"/>').join("")+'</g>'+city;
 if(id==="dragonboat")return '<path d="M0 185Q120 155 240 185T480 185T720 185T960 185T1200 185" fill="none" stroke="#A2D5C9" stroke-opacity=".24" stroke-width="2"/>'+boat+'<g fill="none" stroke="#79BEB0" stroke-width="3" opacity=".6"><path d="M0 300Q180 265 360 300T720 300T1200 300"/><path d="M0 320Q180 285 360 320T720 320T1200 320"/></g>';
 if(id==="midautumn")return moon+'<g fill="#F2D89A" opacity=".7"><circle cx="825" cy="65" r="2"/><circle cx="1060" cy="68" r="1.5"/><circle cx="1100" cy="170" r="2"/><circle cx="760" cy="155" r="1.4"/></g><path d="M0 270Q170 245 340 270T680 265T1020 270T1200 260" fill="none" stroke="#D6B67D" stroke-width="2" opacity=".5"/><path d="M0 290Q200 265 400 290T800 285T1200 290" fill="none" stroke="#D6B67D" stroke-width="1.5" opacity=".32"/>';
 if(id==="mayday")return '<g transform="translate(880 165)"><circle cy="-60" r="42" fill="#F2C27A" opacity=".13"/><path d="M0 78V-70M0 -25L-64 -64M0 5L65 -44" stroke="#E7C18A" stroke-width="9" stroke-linecap="round"/><path d="M-64 -64L-73 -106L-39 -77M65 -44L90 -88L97 -43" fill="none" stroke="#D8B06F" stroke-width="7"/><path d="M-30 78H30" stroke="#D8B06F" stroke-width="5"/></g>'+city;
 if(id==="national")return '<g opacity=".8"><path d="M0 250H1200" stroke="#D8A85D" stroke-width="2"/><path d="M600 250V85M600 85L820 125L600 165Z" fill="#B74735" stroke="#F1C477" stroke-width="2"/><path d="M600 85L820 125" stroke="#F1C477" stroke-width="2"/></g>'+city;
 return '<g transform="translate(930 160)"><path d="M0 -64C-38 -24 -36 22 0 54C36 22 38 -24 0 -64Z" fill="'+a+'" opacity=".9"/><path d="M0 -44C-22 -17 -20 14 0 34C20 14 22 -17 0 -44Z" fill="#F4C17A"/></g>'+city;
}
export function renderScene(theme,now=new Date()){
 const [top,bottom,accent]=theme.palette,p=parts(now);
 const days=theme.countdown?Math.max(0,diff(p,theme.countdown)):null;
 const countdown=days===null?"":'<g transform="translate(58 230)"><rect width="230" height="76" rx="12" fill="#0B111A" fill-opacity=".42" stroke="'+accent+'" stroke-opacity=".65"/><text x="18" y="26" fill="#EADFCB" font-size="10" letter-spacing="2">'+esc(theme.countdownLabel)+'</text><text x="18" y="59" fill="'+accent+'" font-size="28" font-weight="700">'+days+'<tspan font-size="12" dx="8">DAYS</tspan></text></g>';
 const titleSize=theme.id==="newyear"||theme.id==="christmas"?39:34;
 return '<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="360" viewBox="0 0 1200 360" role="img" aria-labelledby="title desc">'+
 '<title id="title">'+esc(theme.title)+'</title><desc id="desc">'+esc(theme.subtitle)+' — HongMaple seasonal profile scene.</desc>'+
 '<defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="'+top+'"/><stop offset="1" stop-color="'+bottom+'"/></linearGradient><radialGradient id="halo"><stop stop-color="'+accent+'" stop-opacity=".32"/><stop offset="1" stop-color="'+accent+'" stop-opacity="0"/></radialGradient><linearGradient id="floor" x2="0" y2="1"><stop stop-color="#101820" stop-opacity="0"/><stop offset="1" stop-color="#080D13" stop-opacity=".75"/></linearGradient></defs>'+
 '<style>.burst{transform-box:fill-box;transform-origin:center;animation:burst 2.8s ease-out infinite;animation-delay:var(--delay)}@keyframes burst{0%,100%{opacity:.2;transform:scale(.55)}45%{opacity:1;transform:scale(1.12)}}.drift{animation:drift 18s ease-in-out infinite alternate;transform-box:fill-box}@keyframes drift{from{transform:translateX(-8px)}to{transform:translateX(10px)}}.scene-link:hover .frame{stroke:#FFF0C8;stroke-width:2}@media(prefers-reduced-motion:reduce){.burst,.drift{animation:none}}</style>'+
 '<rect width="1200" height="360" fill="url(#sky)"/><circle cx="870" cy="145" r="270" fill="url(#halo)"/><g>'+stars()+'</g><g class="drift">'+art(theme.id,accent,bottom)+'</g>'+
 '<path d="M0 268 Q160 185 330 248 T690 235 T1200 245 V360 H0Z" fill="#101C29" opacity=".48"/><path d="M0 295 Q210 230 430 290 T860 275 T1200 280 V360 H0Z" fill="#0B151F" opacity=".62"/><rect y="270" width="1200" height="90" fill="url(#floor)"/>'+countdown+
 '<g transform="translate(58 58)"><text fill="#F4EDE2" font-family="Arial,sans-serif" font-size="12" letter-spacing="4" opacity=".76">HONGMAPLE / SEASONAL EDITION</text><text y="58" fill="#FFF7E9" font-family="Arial,sans-serif" font-size="'+titleSize+'" font-weight="700" letter-spacing="1">'+esc(theme.title)+'</text><text y="88" fill="#E9DCC8" font-family="Arial,sans-serif" font-size="14" opacity=".9">'+esc(theme.subtitle)+'</text></g>'+
 '<g transform="translate(1140 320)"><circle r="16" fill="'+accent+'" fill-opacity=".18" stroke="'+accent+'" stroke-opacity=".7"/><path d="M-5 0 L0 -8 L5 0 L0 8 Z" fill="'+accent+'"/></g>'+
 '<a class="scene-link" href="https://hongmaple.top/" target="_blank"><rect class="frame" x="2" y="2" width="1196" height="356" rx="18" fill="#FFFFFF" fill-opacity=".001" stroke="#FFFFFF" stroke-opacity=".12"/></a></svg>';
}
async function main(){const theme=selectFestival(new Date());await writeFile(OUTPUT,renderScene(theme),"utf8");console.log("Rendered "+theme.id+" seasonal profile scene for "+TZ+".");}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href)main().catch(e=>{console.error(e);process.exitCode=1;});
