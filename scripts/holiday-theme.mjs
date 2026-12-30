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
function nextLunar(now,month,day) {
 for(let i=0;i<=370;i++){const d=new Date(now.getTime()+i*86400000),l=lunarParts(d);if(!l.leap&&l.month===month&&l.day===day)return parts(d);}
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
 if(l.month===1&&l.day>=1&&l.day<=3&&!l.leap)return {id:"spring",...THEMES.spring,countdown:nextLunar(date,1,1),countdownLabel:"距离新春"};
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
 const city='<g fill="#182C38" opacity=".84"><path d="M0 270 V205 H65 V170 H112 V225 H165 V185 H220 V270 Z"/><path d="M710 270 V200 H770 V150 H810 V210 H865 V175 H920 V270 Z"/><path d="M1000 270 V190 H1060 V155 H1110 V215 H1200 V270 Z"/></g>';
 const tree='<g transform="translate(930 0)"><path d="M0 268 V98" stroke="#8C6244" stroke-width="15"/>'+[0,1,2,3].map(i=>'<path d="M0 '+(90+i*43)+' L-'+(45-i*4)+' '+(150+i*27)+' L'+(45-i*4)+' '+(150+i*27)+' Z" fill="'+(i%2?'#1D5B4D':'#286B58')+'" stroke="#9CC6A0" stroke-opacity=".24"/>').join("")+'<path d="M0 64 L-9 84 L9 84 Z" fill="#F4D48B"/>'+[0,1,2,3,4,5,6].map(i=>'<circle cx="'+((i%3-1)*22)+'" cy="'+(116+i*19)+'" r="5" fill="'+(i%2?'#D95E4E':'#F2C66D')+'"/>').join("")+'</g>';
 const lanterns=[0,1,2,3,4].map(n=>'<g transform="translate('+(140+n*180)+' '+(70+(n%2)*24)+')"><path d="M0 -24 V-12" stroke="#D7B77A" stroke-width="2"/><rect x="-17" y="-12" width="34" height="43" rx="15" fill="#C94E3E" stroke="#F1C779" stroke-width="2"/><path d="M-9 31 V39 M0 31 V44 M9 31 V39" stroke="#E8B85F" stroke-width="2"/></g>').join("");
 const moon='<circle cx="940" cy="105" r="53" fill="#F6E2AE" opacity=".9"/><circle cx="960" cy="88" r="53" fill="'+b+'"/>';
 const boat='<g transform="translate(790 240)"><path d="M-120 0 Q0 45 120 0 L95 24 H-95 Z" fill="#B95C43" stroke="#E8C68C" stroke-width="2"/><path d="M-75 -3 Q0 -55 75 -3" fill="none" stroke="#E8C68C" stroke-width="4"/><path d="M0 -52 V-5" stroke="#E8C68C" stroke-width="3"/><path d="M-180 35 Q-90 15 0 35 T180 35" fill="none" stroke="#83C5B8" stroke-width="3" opacity=".7"/></g>';
 if(id==="christmas")return tree+city;
 if(id==="spring"||id==="lantern")return lanterns+bursts(a)+city;
 if(id==="newyear")return bursts(a)+bursts("#F4D48B")+city;
 if(id==="dragonboat")return boat+'<path d="M0 300 Q180 265 360 300 T720 300 T1200 300" fill="none" stroke="#79BEB0" stroke-width="4" opacity=".7"/>';
 if(id==="midautumn")return moon+'<path d="M720 285 Q870 190 1040 270 T1200 265" fill="none" stroke="#D6B67D" stroke-width="2" opacity=".5"/>';
 if(id==="mayday")return '<g transform="translate(880 160)"><path d="M0 75 V-70 M0 -20 L-52 -55 M0 0 L48 -40" stroke="#E7C18A" stroke-width="7" stroke-linecap="round"/><path d="M-52 -55 L-58 -92 L-30 -68 M48 -40 L72 -78 L79 -38" fill="none" stroke="#D8B06F" stroke-width="6"/></g>'+city;
 if(id==="national")return city+'<path d="M0 270 Q200 240 400 270 T800 270 T1200 260" fill="none" stroke="#D8A85D" stroke-width="3" opacity=".8"/>';
 return '<g transform="translate(930 160)"><path d="M0 -64 C-38 -24 -36 22 0 54 C36 22 38 -24 0 -64Z" fill="'+a+'"/></g>'+city;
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
