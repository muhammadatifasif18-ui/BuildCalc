/* UI for the building calculator. All editable quantities are budgeting counts, not design prescriptions. */
(function(){
 const D=BuildCalcMEP,$=id=>document.getElementById(id),fmt=n=>"Rs. "+Number(n).toLocaleString("en-PK",{maximumFractionDigits:2});
 let state={},lastCity="",lastN=0,lastWire="",lastPipe="",onUpdate=()=>{},initialized=false,manualQuantity=false,suppress=false;
 const floorNames=["Ground","First","Second","Third","Fourth","Fifth"];
 function element(tag,txt,cls){const e=document.createElement(tag);if(txt!==undefined)e.textContent=txt;if(cls)e.className=cls;return e}
 function option(sel,arr){sel.replaceChildren();for(const b of arr){const o=element("option",b);o.value=b;sel.append(o)}}
 function areas(){const f=Number($("front").value),l=Number($("length").value);return [...$("floorInputs").querySelectorAll(".coverage")].map(c=>f*l*Number(c.value)/100)}
 function currentBrand(group){return $("mep"+(group==="wire"?"Wire":"Pipe")+"Brand").value}
 function getRef(item){return D.reference(currentBrand(item.group),item.id,$("city").value)}
 function refText(ref){return [ref.kind,ref.date,ref.detail].filter(Boolean).join(" · ")}
 function applyReference(item,force){const r=state[item.id];if(!r.manual||force){const info=getRef(item);r.rate=info.rate;r.source=info;r.manual=false}}
 function fillState(n,saved){
  for(const item of D.items){
   let old=saved?.lines?.find(x=>x.id===item.id);
   if(!state[item.id])state[item.id]={quantities:old?.quantities?.slice()||[],rate:old?.rate??null,source:old?.source??null,manual:!!old};
   const r=state[item.id];
   r.quantities=r.quantities.slice(0,n);const a=areas();while(r.quantities.length<n)r.quantities.push(D.sample(a[r.quantities.length],item.id));
   if(!r.source&&!r.manual)applyReference(item,false)
  }
 }
 function render(){
  const n=areas().length;
  for(const group of ["wire","pipe"]){
   const table=$("mep"+(group==="wire"?"Wire":"Pipe")+"Table"),head=table.tHead.rows[0];
   head.replaceChildren(...["Material / specification",...floorNames.slice(0,n),"Rate (PKR)","Amount"].map(h=>element("th",h)));
   const tbody=table.tBodies[0];tbody.replaceChildren();
   for(const item of D.items.filter(i=>i.group===group)){
    const r=state[item.id],tr=element("tr");const title=element("td");title.append(element("strong",item.label),element("small",item.unit+(item.pack?" · "+item.pack:""),"mep-small"));tr.append(title);
    for(let i=0;i<n;i++){const cell=element("td"),inp=element("input");inp.type="number";inp.min="0";inp.max="100000";inp.step="1";inp.required=true;inp.value=r.quantities[i];inp.className="mep-qty";inp.setAttribute("aria-label",item.label+" "+floorNames[i]+" "+item.unit+" quantity");inp.dataset.item=item.id;inp.dataset.floor=i;inp.addEventListener("input",()=>{r.quantities[i]=inp.valueAsNumber;manualQuantity=true;$("mepQuantityMode").value="manual"});cell.append(inp);tr.append(cell)}
    const rateCell=element("td"),rateInput=element("input");rateInput.type="number";rateInput.min=".01";rateInput.max="100000000";rateInput.step=".01";rateInput.value=r.rate??"";rateInput.placeholder="Quote needed";rateInput.className="mep-rate";rateInput.dataset.item=item.id;rateInput.setAttribute("aria-label",item.label+" price per "+item.unit);rateInput.addEventListener("input",()=>{r.rate=rateInput.value===""?null:rateInput.valueAsNumber;r.manual=true;r.source={kind:"Manual project rate",detail:"User edited; verify with supplier"};paintSource(item)});const small=element("small","","mep-small mep-source");small.id="mep-source-"+item.id;rateCell.append(rateInput,small);tr.append(rateCell);const amt=element("td","—","mep-amount");amt.id="mep-amount-"+item.id;tr.append(amt);tbody.append(tr);paintSource(item);
   }
  }
  lastN=n;
 }
 function paintSource(item){const el=$("mep-source-"+item.id);if(!el)return;const ref=state[item.id].source;if(!ref){el.textContent="Quote needed";return}el.textContent=refText(ref);if(ref.url){const a=element("a"," Source ↗");a.href=ref.url;a.target="_blank";a.rel="noopener";el.append(a)}}
 function paintRows(){for(const item of D.items){const r=state[item.id];for(const e of document.querySelectorAll('.mep-qty[data-item="'+item.id+'"]'))if(document.activeElement!==e)e.value=Number.isFinite(r.quantities[Number(e.dataset.floor)])?r.quantities[Number(e.dataset.floor)]:"";const input=document.querySelector('.mep-rate[data-item="'+item.id+'"]');if(input&&document.activeElement!==input)input.value=r.rate??"";paintSource(item);const a=$("mep-amount-"+item.id),qty=r.quantities.reduce((v,n)=>v+n,0);if(a)a.textContent=qty===0?"—":r.rate===null?"Quote needed":Number.isFinite(qty*r.rate)?fmt(qty*r.rate):"—"}}
 function sync(){
  if(!initialized)return;
  const enabled=$("mepMode").value==="detail",scope=$("scope").value,city=$("city").value,n=areas().length;
  $("mepDetails").hidden=!enabled;
  // Disabled inputs do not interfere with legacy allowance validation.
  $("mepDetails").querySelectorAll("input,select,button").forEach(e=>e.disabled=!enabled);
  $("mepWireNotice").textContent=scope==="complete"?"Wiring will be included in Complete house cost.":"Wire prices are shown for planning; wiring is not included in the grey-structure budget.";
  if($("allowance_roughPlumbing")){$("allowance_roughPlumbing").disabled=enabled;$("allowance_roughPlumbing").closest("label").hidden=enabled}
  if(n!==lastN){fillState(n);if(!manualQuantity)for(const item of D.items)state[item.id].quantities=areas().map(a=>D.sample(a,item.id));render()}
  if(currentBrand("wire")!==lastWire){refresh(true,"wire");lastWire=currentBrand("wire")}if(currentBrand("pipe")!==lastPipe){refresh(true,"pipe");lastPipe=currentBrand("pipe")}
  if(city!==lastCity){for(const item of D.items)applyReference(item,true);lastCity=city}
  if(!manualQuantity)for(const item of D.items)state[item.id].quantities=areas().map(a=>D.sample(a,item.id));
  paintRows();
 }
 function refresh(force=false,group=null){for(const item of D.items)if(!group||item.group===group)applyReference(item,force);paintRows()}
 function init(saved,legacy,callback){if(initialized)return;onUpdate=callback;option($("mepWireBrand"),D.brands.wire);option($("mepPipeBrand"),D.brands.pipe);
  $("mepWireBrand").value=saved?.wireBrand||"Eagle";$("mepPipeBrand").value=saved?.pipeBrand||"API";
  $("mepMode").value=legacy||saved?.enabled===false?"allowance":"detail";manualQuantity=saved?.quantityMode==="manual";$("mepQuantityMode").value=manualQuantity?"manual":"sample";
  lastCity=$("city").value;lastWire=currentBrand("wire");lastPipe=currentBrand("pipe");fillState(areas().length,saved);render();initialized=true;
  const elect=$("allowance_electrical"),label=elect.closest("label"),labelText=label.firstChild;
  function modeLabel(change){const detail=$("mepMode").value==="detail";if(change){if(detail&&Number(elect.value)===300)elect.value=120;if(!detail&&Number(elect.value)===120)elect.value=300}
   labelText.textContent=detail?"Switches, breakers, sockets & other electrical fittings (excludes wire) (Rs./sq.ft)":"Wiring, switches & electrical fittings (Rs./sq.ft)"}
  modeLabel(!saved&&!legacy);
  $("mepMode").addEventListener("change",()=>{modeLabel(true);sync()});
  $("mepQuantityMode").addEventListener("change",()=>{manualQuantity=$("mepQuantityMode").value==="manual";sync()});
  $("mepWireBrand").addEventListener("change",()=>refresh(true,"wire"));$("mepPipeBrand").addEventListener("change",()=>refresh(true,"pipe"));
  $("mepRefresh").addEventListener("click",()=>{refresh(true);sync();onUpdate();window.BuildCalcMEPRefresh?.()});
  window.addEventListener("buildcalc:mep-rates",()=>{refresh(false);onUpdate()});
  sync();
 }
 function read(){
  if(!initialized||$("mepMode").value!=="detail")return {enabled:false};
  return {enabled:true,quantityMode:manualQuantity?"manual":"sample",wireBrand:currentBrand("wire"),pipeBrand:currentBrand("pipe"),lines:D.items.map(item=>({id:item.id,brand:currentBrand(item.group),rate:state[item.id].rate,source:state[item.id].source,quantities:state[item.id].quantities.slice()}))};
 }
 function results(r){const target=$("mepResult");if(!r?.mep?.enabled){target.hidden=true;return}target.hidden=false;$("mepWireTotal").textContent=fmt(r.mep.wire);$("mepPipeTotal").textContent=fmt(r.mep.pipe);
  const tbody=$("mepResultRows");tbody.replaceChildren();
  for(const l of r.mep.lines.filter(l=>l.qty>0)){const tr=element("tr");for(const v of [l.brand+" · "+l.label,l.qty+" "+l.unit+(l.qty!==1?"s":""),l.rate===null?"Quote needed":fmt(l.rate),l.included?l.rate===null?"Unpriced":fmt(l.total):"Not in selected scope",l.source?.kind||"Manual"])tr.append(element("td",v));tbody.append(tr)}
  const floors=$("mepFloorRows");floors.replaceChildren();r.floors.forEach((f,i)=>{const tr=element("tr");for(const v of [f.name,fmt(f.plumbingCost),r.mode==="complete"?fmt(f.wiringCost):"Not included"])tr.append(element("td",v));floors.append(tr)})
 }
 window.MepUI={init,sync,read,results,refresh};
})();
