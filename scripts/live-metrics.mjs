export const GAME_VAULT_URL="https://ai-game-vault.hongmaple.top/";
export function extractGameCountFromHtml(html){
 if(typeof html!=="string")throw new TypeError("Game Vault response must be HTML text");
 const title=html.match(/<title\\b[^>]*>([\\s\\S]*?)<\\/title>/i)?.[1]?.replace(/<[^>]*>/g," ").replace(/&amp;/g,"&").trim();
 const match=title?.match(/(\\d[\\d,]*)\\s*款\\s*(?:AI\\s*)?游戏/i);
 if(!match)throw new Error("Could not find a verified game count in the AI Game Vault page title");
 const count=Number(match[1].replaceAll(",",""));
 if(!Number.isSafeInteger(count)||count<1)throw new Error("AI Game Vault returned an invalid game count");
 return count;
}
export function applyLiveGameCount(payload,count){
 if(!Number.isSafeInteger(count)||count<1)throw new TypeError("Game count must be a positive safe integer");
 let found=false;
 const works=payload.works.map(work=>{
  if(work.id!=="ai-game-vault")return work;
  found=true;
  const stats=Array.isArray(work.stats)?work.stats:[];
  const filtered=stats.filter(s=>!/游戏|games?/i.test(String(s?.label||"")));
  return {...work,stats:[{value:String(count),label:"款游戏"},...filtered]};
 });
 if(!found)throw new Error("Canonical works catalog does not contain ai-game-vault");
 return {...payload,works};
}
