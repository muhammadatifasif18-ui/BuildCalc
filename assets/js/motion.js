/* Non-essential motion: fail open, no timers that block the UI, no calculation edits. */
document.addEventListener("DOMContentLoaded",()=>{
 const root=document.documentElement,media=window.matchMedia("(prefers-reduced-motion: reduce)");
 let saved=false;
 try{saved=localStorage.getItem("buildcalc.motionOff")==="1"}catch{}
 let reduced=()=>saved||media.matches;
 const holder=document.querySelector(".footer-inner")||document.querySelector(".app .header-right");
 let toggle;
 const activeAnimations=new Set();
 function apply(){
  root.dataset.motionOff=String(reduced());
  if(toggle){toggle.textContent=reduced()?"Motion reduced":"Reduce motion";toggle.setAttribute("aria-pressed",String(reduced()));toggle.disabled=media.matches;toggle.title=media.matches?"Your device requests reduced motion":reduced()?"Restore animations":"Reduce visual animations";}
  if(reduced())activeAnimations.forEach(a=>a.cancel());
 }
 if(holder){toggle=document.createElement("button");toggle.type="button";toggle.className="motion-toggle";toggle.addEventListener("click",()=>{saved=!saved;try{localStorage.setItem("buildcalc.motionOff",saved?"1":"0")}catch{}apply()});holder.append(toggle);}
 apply();media.addEventListener?.("change",apply);
 function animate(el,frames,options){if(reduced()||!el?.animate)return;try{const a=el.animate(frames,options);activeAnimations.add(a);a.finished.catch(()=>{}).finally(()=>activeAnimations.delete(a));return a}catch{}}
 const enter=(el,delay=0)=>animate(el,[{opacity:.35,transform:"translateY(12px)"},{opacity:1,transform:"translateY(0)"}],{duration:520,delay,easing:"cubic-bezier(.22,.75,.25,1)",fill:"backwards"});
 const header=document.querySelector(".header");
 if(header){const bar=document.createElement("div");bar.className="scroll-meter";bar.setAttribute("aria-hidden","true");const fill=document.createElement("i");bar.append(fill);header.append(bar);let raf=0;function scroll(){if(raf)return;raf=requestAnimationFrame(()=>{raf=0;const max=root.scrollHeight-innerHeight;fill.style.transform="scaleX("+(max>0?Math.min(1,Math.max(0,scrollY/max)):0)+")"})}window.addEventListener("scroll",scroll,{passive:true});window.addEventListener("resize",scroll);scroll();}
 const seen=new WeakSet();
 let observer=null;
 if("IntersectionObserver" in window)observer=new IntersectionObserver(entries=>{entries.forEach((e,i)=>{if(e.isIntersecting){observer.unobserve(e.target);if(!seen.has(e.target)){seen.add(e.target);enter(e.target,Math.min(i*45,130))}}})},{threshold:.12});
 const sections=".market-tile,.process-card,.about-new,.est-card,.estimate-card,.rate-card,.manufacturer,.grade,.metric,.panel,.welcome-panel,.page-heading,.est-title,.rates-title,.calc-card,.calc-heading,.quote-row";
 function observeWithin(base){if(!observer)return;if(base.matches?.(sections))observer.observe(base);base.querySelectorAll?.(sections).forEach(e=>{if(!seen.has(e))observer.observe(e)});}
 observeWithin(document);
 const dynamic=new MutationObserver(records=>{for(const r of records){for(const n of r.addedNodes){if(n.nodeType===1)observeWithin(n)}}});
 dynamic.observe(document.body,{childList:true,subtree:true});
 document.querySelectorAll(".house-copy .hero-kicker,.house-copy h1,.house-copy>p:not(.hero-kicker),.hero-perks,.build-preview,.quick-card").forEach((e,i)=>enter(e,i*75));
 // Render a small, non-engineering building massing from actual quick-form floor selection.
 const model=document.getElementById("homeBuilding"),floors=document.getElementById("homeFloors"),front=document.getElementById("homeFront"),length=document.getElementById("homeLength");
 if(model&&floors){
  let previous=0;
  function updateMassing(){let n=Math.min(6,Math.max(1,Number(floors.value)||1));if(previous!==n){model.replaceChildren();for(let i=0;i<n;i++){const level=document.createElement("div");level.className="stage-level";level.style.setProperty("--floor",i);model.append(level)}previous=n;}
   const label=document.getElementById("previewFloors");label.textContent=floors.selectedOptions[0]?.textContent||n+" floors";
   document.getElementById("previewDimensions").textContent=front.valueAsNumber>0&&length.valueAsNumber>0?front.value+" × "+length.value+" ft plot":"Enter plot dimensions";
  }
  floors.addEventListener("change",updateMassing);front.addEventListener("input",updateMassing);length.addEventListener("input",updateMassing);updateMassing();
 }
 // Highlight changed totals without changing their accessible text, values, or precision.
 for(const id of ["heroBudget","greyTotal","labourTotal","siteTotal","finishTotal","materialsTotal","floorBudgetTotal","plotValue","marlaValue","coveredValue","homeArea","homeMarla","homePrice","cityRate","national","estimatedCost","totalCount","estimateCount"]){
  const el=document.getElementById(id);if(!el)continue;let last=el.textContent,animation=null;
  new MutationObserver(()=>{const value=el.textContent;if(value===last)return;last=value;animation?.cancel();animation=animate(el,[{opacity:.62,transform:"translateY(3px)"},{opacity:1,transform:"translateY(0)"}],{duration:270,easing:"ease-out"});}).observe(el,{childList:true,characterData:true,subtree:true});
 }
 const canvas=document.getElementById("plotCanvas"),form=document.getElementById("buildingForm");
 if(canvas&&form){let timer;form.addEventListener("change",e=>{if(!["front","length","floorCount"].includes(e.target.id)&&!e.target.classList.contains("coverage"))return;clearTimeout(timer);timer=setTimeout(()=>animate(canvas,[{opacity:.67},{opacity:1}],{duration:300}),50)})}
 // Ensure all page and animated sections remain usable even when scripting/motion is unavailable.
});
