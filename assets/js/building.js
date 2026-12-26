const $=id=>document.getElementById(id),D=BuildCalcRates,M=D.market,keys=BuildingModel.keys;
const names={cement:"Cement (50 kg)",bricks:"Bricks",steel:"Steel / saria",sand:"Sand",crush:"Crush / bajri"},units={cement:"bags",bricks:"pcs",steel:"kg",sand:"trolley",crush:"trolley"};
const nf=n=>Number(n).toLocaleString("en-PK",{maximumFractionDigits:2}),money=n=>"Rs. "+nf(Math.round(n)),mid=a=>(a[0]+a[1])/2,cap=k=>k[0].toUpperCase()+k.slice(1);
const floorNames=["Ground floor","First floor","Second floor","Third floor","Fourth floor","Fifth floor"];
const params=new URLSearchParams(location.search),storage="buildcalc.projects.v1";
let id=params.get("project"),existing=null,output=null,levelDraft=[],steelEdited=false,sourceNotes={cement:"",bricks:"",steel:"",sand:"",crush:""};
function addOption(select,text,value=text){const o=document.createElement("option");o.value=value;o.textContent=text;select.append(o)}
for(const c of D.locations) addOption($("city"),c);
addOption($("cementBrand"),"PBS official city reference","PBS");for(const b of Object.keys(M.cement))addOption($("cementBrand"),b);
for(const g of D.grades)addOption($("brickGrade"),g);
const Steel=BuildCalcSteel;
for(const b of Steel.brands)addOption($("steelBrand"),b);
function selectSteel(id="city"){const p=Steel.byId[id]||Steel.byId.city;$("steelBrand").value=p.brand;steelVariants(p.id)}
function steelVariants(id){const el=$("steelVariant");el.replaceChildren();for(const p of Steel.products.filter(p=>p.brand===$("steelBrand").value))addOption(el,p.spec,p.id);if([...el.options].some(o=>o.value===id))el.value=id;else{const preferred=Steel.products.find(p=>p.brand===$("steelBrand").value&&p.spec.startsWith("Grade 60 · 12 mm"));if(preferred)el.value=preferred.id;}}
function applySteel(){const p=Steel.reference($("steelVariant").value,$("city").value,localQuotes(),M.cityGeneral);$("rateSteel").value=p.rate??"";sourceNotes.steel=[p.kind,p.date,p.detail].filter(Boolean).join(" · ");steelEdited=false;renderSteelHint(p);}
function renderSteelHint(p){const n=$("steelHint");n.textContent=sourceNotes.steel;if(p?.url){const a=document.createElement("a");a.textContent=" Price source ↗";a.href=p.url;a.target="_blank";a.rel="noopener";n.append(a)}if(p?.manufacturer&&p.manufacturer!==p.url){const a=document.createElement("a");a.textContent=" Manufacturer ↗";a.href=p.manufacturer;a.target="_blank";a.rel="noopener";n.append(a)}$("steelTon").textContent=$("rateSteel").valueAsNumber>0?money($("rateSteel").valueAsNumber*1000):"Quote needed";}
selectSteel();

for(const g of M.sandTypes)addOption($("sandType"),g);for(const g of M.crushTypes)addOption($("crushType"),g);$("crushType").value="General city benchmark";
$("city").value=D.locations.includes(params.get("city"))?params.get("city"):"Sialkot";
for(const item of BuildingModel.allowances){const label=document.createElement("label");label.textContent=item.name+" (Rs./sq.ft)";const input=document.createElement("input");input.id="allowance_"+item.key;input.type="number";input.min="0";input.step=".01";input.required=true;input.value=item.rate;label.append(input);$("allowanceInputs").append(label)}
function localQuotes(){return readLocalQuotes()}
function readSaved(){try{const a=JSON.parse(localStorage.getItem(storage)||"[]");return Array.isArray(a)?a:[]}catch{return []}}
if(id){existing=readSaved().find(p=>p.id===id)||null;if(!existing)id=null;}
function currentLevels(){return [...$("floorInputs").querySelectorAll(".floor-line")].map((row)=>({coverage:row.querySelector(".coverage").valueAsNumber,multiplier:row.querySelector(".factor").valueAsNumber}));}
function showLevels(n,remember=true){if(remember){currentLevels().forEach((v,i)=>levelDraft[i]=v)}$("floorInputs").replaceChildren();for(let i=0;i<n;i++){const row=document.createElement("div");row.className="floor-line";const title=document.createElement("strong");title.textContent=floorNames[i];let note=document.createElement("small");note.id="floorArea"+i;title.append(note);row.append(title);for(const spec of [{name:"Coverage (%)",cls:"coverage",val:levelDraft[i]?.coverage??80,min:1,max:100,step:".1"},{name:"Quantity & cost factor",cls:"factor",val:levelDraft[i]?.multiplier??1,min:.1,max:5,step:".01"}]){const l=document.createElement("label");l.textContent=spec.name;const input=document.createElement("input");input.type="number";input.className=spec.cls;input.min=spec.min;input.max=spec.max;input.step=spec.step;input.required=true;input.value=spec.val;input.setAttribute("aria-label",floorNames[i]+" "+spec.name);l.append(input);row.append(l)}$("floorInputs").append(row)}}
function ratesForSelections(){
 const city=$("city").value,b=$("cementBrand").value,g=$("brickGrade").value;
 const cq=localQuotes().find(q=>q.type==="cement"&&q.city===city&&q.item===b),bq=localQuotes().find(q=>q.type==="bricks"&&q.city===city&&q.item===g);
 if(cq){$("rateCement").value=cq.rate;sourceNotes.cement="User quote · "+cq.supplier+" · "+cq.date;}
 else if(b==="PBS"){$("rateCement").value=D.cities[city]??"";sourceNotes.cement=D.cities[city]?"Official PBS city average · "+D.date+" · not brand-specific":"No official city quote; enter your local rate."}
 else if(D.cities[city]){const range=M.cement[b];$("rateCement").value=mid(range);sourceNotes.cement="RenoBILD dealer range Rs. "+nf(range[0])+"–"+nf(range[1])+" / bag · 23 Dec 2026 · midpoint applied; not manufacturer-issued."}
 else{$("rateCement").value="";sourceNotes.cement="Local brand quote needed.";}
 if(bq){$("rateBricks").value=bq.rate;sourceNotes.bricks="User quote · "+bq.supplier+" · "+bq.date;}
 else if(g===D.grades[2]){$("rateBricks").value="";const c=M.brickCity[city]?.[2];sourceNotes.bricks="No verified Soem quotation. "+(c?"Published C-class/Khingar proxy: Rs. "+nf(c[0])+"–"+nf(c[1])+" per piece (December 2026); not a confirmed Soem rate. ":"")+"Enter supplier rate.";}
 else if(M.brickCity[city]){const range=M.brickCity[city][g===D.grades[0]?0:1];$("rateBricks").value=mid(range);sourceNotes.bricks="Indicative "+(M.brickCity[city]?city+" market range · December 2026":"dealer range · 25 Dec 2026")+" Rs. "+nf(range[0])+"–"+nf(range[1])+" / piece; midpoint applied.";}
 else{$("rateBricks").value="";sourceNotes.bricks="No city-specific published rate. Enter a local supplier quote.";}
 $("cementHint").textContent=sourceNotes.cement;$("brickHint").textContent=sourceNotes.bricks;
}
function aggregateSelections(){
 const city=$("city").value,notes=[],ref=M.cityGeneral?.[city];
 for(const k of ["sand","crush"]){
  const type=$(k+"Type").value,capacity=Number($(k+"Capacity").value),q=aggregateQuote(city,k,type,capacity);
  const estimate=type==="General city benchmark"&&ref&&capacity>0?ref[k+"Cft"]*capacity:null;
  $("rate"+cap(k)).value=q?q.rate:estimate??"";
  sourceNotes[k]=q?type+": "+q.supplier+" · "+q.date+" · user quote":estimate!==null?type+": "+city+" reference · "+ref.date+" · converted trolley, not origin-specific or delivered quote":type+": matching trolley quote needed";
  notes.push(sourceNotes[k]);
 }
 $("aggregateHint").textContent=notes.join(" | ");
}
function restore(){
 const e=existing?.estimate;
 if(existing){$("projectName").value=existing.name||"";if(D.locations.includes(existing.location))$("city").value=existing.location;}
 if(!e||e.kind!=="building"){
  for(const k of ["front","length"]){const v=Number(params.get(k));if(v>0&&v<=1000)$(k).value=v}
  const count=Number(params.get("floors"));if(Number.isInteger(count)&&count>=1&&count<=6)$("floorCount").value=count;
  if(M.cement[params.get("brand")])$("cementBrand").value=params.get("brand");if(D.grades.includes(params.get("grade")))$("brickGrade").value=params.get("grade");ratesForSelections();aggregateSelections();selectSteel(params.get("steel")||"city");applySteel();showLevels(Number($("floorCount").value),false);
  if(params.get("quote")){const q=localQuotes().find(x=>x.id===params.get("quote"));if(q){$("city").value=q.city;if(q.type==="cement")$("cementBrand").value=q.item;else if(q.type==="bricks")$("brickGrade").value=q.item;else if(q.type==="steel"){selectSteel(Steel.products.find(p=>Steel.label(p)===q.item)?.id||"city");}else if(["sand","crush"].includes(q.type)){$(q.type+"Type").value=q.item;$(q.type+"Capacity").value=q.capacity;}ratesForSelections();aggregateSelections();applySteel();$("rate"+cap(q.type)).value=q.rate;if(q.type==="steel"){sourceNotes.steel="Selected local supplier quote · "+q.supplier+" · "+q.date;steelEdited=true;renderSteelHint()}if(["cement","bricks"].includes(q.type))sourceNotes[q.type]="Selected user quote · "+q.supplier+" · "+q.date;$("cementHint").textContent=sourceNotes.cement;$("brickHint").textContent=sourceNotes.bricks;}}
  return;
 }
 const x=e.inputs;const c=x.contractor||{mode:"fee",rate:325};$("contractorMode").value=c.mode;$("contractorRate").value=c.rate;selectSteel(x.steelProduct||"city");steelEdited=true;
 for(const [dom,k] of [["front","front"],["length","length"],["marlaSize","marlaSize"],["scope","mode"],["extras","extra"],["contingency","contingency"],["city","city"],["cementBrand","brand"],["brickGrade","grade"],["sandType","sandType"],["crushType","crushType"]])if(x[k]!==undefined)$(dom).value=x[k];
 $("preset").value="custom";levelDraft=x.levels||[];$("floorCount").value=levelDraft.length||1;showLevels(Number($("floorCount").value),false);
 if(x.trolley){$("sandCapacity").value=x.trolley.sand;$("crushCapacity").value=x.trolley.crush;}
 for(const k of keys){$("factor"+cap(k)).value=x.factors[k];$("rate"+cap(k)).value=!x.trolley&&["sand","crush"].includes(k)&&x.rates[k]!==null?x.rates[k]*Number($(k+"Capacity").value):x.rates[k]}
 if(x.allowances)for(const item of BuildingModel.allowances)if(x.allowances[item.key]!==undefined)$("allowance_"+item.key).value=x.allowances[item.key];
 if(!x.allowances){$("saveStatus").textContent="Older estimate loaded. New totals use the revised itemized model and default supplemental allowances; review before saving.";}
 sourceNotes={...sourceNotes,...e.sourceNotes};$("cementHint").textContent=sourceNotes.cement;$("brickHint").textContent=sourceNotes.bricks;renderSteelHint();$("aggregateHint").textContent=[sourceNotes.sand,sourceNotes.crush].filter(Boolean).join(" | ");
}
function syncContractor(){
 const mode=$("contractorMode").value,scope=$("scope").value,active=mode!=="none";
 $("contractorRate").disabled=!active;
 $("allowance_labour").disabled=scope!=="material"&&mode==="labour";
 $("allowance_labour").closest("label").hidden=scope!=="material"&&mode==="labour";
 document.querySelectorAll("[data-contractor-rate]").forEach(b=>{b.disabled=false;b.setAttribute("aria-pressed",String(active&&Number(b.dataset.contractorRate)===$("contractorRate").valueAsNumber))});
 $("contractorNote").textContent=mode==="none"?"Contractor is OFF. Select a rate button or an arrangement above to add payment.":scope==="material"?"Contractor payment is added to materials; other labour and site allowances are excluded.":mode==="labour"?"The general grey labour allowance is replaced by this contract rate. Other separately quoted labour/site items are retained.":"This payment is added on top of the other selected costs. If your contractor already includes grey labour, choose the labour-inclusive option to avoid double counting.";
}
function readInputs(){return{contractor:{mode:$("contractorMode").value,rate:$("contractorRate").disabled&&(!Number.isFinite($("contractorRate").valueAsNumber)||$("contractorRate").valueAsNumber<0)?0:$("contractorRate").valueAsNumber},mep:window.MepUI?.read(),steelProduct:$("steelVariant").value,front:$("front").valueAsNumber,length:$("length").valueAsNumber,marlaSize:Number($("marlaSize").value),levels:currentLevels(),mode:$("scope").value,allowances:Object.fromEntries(BuildingModel.allowances.map(i=>{const e=$("allowance_"+i.key),v=e.valueAsNumber;return [i.key,e.disabled&&(!Number.isFinite(v)||v<0)?i.rate:v]})),extra:$("extras").valueAsNumber,contingency:$("contingency").valueAsNumber,city:$("city").value,brand:$("cementBrand").value,grade:$("brickGrade").value,sandType:$("sandType").value,crushType:$("crushType").value,trolley:{sand:$("sandCapacity").valueAsNumber,crush:$("crushCapacity").valueAsNumber},factors:Object.fromEntries(keys.map(k=>[k,$("factor"+cap(k)).valueAsNumber])),rates:Object.fromEntries(keys.map(k=>[k,$("rate"+cap(k)).value===""?null:$("rate"+cap(k)).valueAsNumber]))}}
function text(id,value){$(id).textContent=value}
function row(parent,values){const tr=document.createElement("tr");for(const v of values){const td=document.createElement("td");td.textContent=v;tr.append(td)}$(parent).append(tr);}
function drawPlot(x,r){const canvas=$("plotCanvas"),c=canvas.getContext("2d"),W=canvas.width,H=canvas.height;c.fillStyle="#f4f9f8";c.fillRect(0,0,W,H);c.strokeStyle="#e0ece9";c.lineWidth=1;for(let a=0;a<W;a+=19){c.beginPath();c.moveTo(a,0);c.lineTo(a,H);c.stroke()}for(let a=0;a<H;a+=19){c.beginPath();c.moveTo(0,a);c.lineTo(W,a);c.stroke()}if(!r)return;
 const scale=Math.min(320/x.front,225/x.length),w=x.front*scale,h=x.length*scale,X=(W-w)/2,Y=(H-h)/2;
 c.strokeStyle="#5b7e8c";c.setLineDash([6,5]);c.lineWidth=2;c.strokeRect(X,Y,w,h);c.setLineDash([]);
 const fraction=Math.sqrt(x.levels[0].coverage/100),cw=w*fraction,ch=h*fraction,px=(W-cw)/2,py=(H-ch)/2;
 c.fillStyle="#cae9df";c.fillRect(px,py,cw,ch);c.strokeStyle="#087f73";c.lineWidth=2;c.strokeRect(px,py,cw,ch);
 c.font="bold 15px Arial";c.fillStyle="#15364b";c.textAlign="center";c.textBaseline="middle";c.fillText(nf(x.front)+" ft FRONT",W/2,Y-16);c.save();c.translate(X+w+20,H/2);c.rotate(Math.PI/2);c.fillText(nf(x.length)+" ft LENGTH",0,0);c.restore();
 if(cw>85&&ch>50){c.font="bold 16px Arial";c.fillText(nf(r.floors[0].area)+" sq.ft",W/2,H/2-8);c.font="12px Arial";c.fillText("Ground floor",W/2,H/2+12);}
 c.fillStyle="#536675";c.font="12px Arial";c.fillText("ROAD / FRONT",W/2,H-20);canvas.setAttribute("aria-label",nf(x.front)+" by "+nf(x.length)+" feet plot, ground floor covered "+nf(r.floors[0].area)+" square feet");
}
function clearResults(){for(const k of ["floorResults","materialResults","floorMaterialResults","allowanceResults","floorBars"])$(k).replaceChildren();for(const k of ["plotValue","marlaValue","coveredValue","levelValue","heroBudget","greyTotal","contractorTotal","contractorPreview","contractorFormula","contractorBudgetFormula","beforeContractorTotal","floorContractorTotal","labourTotal","siteTotal","finishTotal","extraTotal","reserveTotal","floorAreaTotal","floorMaterialTotal","floorLabourTotal","floorFinishTotal","floorBudgetTotal","materialsTotal"])text(k,"—");text("materialWarning","");}
function update(){syncContractor();window.MepUI?.sync();const x=readInputs();try{const bad=[...$("buildingForm").querySelectorAll("input,select")].find(e=>!e.checkValidity());if(bad)throw Error("Check required fields and enter valid dimensions, floor coverage, rates and allowances.");output=BuildingModel.calculate(x);text("err","");}catch(e){output=null;text("err",e.message);clearResults();window.MepUI?.results(null);drawPlot(x,null);$("saveProject").disabled=true;$("printProject").disabled=true;return}
 const r=output;window.MepUI?.results(r);$("saveProject").disabled=false;$("printProject").disabled=false;
 // Render fresh results; area, totals, budget chart and material breakdown.
 for(const k of ["floorResults","materialResults","floorMaterialResults","allowanceResults","floorBars"])$(k).replaceChildren();
 text("plotValue",nf(r.plot)+" sq.ft");text("marlaValue",r.marla.toFixed(2)+" marla");text("coveredValue",nf(r.area)+" sq.ft");text("levelValue",r.floors.length);text("heroBudget",(r.missingRates.length?"Partial: ":"")+money(r.total));text("budgetMode",(x.mode==="material"?(r.contractorIncluded?"Grey materials + contractor":"Grey materials only"):x.mode==="grey"?"Grey structure incl. labour":"Complete house")+" · PKR"+(r.missingRates.length?" · missing rates":" · planning estimate"));
 text("greyTotal",money(r.materialCost));text("contractorTotal",money(r.contractorCost));text("contractorPreview",money(r.contractorCost));const formula=r.contractorIncluded?nf(r.area)+" sq.ft × Rs. "+nf(r.contractorRate):"Not included (contractor off)";text("contractorFormula",formula+(r.contractorIncluded?" = "+money(r.contractorCost):""));text("contractorBudgetFormula",formula);text("beforeContractorTotal",money(r.beforeContractor));text("floorContractorTotal",money(r.contractorCost));text("labourTotal",money(x.mode==="material"?0:r.labourCost));text("siteTotal",money(x.mode==="material"?0:r.siteCost));text("floorMaterialTotal",money(r.materialCost));text("floorLabourTotal",money(x.mode==="material"?0:r.labourCost+r.siteCost));text("floorFinishTotal",money(r.finishCost));text("finishTotal",money(r.finishCost));text("extraTotal",money(r.extra));text("reserveTotal",money(r.reserve));text("floorAreaTotal",nf(r.area)+" sq.ft");text("floorBudgetTotal",money(r.base));text("materialsTotal",r.missingRates.length?"Partial: "+money(r.materialCost):money(r.materialCost));
 r.floors.forEach((f,i)=>{text("floorArea"+i,nf(f.area)+" sq.ft");row("floorResults",[f.name,nf(f.area)+" sq.ft",money(f.materials),money(x.mode==="material"?0:f.labour+f.site),money(f.contractorCost),money(f.finish),money(f.budget)]);row("floorMaterialResults",[f.name,...keys.map(k=>nf(f.quantities[k]))]);const line=document.createElement("div");line.className="floor-bar";const label=document.createElement("span");label.textContent=f.name;const track=document.createElement("div");track.className="bar-track";const bar=document.createElement("span");bar.style.width=(r.base?f.budget/r.base*100:0)+"%";track.append(bar);const value=document.createElement("b");value.textContent=money(f.budget);line.append(label,track,value);$("floorBars").append(line);});
 for(const k of keys)row("materialResults",[k==="steel"?"Steel / saria · "+Steel.label(Steel.byId[x.steelProduct]||Steel.byId.city):names[k],nf(r.procurement[k])+" "+units[k],x.rates[k]===null?"Quote needed":"Rs. "+nf(x.rates[k])+" / "+units[k],x.rates[k]===null?"—":money(r.lineCosts[k])]);
 if(r.mep?.enabled)row("materialResults",["Itemized rough plumbing (see electrical & plumbing breakdown)","Itemized","—",money(r.mep.pipe)]);
 for(const item of BuildingModel.allowances){
  if(r.mep?.enabled&&item.key==="roughPlumbing")continue;
  if(item.key==="labour"&&r.contractorIncluded&&r.contractorMode==="labour")continue;
  const included=item.group==="material"||(item.group==="finish"?x.mode==="complete":x.mode!=="material");
  const vals=[r.mep?.enabled&&item.key==="electrical"?"Switches, breakers, sockets & other fittings (excludes wire)":item.name,money(x.allowances[item.key])+" / sq.ft",included?money(r.allowanceTotal[item.key]):"Not included"];
  if(item.group==="material")row("materialResults",[item.name,"Allowance",vals[1],vals[2]]);else row("allowanceResults",vals);
 }
 row("allowanceResults",["Contractor / Thekedar"+(r.contractorMode==="labour"?" (grey labour contract)":r.contractorMode==="fee"?" (separate fee)":""),r.contractorIncluded?"Rs. "+nf(r.contractorRate)+" / covered sq.ft":"—",r.contractorIncluded?money(r.contractorCost):"Not included"]);
 if(r.mep?.enabled)row("allowanceResults",["Itemized electrical wire (see electrical & plumbing breakdown)","Coils",x.mode==="complete"?money(r.mep.wire):"Not included"]);
 text("materialWarning",r.missingRates.length?"INCOMPLETE: missing rates for "+r.missingRates.map(k=>names[k]||BuildCalcMEP.byId[k]?.label||k).join(", ")+". Shown total excludes these amounts; enter local rates before relying on or saving the budget.":"All priced material lines and selected allowances are included once. Trolley purchase cost is rounded once for the project and allocated across floors. These are planning allowances, not a contractor quotation.");
 $("saveProject").disabled=!!r.missingRates.length;
 drawPlot(x,r);
}
restore();
document.querySelectorAll("[data-contractor-rate]").forEach(b=>b.addEventListener("click",()=>{if($("contractorMode").value==="none")$("contractorMode").value="fee";$("contractorRate").value=b.dataset.contractorRate;update()}));
window.MepUI?.init(existing?.estimate?.inputs?.mep,!!(existing?.estimate?.kind==="building"&&!existing.estimate.inputs?.mep),update);
let cementEdited=!!existing; $("rateCement").addEventListener("input",()=>cementEdited=true);window.addEventListener("buildcalc:rates",e=>{if(e.detail.changed&&!cementEdited&&$("cementBrand").value==="PBS"&&!localQuotes().some(q=>q.city===$("city").value&&q.type==="cement"&&q.item==="PBS")){$("rateCement").value=D.cities[$("city").value]??"";text("cementHint","Official PBS city average · "+D.date);sourceNotes.cement=$("cementHint").textContent;update();}});
$("floorCount").addEventListener("change",()=>{showLevels(Number($("floorCount").value));update()});
for(const k of ["city","cementBrand","brickGrade"])$(k).addEventListener("change",()=>{ratesForSelections();if(k==="city"){aggregateSelections();applySteel()}update()});
$("steelBrand").addEventListener("change",()=>{steelVariants();applySteel();update()});$("steelVariant").addEventListener("change",()=>{applySteel();update()});$("rateSteel").addEventListener("input",()=>{steelEdited=true;sourceNotes.steel="Manual project rate · "+$("city").value+" · "+Steel.label(Steel.byId[$("steelVariant").value])+"; confirm supplier quote.";renderSteelHint()});
window.addEventListener("buildcalc:steel-rates",()=>{if(!steelEdited&&Steel.byId[$("steelVariant").value]?.brand==="Ittehad Steel"){applySteel();update()}});
for(const k of ["sandType","crushType","sandCapacity","crushCapacity"])$(k).addEventListener("change",()=>{aggregateSelections();update()});
$("refreshRates").addEventListener("click",()=>{ratesForSelections();aggregateSelections();applySteel();window.BuildCalcSteelRefresh?.();window.MepUI?.refresh(true);update();window.BuildCalcRefresh?.();window.BuildCalcMEPRefresh?.()});
$("preset").addEventListener("change",()=>{const p=BuildingModel.presets[$("preset").value];if(p)for(const k of keys)$("factor"+cap(k)).value=p[k];update()});
for(const k of keys)$("factor"+cap(k)).addEventListener("input",()=>$("preset").value="custom");
for(const k of ["sand","crush"])$("rate"+cap(k)).addEventListener("input",()=>{sourceNotes[k]="Manually edited rate; verify supplier quote.";text("aggregateHint",["sand","crush"].map(k=>sourceNotes[k]).join(" | "))});
for(const [dom,key] of [["rateCement","cement"],["rateBricks","bricks"]])$(dom).addEventListener("input",()=>{sourceNotes[key]="Manually edited rate; verify supplier quote.";text(key==="cement"?"cementHint":"brickHint",sourceNotes[key])});
$("buildingForm").addEventListener("input",update);$("buildingForm").addEventListener("change",update);
$("buildingForm").addEventListener("submit",e=>{e.preventDefault();update();if(output)$("results").scrollIntoView({behavior:"smooth"})});
$("printProject").addEventListener("click",()=>{if(output)window.print()});
$("saveProject").addEventListener("click",()=>{if(!output||output.missingRates.length)return;try{const list=readSaved(),now=new Date().toISOString(),pid=id||(globalThis.crypto?.randomUUID?crypto.randomUUID():Date.now()+"-"+Math.random().toString(36).slice(2)),old=list.find(p=>p.id===pid);const record={...old,id:pid,name:$("projectName").value.trim()||"Building estimate",type:"Residential building",location:$("city").value,status:"Estimated",createdAt:old?.createdAt||now,updatedAt:now,estimate:{kind:"building",inputs:readInputs(),sourceNotes:{...sourceNotes},quantities:output.quantities,cost:{total:output.total},result:output}};localStorage.setItem(storage,JSON.stringify([record,...list.filter(p=>p.id!==pid)]));id=pid;history.replaceState(null,"",location.pathname+"?project="+encodeURIComponent(pid));text("saveStatus","Building estimate saved in this browser.")}catch{text("saveStatus","Could not save. Check browser storage.")}});
update();
