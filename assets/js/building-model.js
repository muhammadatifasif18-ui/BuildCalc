/* Planning arithmetic, not engineering or a measured BOQ. */
(function(root){
 const keys=["cement","bricks","steel","sand","crush"];
 const allowances=[
  {key:"waterproof",name:"DPC / waterproofing materials",group:"material",rate:25},
  {key:"roughPlumbing",name:"Rough plumbing / drainage materials",group:"material",rate:35},
  {key:"conduit",name:"Electrical conduits / boxes",group:"material",rate:20},
  {key:"minor",name:"Binding wire, curing and minor supplies",group:"material",rate:25},
  {key:"labour",name:"Grey masonry, concrete, plaster & MEP labour",group:"labour",rate:520},
  {key:"formwork",name:"Shuttering, scaffolding & equipment rental",group:"labour",rate:100},
  {key:"earthwork",name:"Excavation, filling & compaction allowance",group:"site",rate:80},
  {key:"transport",name:"Unquoted delivery / unloading & site handling",group:"site",rate:50},
  {key:"tiles",name:"Floor / wall tiles & installation",group:"finish",rate:650},
  {key:"doors",name:"Doors, windows & woodwork",group:"finish",rate:550},
  {key:"paint",name:"Putty, paint & finishing labour",group:"finish",rate:250},
  {key:"electrical",name:"Wiring, switches & electrical fittings",group:"finish",rate:300},
  {key:"sanitary",name:"Sanitary fixtures & final plumbing",group:"finish",rate:250},
  {key:"kitchen",name:"Kitchen, counters & other finishes",group:"finish",rate:350}
 ];
 const presets={economy:{cement:.27,bricks:25,steel:1.5,sand:1.25,crush:.65},standard:{cement:.30,bricks:27,steel:1.8,sand:1.7,crush:.8},heavy:{cement:.42,bricks:21,steel:3.3,sand:1.7,crush:1.0}};
 const round=n=>Math.round(n*100)/100;
 const sum=a=>round(a.reduce((a,b)=>a+b,0));
 function calculate(x){
 const {front,length,marlaSize,levels,mode,extra,contingency,factors,rates,trolley}=x;
 if(![front,length,marlaSize,extra,contingency].every(Number.isFinite)||front<=0||length<=0||marlaSize<=0||extra<0||contingency<0||contingency>50||!levels.length||!["material","grey","complete"].includes(mode))throw Error("Check plot dimensions and allowances.");
 if(!keys.every(k=>Number.isFinite(factors[k])&&factors[k]>=0&&(rates[k]===null||(Number.isFinite(rates[k])&&rates[k]>0))))throw Error("Enter positive quoted rates or leave unknown rates blank.");
 if(!trolley||!["sand","crush"].every(k=>Number.isFinite(trolley[k])&&trolley[k]>0))throw Error("Enter valid trolley capacities.");
 const a=x.allowances||Object.fromEntries(allowances.map(i=>[i.key,i.rate]));
 if(!allowances.every(i=>Number.isFinite(a[i.key])&&a[i.key]>=0))throw Error("Enter non-negative allowances.");
 // A labour-contract rate replaces the general grey labour allowance; a fee can be separate.
 const contractor=x.contractor??{mode:"none",rate:0};
 if(!["none","labour","fee"].includes(contractor.mode)||!Number.isFinite(contractor.rate)||contractor.rate<0)throw Error("Enter a valid non-negative contractor rate.");
 const contractorIncluded=contractor.mode!=="none";
 const mep=root.BuildCalcMEP?root.BuildCalcMEP.calculate(x.mep,levels.length,mode):{enabled:false,lines:[],missing:[],pipe:0,wire:0};
 const plot=front*length, floors=levels.map((f,i)=>{
 if(!Number.isFinite(f.coverage)||f.coverage<=0||f.coverage>100||!Number.isFinite(f.multiplier)||f.multiplier<=0)throw Error("Each floor needs valid coverage and cost factor.");
 const area=round(plot*f.coverage/100),quantities=Object.fromEntries(keys.map(k=>[k,Math.ceil(area*factors[k]*f.multiplier)]));
 const costs=Object.fromEntries(allowances.map(v=>[v.key,round(area*f.multiplier*a[v.key])]));
 if(mep.enabled)costs.roughPlumbing=0;
 if(contractorIncluded&&contractor.mode==="labour")costs.labour=0;
 const contractorCost=contractorIncluded?round(area*contractor.rate):0;
 return {name:["Ground floor","First floor","Second floor","Third floor","Fourth floor","Fifth floor"][i],area,coverage:f.coverage,multiplier:f.multiplier,quantities,costs,contractorCost};
 });
 const quantities=Object.fromEntries(keys.map(k=>[k,sum(floors.map(f=>f.quantities[k]))]));
 const procurement=Object.fromEntries(keys.map(k=>[k,["sand","crush"].includes(k)?Math.ceil(quantities[k]/trolley[k]):quantities[k]]));
 const lineCosts=Object.fromEntries(keys.map(k=>[k,round(procurement[k]*(rates[k]??0))]));
 // Allocate full-project purchase cost to floors in proportion to consumption, with final-floor rounding reconciliation.
 const remaining={...lineCosts};floors.forEach((f,i)=>{
 f.coreMaterial=sum(keys.map(k=>{const c=i===floors.length-1?remaining[k]:quantities[k]?round(lineCosts[k]*f.quantities[k]/quantities[k]):0;remaining[k]=round(remaining[k]-c);return c}));
 const group=g=>sum(allowances.filter(v=>v.group===g).map(v=>f.costs[v.key]));
 f.materials=sum([f.coreMaterial,group("material"),mep.floorTotals?.[i]?.pipe||0]);f.labour=group("labour");f.site=group("site");f.finish=mode==="complete"?sum([group("finish"),mep.floorTotals?.[i]?.wire||0]):0;f.plumbingCost=mep.floorTotals?.[i]?.pipe||0;f.wiringCost=mep.floorTotals?.[i]?.wire||0;
 f.greyCost=sum([f.materials,f.labour,f.site,f.contractorCost]);f.budget=mode==="material"?sum([f.materials,f.contractorCost]):sum([f.greyCost,f.finish]);
 });
 const area=sum(floors.map(f=>f.area)),materialCost=sum(floors.map(f=>f.materials)),labourCost=sum(floors.map(f=>f.labour)),siteCost=sum(floors.map(f=>f.site)),greyCost=sum(floors.map(f=>f.greyCost)),finishCost=sum(floors.map(f=>f.finish)),base=sum(floors.map(f=>f.budget)),reserve=round((base+extra)*contingency/100);
 const contractorCost=sum(floors.map(f=>f.contractorCost));
 const allowanceTotal=Object.fromEntries(allowances.map(v=>[v.key,sum(floors.map(f=>f.costs[v.key]))]));
 return {mep,beforeContractor:round(base+extra-contractorCost),contractorCost,contractorIncluded,contractorMode:contractor.mode,contractorRate:contractor.rate,missingRates:[...keys.filter(k=>rates[k]===null&&quantities[k]>0),...mep.missing],plot:round(plot),marla:plot/marlaSize,area,floors,quantities,procurement,lineCosts,allowanceTotal,materialCost,coreMaterialCost:sum(Object.values(lineCosts)),labourCost,siteCost,greyCost,finishCost,base,extra,reserve,total:sum([base,extra,reserve]),rate:base/area,mode};
 }
 root.BuildingModel={calculate,keys,allowances,presets};
})(typeof window!=="undefined"?window:globalThis);
