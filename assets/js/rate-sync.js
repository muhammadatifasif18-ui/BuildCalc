/* Refresh official data from XAMPP; keep dated local seed if the source is unavailable. */
(function(){
 const D=BuildCalcRates;
 function show(message){document.querySelectorAll("[data-rate-status]").forEach(e=>e.textContent=message)}
 let busy=false;
 async function refresh(){
  if(busy)return;busy=true;show("Checking published official cement rates…");
  try{
   const response=await fetch("api/rates.php",{cache:"no-store",signal:AbortSignal.timeout(55000)});
   if(!response.ok)throw Error("HTTP "+response.status);
   const result=await response.json(),newData=result.data;
   if(!newData||!/^\d{4}-\d{2}-\d{2}$/.test(newData.date)||newData.date<D.date||!Object.keys(D.cities).every(c=>Number.isFinite(newData.cities?.[c])))throw Error("Invalid rate response");
   const changed=newData.date!==D.date;
   for(const k of ["date","source","previousDate","national","previousNational"])D[k]=newData[k];
   Object.assign(D.cities,newData.cities);
   const checked=result.checkedAt?new Date(result.checkedAt*1000).toLocaleString("en-PK",{timeZone:"Asia/Karachi"}):"not available";
   show((result.status==="checked"?"Official source checked":"Source update not confirmed: "+result.message)+" · Published "+D.date+" · Last check "+checked+". Dealer rates are separately dated.");
   window.dispatchEvent(new CustomEvent("buildcalc:rates",{detail:{changed}}));
  }catch(e){show("Using saved PBS reference ("+D.date+"). Automatic check unavailable; open through XAMPP with internet. Dealer references are not live quotes.");}
  finally{busy=false;}
 }
 window.BuildCalcRefresh=refresh;
 window.addEventListener("DOMContentLoaded",()=>{refresh();setInterval(refresh,30*60*1000);});
 window.addEventListener("online",refresh);
})();
