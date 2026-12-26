/* Price facts + editable budgeting sample quantities. Never an electrical/plumbing design. */
(function(root){
 const brands={wire:["Eagle","Pakistan Cables","Pak Cables (local brand)","Other / local brand"],pipe:["API","Dura Max","Master Pipe","Other / local brand"]};
 const links={eagle:"https://www.eaglecables.net/",pak:"https://www.pakistancables.com/wp-content/uploads/Retail-Price-List-01.10.2026-For-Customers.pdf",api:"https://apipk.com/price-list",duraP:"https://duramax.pk/wp-content/uploads/2024/05/Dura-Max-Rate-List-PPRC-15-05-24.pdf",duraU:"https://duramax.pk/wp-content/uploads/2025/01/Dura-Max-U-PVC-Price-List-16-01-25-1.pdf.pdf",master:"https://master-pipe.com/"};
 const items=[
  {id:"w329",group:"wire",label:"Copper wire 3/29 (3/.029)",unit:"coil",sample:4,pack:"90 m example; confirm Eagle pack"},
  {id:"w729",group:"wire",label:"Copper wire 7/29 (7/.029)",unit:"coil",sample:2,pack:"90 m example; confirm Eagle pack"},
  {id:"w15",group:"wire",label:"1.5 mm² stranded wire (single core)",unit:"coil",sample:0,pack:"90 m for Pakistan Cables; confirm other brands"},
  {id:"w25",group:"wire",label:"2.5 mm² stranded wire (single core)",unit:"coil",sample:0,pack:"90 m for Pakistan Cables; confirm other brands"},
  {id:"w4",group:"wire",label:"4 mm² single-core wire",unit:"coil",sample:0,pack:"90 m for Pakistan Cables; confirm other brands"},
  {id:"w6",group:"wire",label:"6 mm² single-core wire",unit:"coil",sample:0,pack:"90 m for Pakistan Cables; confirm other brands"},
  {id:"cold25",group:"pipe",label:"Cold-water pipe – PPR-C 25 mm PN16",unit:"length",sample:8,pack:"Buy listed full pipe lengths; confirm metres/length"},
  {id:"hot25",group:"pipe",label:"Hot-water pipe – PPR-C 25 mm PN20",unit:"length",sample:6,pack:"Confirm pressure/temperature rating and metres/length"},
  {id:"hot32",group:"pipe",label:"Water distribution – PPR-C 32 mm PN20",unit:"length",sample:4,pack:"Confirm pressure/temperature rating and metres/length"},
  {id:"drain2",group:"pipe",label:"Bathroom waste pipe – uPVC 2 in, Medium",unit:"length",sample:5,pack:"Confirm class & supplied length"},
  {id:"drain3",group:"pipe",label:"Waste / sewer pipe – uPVC 3 in, Medium",unit:"length",sample:4,pack:"Confirm class & supplied length"},
  {id:"drain4",group:"pipe",label:"Sewerage pipe – uPVC 4 in, Medium",unit:"length",sample:5,pack:"Confirm class & supplied length"},
  {id:"pprElbow",group:"pipe",label:"PPR-C elbow 90° – 25 mm",unit:"piece",sample:18},
  {id:"pprTee",group:"pipe",label:"PPR-C tee – 25 mm",unit:"piece",sample:8},
  {id:"pprSocket",group:"pipe",label:"PPR-C socket – 25 mm",unit:"piece",sample:12},
  {id:"femaleElbow",group:"pipe",label:"PPR-C female elbow – 25 × ½ in",unit:"piece",sample:6},
  {id:"drainElbow",group:"pipe",label:"uPVC elbow 90° – 4 in",unit:"piece",sample:4},
  {id:"drainTee",group:"pipe",label:"uPVC tee – 4 in",unit:"piece",sample:2},
  {id:"trap",group:"pipe",label:"uPVC P-trap – 3 in",unit:"piece",sample:2},
  {id:"floorWaste",group:"pipe",label:"uPVC floor waste – 4 in",unit:"piece",sample:2},
  {id:"solvent",group:"pipe",label:"PVC solvent cement – 125 ml (API)",unit:"can",sample:2,pack:"Match size and product"},
  {id:"otherPipe",group:"pipe",label:"Other plumbing fittings / valves",unit:"lot",sample:0,pack:"Enter a measured supplier quote"}
 ];
 const byId=Object.fromEntries(items.map(x=>[x.id,x]));
 const priceLists={
  Eagle:{w329:5900,w729:12500},
  "Pakistan Cables":{w329:10210,w729:22606,w15:12510,w25:19954,w4:30081,w6:44690},
  API:{cold25:1296,hot25:1475,hot32:2212,drain2:2033,drain3:3592,drain4:4619,pprElbow:56,pprTee:75,pprSocket:43,femaleElbow:284,drainElbow:684,drainTee:849,trap:830,floorWaste:281,solvent:305},
  "Dura Max":{cold25:1170,hot25:1330,hot32:2180,drain2:2257,drain3:3564,drain4:4664,pprElbow:47,pprTee:55,pprSocket:34,femaleElbow:220,drainElbow:620,drainTee:919,trap:971}
 };
 const quoteKey="buildcalc.mep.quotes.v1", live={};
 function readQuotes(){try{return JSON.parse(localStorage.getItem(quoteKey)||"[]").filter(q=>byId[q.id]&&typeof q.brand==="string"&&typeof q.city==="string"&&Number.isFinite(q.rate)&&q.rate>0)}catch{return []}}
 function saveQuote(q){if(!byId[q.id]||!brands[byId[q.id].group].includes(q.brand)||!q.city||!q.supplier||!/^\d{4}-\d{2}-\d{2}$/.test(q.date)||!Number.isFinite(q.rate)||q.rate<=0)throw Error("Enter valid quote details.");localStorage.setItem(quoteKey,JSON.stringify([q,...readQuotes().filter(x=>!(x.id===q.id&&x.brand===q.brand&&x.city===q.city))]));}
 function reference(brand,id,city){
  const q=readQuotes().find(x=>x.city===city&&x.brand===brand&&x.id===id);
  if(q)return {rate:q.rate,date:q.date,kind:"Local quote",detail:q.supplier+" · "+city,url:null};
  if(brand==="Eagle"){return {rate:city==="Sialkot"?priceLists.Eagle[id]??null:null,date:"2026-12-26",kind:"User market reference",detail:"Sialkot approximate; confirm coil length and dealer price",url:links.eagle}}
  if(brand==="Pakistan Cables"){const p=live[id];return p||{rate:priceLists[brand][id]??null,date:"2026-10-01",kind:"Official retail list",detail:"90 m coil · unregistered buyer price incl. tax",url:links.pak}}
  if(brand==="API")return {rate:priceLists.API[id]??null,date:"2026-07-27",kind:"Official price list",detail:"Listed item/length, confirm actual supplied length & tax",url:links.api};
  if(brand==="Dura Max"){const pvc=id.startsWith("drain")||id==="trap"||id==="floorWaste"||id==="solvent";return {rate:priceLists[brand][id]??null,date:pvc?"2025-01-16":"2024-05-15",kind:"Archived official list",detail:"Old manufacturer list — confirm local updated quote",url:pvc?links.duraU:links.duraP}}
  return {rate:null,date:null,kind:"Quote required",detail:"No verified published rate for this item",url:brand==="Master Pipe"?links.master:null};
 }
 function applyLive(prices){for(const id of Object.keys(prices||{})){const p=prices[id];if(byId[id]?.group==="wire"&&p.rate>0&&Number.isFinite(p.rate)&&p.date>="2026-10-01"&&/^https:\/\/www\.pakistancables\.com\//.test(p.url))live[id]=p}}
 function sample(area,id){return Math.ceil(Math.max(0,area)/1000*byId[id].sample)}
 function calculate(mep,n,mode){
  const result={enabled:!!mep?.enabled,lines:[],floorTotals:Array.from({length:n},()=>({wire:0,pipe:0})),missing:[],wire:0,pipe:0};
  if(!result.enabled)return result;
  const seen=new Set();
  for(const line of mep.lines||[]){
   const item=byId[line.id];if(!item||seen.has(line.id)||!brands[item.group].includes(line.brand)||!Array.isArray(line.quantities)||line.quantities.length!==n||!line.quantities.every(q=>Number.isSafeInteger(q)&&q>=0&&q<=100000)||!(line.rate===null||Number.isFinite(line.rate)&&line.rate>0&&line.rate<=100000000))throw Error("Check wire and plumbing quantities and rates.");seen.add(line.id);
   const qty=line.quantities.reduce((a,b)=>a+b,0),included=item.group==="pipe"||mode==="complete";
   const total=+(qty*(line.rate??0)).toFixed(2);
   if(included&&qty>0&&line.rate===null)result.missing.push(line.id);
   if(included)line.quantities.forEach((q,i)=>{result.floorTotals[i][item.group]=+(result.floorTotals[i][item.group]+q*(line.rate??0)).toFixed(2)});
   if(included)result[item.group]=+(result[item.group]+total).toFixed(2);
   result.lines.push({...line,label:item.label,unit:item.unit,group:item.group,qty,total,included});
  }
  if(seen.size!==items.length)throw Error("Incomplete electrical/plumbing schedule.");
  return result;
 }
 root.BuildCalcMEP={brands,items,byId,priceLists,links,reference,saveQuote,readQuotes,applyLive,sample,calculate};
})(typeof window!=="undefined"?window:globalThis);
