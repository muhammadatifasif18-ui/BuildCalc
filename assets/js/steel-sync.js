(function(){
 let busy=false;
 const show=s=>document.querySelectorAll("[data-steel-status]").forEach(el=>el.textContent=s);
 async function refresh(){if(busy)return;busy=true;show("Checking official Ittehad rate table…");try{const r=await fetch("api/steel.php",{cache:"no-store",signal:AbortSignal.timeout(20000)});if(!r.ok)throw Error("Unavailable");const j=await r.json();BuildCalcSteel.applyLive(j.prices);window.dispatchEvent(new CustomEvent("buildcalc:steel-rates"));show(j.status==="checked"?"Ittehad official table checked "+new Date(j.checkedAt*1000).toLocaleString("en-PK",{timeZone:"Asia/Karachi"})+". Other brand references are dated, not live supplier quotes.":"Official check not confirmed; dated references retained. "+(j.message||""))}catch{show("Online steel check unavailable; using dated references and saved supplier quotes.")}finally{busy=false}}
 window.BuildCalcSteelRefresh=refresh;
 window.addEventListener("DOMContentLoaded",()=>{refresh();setInterval(refresh,30*60*1000)});window.addEventListener("online",refresh);
})();
