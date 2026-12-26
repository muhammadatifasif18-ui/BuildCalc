/* BuildCalc Phase 14 — photographic construction progression and physical camera motion. */
document.addEventListener("DOMContentLoaded",()=>{
 const root=document.documentElement,body=document.body,media=window.matchMedia("(prefers-reduced-motion: reduce)");
 let saved=false;try{saved=localStorage.getItem("buildcalc.motionOff")==="1"}catch{}
 let dirty=true;let activeAnimations=new Set(),raf=0,currentPhase=0,desiredPhase=0;
 const reduced=()=>saved||media.matches;
 const holder=document.querySelector(".footer-inner")||document.querySelector(".app .header-right");
 const toggle=document.createElement("button");toggle.type="button";toggle.className="motion-toggle";
 if(holder){holder.append(toggle);toggle.addEventListener("click",()=>{saved=!saved;try{localStorage.setItem("buildcalc.motionOff",saved?"1":"0")}catch{}applyMotion()})}
 function applyMotion(){root.dataset.motionOff=String(reduced());toggle.textContent=reduced()?"Enable motion":"Reduce motion";toggle.setAttribute("aria-pressed",String(reduced()));toggle.disabled=media.matches;
  if(media.matches)toggle.textContent="Motion reduced";
  if(reduced())activeAnimations.forEach(a=>a.cancel());dirty=true;schedule()}
 function animate(el,keyframes,options){
  if(reduced()||!el?.animate)return null;
  try{const a=el.animate(keyframes,options);activeAnimations.add(a);a.finished.catch(()=>{}).finally(()=>activeAnimations.delete(a));return a}catch{return null}
 }
 // Photography is integrated into the page itself rather than a separate player.
 const stages=Array.from({length:6},(_,i)=>"assets/images/stage-0"+(i+1)+".webp");
 const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n));
 const backdrop=document.createElement("div");backdrop.className="cinematic-world photo-world";backdrop.setAttribute("aria-hidden","true");
 const world=document.createElement("div");world.className="world-photos";
 for(let i=0;i<stages.length;i++){
  const img=document.createElement("img");img.src=stages[i];img.alt="";img.decoding="async";img.className="world-frame";img.style.opacity=i===0?"1":"0";world.append(img);
 }
 backdrop.append(world);body.prepend(backdrop);
 const frames=[...world.children];
 const mast=document.createElement("div");mast.className="page-progress";mast.setAttribute("aria-hidden","true");mast.innerHTML="<i></i>";
 (document.querySelector(".header")||document.querySelector(".app-header")||body).append(mast);
 const mastFill=mast.firstElementChild;
 const sceneSurfaces=new Set(),chapters=new Set();
 function addScene(el,first,second=null,material=null){
  if(!el||el.classList.contains("photo-surface"))return;
  el.classList.add("photo-surface");
  const layer=document.createElement("span");layer.className="photographic-layer";layer.setAttribute("aria-hidden","true");
  const shot=document.createElement("span");shot.className="photo-shot primary-shot";shot.style.backgroundImage="url('"+(material||stages[first])+"')";layer.append(shot);
  if(second!==null){const next=document.createElement("span");next.className="photo-shot secondary-shot";next.style.backgroundImage="url('"+stages[second]+"')";layer.append(next)}
  el.prepend(layer);sceneSurfaces.add(el);
 }
 const bigSurfaces=[
  [".house-hero",2,3],[  ".market-section",3,4],[".closing-section",4,5],
  [".est-title",0,2],[".rates-title",2,3],[".calc-heading",3,4],
  [".page-heading",4,5],[".welcome-panel",3,5],[".estimate-card",4,5]
 ];
 for(const [sel,first,second] of bigSurfaces)document.querySelectorAll(sel).forEach(el=>addScene(el,first,second));
 // Photograph the relevant construction phase within each real form and result heading.
 function sectionStage(heading){
  const t=heading.textContent.toLowerCase();
  if(/plot|dimension|location|floor plan/.test(t))return [0,1];
  if(/floor configuration|door|window|opening/.test(t))return [2,3];
  if(/material|brick|cement|steel|sand|crush|price/.test(t))return [2,3];
  if(/scope|allowance|finish/.test(t))return [3,4];
  if(/save|review|cost|estimate|project/.test(t))return [4,5];
  return [1,2];
 }
 document.querySelectorAll(".est-section-title,.section-top,.rate-heading,.card-heading,.panel-head").forEach(el=>{
  const title=el.querySelector("h2");if(!title)return;
  const t=title.textContent.toLowerCase();
  let mat=null;
  if(/cement|brands/.test(t))mat="assets/images/material-cement.webp";
  else if(/brick/.test(t))mat="assets/images/material-brick.webp";
  else if(/steel|sand|crush/.test(t))mat="assets/images/material-steel.webp";
  const [a,b]=sectionStage(title);el.classList.add("photo-heading");addScene(el,a,mat?null:b,mat);
 });
 function updateScroll(){
  const max=Math.max(1,root.scrollHeight-innerHeight),p=clamp(scrollY/max);
  desiredPhase=Math.round(p*(stages.length-1));
  mastFill.style.transform="scaleX("+p+")";
  root.style.setProperty("--page-progress",p.toFixed(4));
  for(const el of chapters){if(!el.isConnected){chapters.delete(el);continue}const r=el.getBoundingClientRect();if(r.bottom<0||r.top>innerHeight)continue;
   const progress=clamp((innerHeight-r.top)/(Math.min(r.height,innerHeight)*.72+innerHeight*.2));el.style.setProperty("--chapter-progress",progress.toFixed(4));
  }
  for(const el of sceneSurfaces){
   if(!el.isConnected){sceneSurfaces.delete(el);continue}
   const r=el.getBoundingClientRect();if(r.bottom<0||r.top>innerHeight)continue;
   const p=clamp((innerHeight-r.top)/(innerHeight+Math.min(r.height,innerHeight)));
   const offset=reduced()?0:(p-.5)*Math.min(r.height*.12,45);
   el.style.setProperty("--photo-y",offset.toFixed(1)+"px");
   el.style.setProperty("--blend",reduced()?"0":(p>.62?"1":"0"));
  }
  return p;
 }
 function draw(){
  raf=0;if(document.hidden)return;
  if(dirty){updateScroll();dirty=false}
  const off=reduced();
  currentPhase=off?0:currentPhase+(desiredPhase-currentPhase)*.14;
  if(Math.abs(currentPhase-desiredPhase)<.007)currentPhase=desiredPhase;
  const base=Math.floor(currentPhase),mix=currentPhase-base;
  frames.forEach((img,i)=>{img.style.opacity=i===base?"1":i===base+1?mix.toFixed(3):"0"});
  world.style.transform=off?"none":"scale(1.045) translateY("+(-currentPhase*4).toFixed(1)+"px)";
  if(!off&&Math.abs(currentPhase-desiredPhase)>.007)schedule();
 }
 function schedule(){if(!raf&&!document.hidden)raf=requestAnimationFrame(draw)}
 window.addEventListener("scroll",()=>{dirty=true;schedule()},{passive:true});window.addEventListener("resize",()=>{dirty=true;schedule()},{passive:true});
 document.addEventListener("visibilitychange",()=>{if(document.hidden){cancelAnimationFrame(raf);raf=0}else{dirty=true;schedule()}});
 media.addEventListener?.("change",applyMotion);
 // Animate actual UI components, and use photos rather than illustrative blocks.
 const selectors=".photo-surface,.photo-heading,.house-copy .hero-kicker,.house-copy h1,.house-copy>p:not(.hero-kicker),.hero-perks,.hero-actions,.quick-card,.quick-grid label,.quick-area>div,.section-head-new,.market-tile,.process-card,.about-new,.est-title,.est-card,.estimate-card,.est-card label,.floor-line,.budget-lines>div,.area-readout>div,.preview-stats>div,.floor-bar,.rates-title,.rate-card,.rate-heading,.manufacturer,.grade,.quote-grid label,.quote-row,.calc-heading,.calc-card,.calc-card label,.area-grid>div,.page-heading,.metric,.welcome-panel,.panel,.project-row,.workflow li,tbody tr,.footer-inner";
 const chapterSelector=".house-hero,.quick-card,.market-section,.how-new,.closing-section,.est-title,.est-card,.estimate-card,.rates-title,.rate-card,.calc-heading,.calc-card,.page-heading,.welcome-panel,.panel,.metric,.process-card,.market-tile,.manufacturer,.grade,.footer";
 const registered=new WeakSet(),seen=new WeakSet(),visible=new Set();
 function artFor(type){
  const art=document.createElement("span");art.className="material-photo material-"+type;art.setAttribute("aria-hidden","true");return art;
 }
 function addArt(el){
  if(el.matches(".process-card")){
   const index=[...el.parentElement.children].indexOf(el);
   const old=el.querySelector(".process-icon");
   if(old){const art=document.createElement("span");art.className="process-photo";art.setAttribute("aria-hidden","true");art.style.backgroundImage="url('"+stages[[0,3,5][index]??0]+"')";old.replaceWith(art)}
  }

  if(el.matches(".market-tile,.manufacturer,.grade")&&!el.querySelector(".material-photo")){
   let type="stone";const name=el.querySelector("h3")?.textContent||"";
   if(el.matches(".manufacturer")||el.querySelector(".tile-icon:not(.brick-icon):not(.steel-icon):not(.sand-icon)"))type="cement";
   else if(el.closest("#gradeGrid")||el.querySelector(".brick-icon")||/awwal|doem|doam|soem|brick|khingar/i.test(name))type="brick";
   else if(el.querySelector(".steel-icon")||/steel|saria/i.test(name))type="steel";
   else if(el.querySelector(".sand-icon")||/sand/i.test(name))type="sand";
   const old=el.querySelector(".tile-icon");if(old)old.replaceWith(artFor(type));else el.prepend(artFor(type));
  }
  if(el.matches(".market-tile,.manufacturer,.grade,.process-card,.metric")&&!el.classList.contains("tilt-card")){
   el.classList.add("tilt-card");
   el.addEventListener("pointermove",e=>{if(reduced()||e.pointerType!=="mouse")return;const r=el.getBoundingClientRect();el.style.setProperty("--tilt-x",((.5-(e.clientY-r.top)/r.height)*5).toFixed(2)+"deg");el.style.setProperty("--tilt-y",(((e.clientX-r.left)/r.width-.5)*6).toFixed(2)+"deg")});
   el.addEventListener("pointerleave",()=>{el.style.setProperty("--tilt-x","0deg");el.style.setProperty("--tilt-y","0deg")});
  }
 }
 function reveal(el){
  if(seen.has(el)||reduced())return;seen.add(el);el.classList.add("assembled");
  const stagger=el.parentElement?Math.min(180,[...el.parentElement.children].indexOf(el)*33):0;
  const label=el.matches("label,tbody tr,.budget-lines>div,.floor-line,.floor-bar,.quote-row,.project-row");
  const heading=el.matches("h1,.section-head-new");
  const frames=label?[{opacity:.50,transform:"translateX(-10px)"},{opacity:1,transform:"none"}]:heading?[{opacity:.4,transform:"translateY(17px)",clipPath:"inset(0 0 12% 0)"},{opacity:1,transform:"none",clipPath:"inset(0)"}]:[{opacity:.35,transform:"translateY(24px)"},{opacity:1,transform:"none"}];
  animate(el,frames,{duration:label?430:850,delay:stagger,easing:"cubic-bezier(.22,.78,.28,1)"})
 }
 const io="IntersectionObserver" in window?new IntersectionObserver(entries=>{
  for(const e of entries){const el=e.target;if(!el.isConnected){io.unobserve(el);visible.delete(el);continue}
   if(e.isIntersecting){visible.add(el);el.classList.add("in-build-view");reveal(el)}else{visible.delete(el);el.classList.remove("in-build-view")}
  }},{threshold:.015}):null;
 function register(el){
  if(registered.has(el))return;registered.add(el);
  if(el.matches(chapterSelector)){chapters.add(el);el.classList.add("cinematic-chapter");const heading=el.querySelector("h1,h2");if(heading)heading.classList.add("heading-rule")}
  if(el.matches(selectors+","+chapterSelector)){el.classList.add("build-component");addArt(el);if(io)io.observe(el);else{el.classList.add("in-build-view");reveal(el)}}
 }
 function scan(node){
  if(node.matches?.(selectors+","+chapterSelector))register(node);
  node.querySelectorAll?.(selectors+","+chapterSelector).forEach(register)
 }
 scan(document);
 new MutationObserver(records=>{for(const r of records)for(const n of r.addedNodes)if(n.nodeType===1)scan(n);for(const e of visible)if(!e.isConnected){visible.delete(e);io?.unobserve(e)}dirty=true;schedule()}).observe(document.body,{childList:true,subtree:true});
 // Actual input and output micro-interactions; no fake rate or budget values.
 document.addEventListener("focusin",e=>{const field=e.target;if(field.matches("input,select,textarea")){const label=field.closest("label");if(label)label.classList.add("field-active")}});
 document.addEventListener("focusout",e=>{e.target.closest?.("label")?.classList.remove("field-active")});
 document.addEventListener("change",e=>{const field=e.target;if(field.matches("input,select,textarea"))animate(field,[{boxShadow:"0 0 0 4px #8ebfad55"},{boxShadow:"0 0 0 0 #8ebfad00"}],{duration:550,easing:"ease-out"})});
 document.addEventListener("click",e=>{const btn=e.target.closest?.("button,.btn");if(btn&&!btn.disabled)animate(btn,[{transform:"scale(.97)"},{transform:"scale(1.015)"},{transform:"scale(1)"}],{duration:300,easing:"ease-out"})});
 const nums=["heroBudget","greyTotal","labourTotal","siteTotal","finishTotal","materialsTotal","floorBudgetTotal","plotValue","marlaValue","coveredValue","homeArea","homeMarla","homePrice","cityRate","national","estimatedCost","totalCount","estimateCount","draftCount"];
 for(const id of nums){const el=document.getElementById(id);if(!el)continue;let last=el.textContent,anim;
  new MutationObserver(()=>{if(el.textContent===last)return;last=el.textContent;anim?.cancel();anim=animate(el,[{transform:"translateY(5px)",opacity:.45,color:"#528f76"},{transform:"none",opacity:1}],{duration:390,easing:"cubic-bezier(.2,.8,.3,1)"})}).observe(el,{childList:true,subtree:true,characterData:true})
 }
 let planAnimation;
 const plan=document.getElementById("plotCanvas")||document.getElementById("plan");
 document.addEventListener("input",e=>{if(!plan||!e.target.matches("input[type=number],select")||reduced())return;planAnimation?.cancel();planAnimation=animate(plan,[{opacity:.55,filter:"contrast(.8)"},{opacity:1,filter:"none"}],{duration:380,easing:"ease-out"})});
 applyMotion();schedule();
});
