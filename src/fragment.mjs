// Historical links keep only known scenario keys. No automatic external request.
import {stateFromHash} from "./engine.mjs";
import {scenarios} from "./scenarios.mjs";
const link=document.querySelector("[data-lab]");
const fallback=link.href;
function sync(){
  link.href=fallback;
  if (!location.hash.startsWith("#case=")) return;
  try {
    const lang=document.documentElement.lang;
    const params=new URLSearchParams(location.hash.slice(1));
    if (params.getAll("content").length > 1) return;
    params.set("content",lang);
    const hash="#"+params;
    const s=stateFromHash(hash,lang);
    const known=scenarios(lang).find(item=>item.id===s.scenario);
    if (!known || !Object.hasOwn(known.sources,s.source)) return;
    const choice=params.get("proposal");
    if (!Object.hasOwn(known.proposals,choice)) return;
    // In case E, initial and corrected are identical texts but distinct choices.
    link.hash = new URLSearchParams({case:known.id,evidence:s.source,proposal:choice,v:params.get("v"),content:lang}).toString();
  }catch{ /* Unknown or private values never become external links. */ }
}
sync();
window.addEventListener("hashchange",sync);
