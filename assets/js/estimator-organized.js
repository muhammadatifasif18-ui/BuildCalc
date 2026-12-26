/* Progressive enhancement: all forms remain available without navigation helper. */
document.addEventListener("DOMContentLoaded",()=>{
 const $=id=>document.getElementById(id),form=$("buildingForm"),nav=$("estimateSteps");if(!form||!nav)return;
 const sections=[...form.querySelectorAll("[data-est-step]")],tabs=[...nav.querySelectorAll("[data-step]")];
 const titles=["Plot & floors","Scope & materials","Wiring & plumbing","Review estimate"];
 let step=1,mepView="wire";
 function service(view){mepView=view;form.querySelectorAll("[data-mep-panel]").forEach(el=>el.hidden=el.dataset.mepPanel!==view);form.querySelectorAll("[data-mep-view]").forEach(el=>{el.setAttribute("aria-pressed",String(el.dataset.mepView===view))})}
 function setStep(n,scroll=true){step=Math.max(1,Math.min(4,n));document.body.dataset.estimateStep=step;
  sections.forEach(s=>s.hidden=Number(s.dataset.estStep)!==step);
  tabs.forEach(a=>{if(Number(a.dataset.step)===step)a.setAttribute("aria-current","step");else a.removeAttribute("aria-current")});
  $("stepTitle").textContent=titles[step-1];$("stepBack").hidden=step===1;$("stepNext").textContent=step===3?"Review estimate →":step===4?"Edit plot & floors":"Continue →";
  if(scroll)(step===4?$("results"):nav).scrollIntoView({behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth",block:"start"});
 }
 tabs.forEach(a=>a.addEventListener("click",e=>{e.preventDefault();setStep(Number(a.dataset.step))}));
 $("stepBack").addEventListener("click",()=>setStep(step-1));$("stepNext").addEventListener("click",()=>setStep(step===4?1:step+1));
 form.querySelectorAll("[data-mep-view]").forEach(el=>el.addEventListener("click",()=>service(el.dataset.mepView)));
 function hashStep(){const h=location.hash;if(h==="#plumbingSection"){service("pipe");setStep(3,false)}else if(h==="#wireSection"){service("wire");setStep(3,false)}else if(h==="#scopeSection"||h==="#steelSection"){setStep(2,false)}else if(h==="#results"||h==="#mepResult"){setStep(4,false)}else if(h==="#plotSection"||h==="#contractorSection")setStep(1,false)}
 window.addEventListener("hashchange",hashStep);
 document.querySelectorAll('a[href="#results"]').forEach(a=>{if(!a.closest("#estimateSteps"))a.addEventListener("click",()=>setStep(4,false))});
 form.addEventListener("submit",()=>setStep(4,false));
 const budget=$("heroBudget");function syncBudget(){if(budget)$("stepBudget").textContent=budget.textContent}
 if(budget)new MutationObserver(syncBudget).observe(budget,{childList:true,characterData:true,subtree:true});
 service("wire");setStep(1,false);hashStep();syncBudget();
 if(location.hash)requestAnimationFrame(()=>document.getElementById(location.hash.slice(1))?.scrollIntoView({block:"start"}));
});
