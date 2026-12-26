/* BuildCalc Phase 13 — cinematic full-page motion, construction environment and responsive UI. */
document.addEventListener("DOMContentLoaded",()=>{
 const root=document.documentElement,body=document.body,media=window.matchMedia("(prefers-reduced-motion: reduce)");
 let saved=false;try{saved=localStorage.getItem("buildcalc.motionOff")==="1"}catch{}
 let dirty=true;let activeAnimations=new Set(),raf=0,lastDraw=0,lastPhase=NaN,currentPhase=2.35,desiredPhase=2.35,visualTime=0;
 const reduced=()=>saved||media.matches;
 const holder=document.querySelector(".footer-inner")||document.querySelector(".app .header-right");
 const toggle=document.createElement("button");toggle.type="button";toggle.className="motion-toggle";
 if(holder){holder.append(toggle);toggle.addEventListener("click",()=>{saved=!saved;try{localStorage.setItem("buildcalc.motionOff",saved?"1":"0")}catch{}applyMotion()})}
 function applyMotion(){root.dataset.motionOff=String(reduced());toggle.textContent=reduced()?"Enable motion":"Reduce motion";toggle.setAttribute("aria-pressed",String(reduced()));toggle.disabled=media.matches;
  if(media.matches)toggle.textContent="Motion reduced";
  if(reduced())activeAnimations.forEach(a=>a.cancel());lastDraw=0;lastPhase=NaN;dirty=true;schedule()}
 function animate(el,keyframes,options){
  if(reduced()||!el?.animate)return null;
  try{const a=el.animate(keyframes,options);activeAnimations.add(a);a.finished.catch(()=>{}).finally(()=>activeAnimations.delete(a));return a}catch{return null}
 }
 // A single global backdrop, spanning the complete page. Scroll position is a visual construction schedule.
 const backdrop=document.createElement("div");backdrop.className="cinematic-world";backdrop.setAttribute("aria-hidden","true");
 backdrop.innerHTML='<div class="world-grid"></div><canvas class="world-building" width="900" height="510"></canvas>';
 body.prepend(backdrop);
 const canvas=backdrop.querySelector("canvas"),ctx=canvas.getContext?.("2d"),SC=window.BuildCalcScene;
 const mast=document.createElement("div");mast.className="page-progress";mast.setAttribute("aria-hidden","true");mast.innerHTML="<i></i>";
 (document.querySelector(".header")||document.querySelector(".app-header")||body).append(mast);
 const mastFill=mast.firstElementChild;
 const floorField=document.getElementById("homeFloors")||document.getElementById("floorCount"),front=document.getElementById("homeFront")||document.getElementById("front"),length=document.getElementById("homeLength")||document.getElementById("length");
 function dimensions(){return {floors:Math.max(1,Math.min(6,Number(floorField?.value)||2)),ratio:front?.valueAsNumber>0&&length?.valueAsNumber>0?Math.max(.55,Math.min(1.6,front.valueAsNumber/length.valueAsNumber)):.8}}
 const chapters=new Set();
 function updateScroll(){
  const max=Math.max(1,root.scrollHeight-innerHeight),p=Math.max(0,Math.min(1,scrollY/max));
  desiredPhase=2.35+p*17.95;root.style.setProperty("--page-progress",p.toFixed(4));mastFill.style.transform="scaleX("+p+")";
  root.style.setProperty("--grid-shift",reduced()?"0px":(-p*78).toFixed(1)+"px");
  root.style.setProperty("--hero-shift",reduced()?"0px":Math.min(76,scrollY*.13).toFixed(1)+"px");
  for(const el of chapters){if(!el.isConnected){chapters.delete(el);continue}const r=el.getBoundingClientRect();if(r.bottom<0||r.top>innerHeight)continue;
   const progress=Math.max(0,Math.min(1,(innerHeight-r.top)/(Math.min(r.height,innerHeight)*.72+innerHeight*.2)));
   el.style.setProperty("--chapter-progress",progress.toFixed(4));
   if(el.matches(".est-title,.rates-title,.calc-heading,.page-heading"))el.style.setProperty("--banner-shift",reduced()?"0px":Math.min(25,Math.max(0,-r.top*.12))+"px");
  }
  return p
 }

 function draw(now){
  raf=0;if(document.hidden)return;
  if(dirty){updateScroll();dirty=false}const off=reduced();
  currentPhase=off?20.2:currentPhase+(desiredPhase-currentPhase)*.16;
  if(Math.abs(currentPhase-desiredPhase)<.018&&!off)currentPhase=desiredPhase;
  if(now-lastDraw>=38||lastDraw===0){
   const ds=dimensions();visualTime+=lastDraw?Math.min(.1,(now-lastDraw)/1000):0;lastDraw=now;
   const moving=currentPhase>3.6&&currentPhase<19.3;
   if(SC&&ctx&&(!Number.isFinite(lastPhase)||Math.abs(lastPhase-currentPhase)>.012||(!off&&moving))){
    SC.draw(ctx,currentPhase,ds.floors,{ratio:ds.ratio,ambient:true,motionTime:visualTime+currentPhase,static:off});
    lastPhase=currentPhase;
   }

  }
  if(!off&&(Math.abs(currentPhase-desiredPhase)>.018||(currentPhase>3.6&&currentPhase<19.3)))schedule()
 }
 function schedule(){if(!raf&&!document.hidden)raf=requestAnimationFrame(draw)}
 window.addEventListener("scroll",()=>{dirty=true;schedule()},{passive:true});window.addEventListener("resize",()=>{lastPhase=NaN;dirty=true;schedule()},{passive:true});
 document.addEventListener("visibilitychange",()=>{if(document.hidden){cancelAnimationFrame(raf);raf=0}else{lastPhase=NaN;dirty=true;schedule()}});
 for(const el of [floorField,front,length])el?.addEventListener("input",()=>{lastPhase=NaN;dirty=true;schedule()});
 media.addEventListener?.("change",applyMotion);
 // Real components animate individually. No hidden initial styles, no required script for access.
 const selectors=".house-copy .hero-kicker,.house-copy h1,.house-copy>p:not(.hero-kicker),.hero-perks,.hero-actions,.quick-card,.quick-grid label,.quick-area>div,.section-head-new,.market-tile,.process-card,.about-new,.est-title,.est-card,.estimate-card,.est-card label,.floor-line,.budget-lines>div,.area-readout>div,.preview-stats>div,.floor-bar,.rates-title,.rate-card,.rate-heading,.manufacturer,.grade,.quote-grid label,.quote-row,.calc-heading,.calc-card,.calc-card label,.area-grid>div,.page-heading,.metric,.welcome-panel,.panel,.project-row,.workflow li,tbody tr,.footer-inner";
 const chapterSelector=".house-hero,.quick-card,.market-section,.how-new,.closing-section,.est-title,.est-card,.estimate-card,.rates-title,.rate-card,.calc-heading,.calc-card,.page-heading,.welcome-panel,.panel,.metric,.process-card,.market-tile,.manufacturer,.grade,.footer";
 const registered=new WeakSet(),seen=new WeakSet(),visible=new Set();
 function artFor(type){
  const art=document.createElement("span");art.className="material-photo material-"+type;art.setAttribute("aria-hidden","true");return art;
 }
 function addArt(el){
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
  const frames=label?[{opacity:.25,transform:"translateX(-14px)"},{opacity:1,transform:"none"}]:heading?[{opacity:.2,transform:"translateY(23px)",clipPath:"inset(0 0 30% 0)"},{opacity:1,transform:"none",clipPath:"inset(0)"}]:[{opacity:.12,transform:"translateY(34px) scale(.98)"},{opacity:1,transform:"none"}];
  animate(el,frames,{duration:label?430:850,delay:stagger,easing:"cubic-bezier(.22,.78,.28,1)"})
 }
 const io="IntersectionObserver" in window?new IntersectionObserver(entries=>{
  for(const e of entries){const el=e.target;if(!el.isConnected){io.unobserve(el);visible.delete(el);continue}
   if(e.isIntersecting){visible.add(el);el.classList.add("in-build-view");reveal(el)}else{visible.delete(el);el.classList.remove("in-build-view")}
  }},{threshold:.06}):null;
 function register(el){
  if(registered.has(el))return;registered.add(el);
  if(el.matches(chapterSelector)){chapters.add(el);el.classList.add("cinematic-chapter");const line=document.createElement("span");line.className="chapter-lines";line.setAttribute("aria-hidden","true");el.prepend(line);const heading=el.querySelector("h1,h2");if(heading)heading.classList.add("heading-rule")}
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
 // Floor-by-floor 3D massing is an integrated plot-preview detail, not a media player.
 const plotCard=document.querySelector(".plot-card");
 if(plotCard&&floorField){
  const block=document.createElement("div");block.className="floor-massing-v13";block.setAttribute("aria-hidden","true");plotCard.append(block);
  function floors(){block.replaceChildren();for(let i=0;i<dimensions().floors;i++){const floor=document.createElement("span");floor.style.setProperty("--level",i);floor.innerHTML="<i></i><i></i><i></i>";block.append(floor)}}
  floorField.addEventListener("change",floors);floors();
 }
 applyMotion();schedule();
});
