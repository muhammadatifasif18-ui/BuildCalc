const $=id=>document.getElementById(id),data=BuildCalcRates;
const fmt=n=>"Rs. "+Number(n).toLocaleString("en-PK",{maximumFractionDigits:2});
const option=(s,v)=>{const o=document.createElement("option");o.textContent=v;o.value=v;s.append(o);};
for(const c of data.locations){option($("rateCity"),c);option($("quoteCity"),c)}
$("rateCity").value="Sialkot";$("quoteCity").value="Sialkot";
const today=new Date().toLocaleDateString("en-CA");const localDate=new Date();$("quoteDate").value=localDate.getFullYear()+"-"+String(localDate.getMonth()+1).padStart(2,"0")+"-"+String(localDate.getDate()).padStart(2,"0");$("quoteDate").max=$("quoteDate").value;
function updateCity(){const city=$("rateCity").value;$("cityRate").textContent=data.cities[city]?fmt(data.cities[city]):"Quote needed";$("pbsDate").textContent=data.date;$("pbsSource").href=data.source;$("previousDate").textContent=data.previousDate;$("nationalDate").textContent=data.date;$("previousNational").textContent=data.previousNational==null?"—":fmt(data.previousNational);$("national").textContent=data.national==null?"—":fmt(data.national);$("useCityRate").href="calculator.html?city="+encodeURIComponent(city)+"&reference=1";$("quoteCity").value=city;render()}
$("rateCity").addEventListener("change",updateCity);
const age=Math.floor((Date.now()-Date.parse(data.date))/86400000);
$("freshness").textContent=age>7?"Archived snapshot, not a current quote. Check the newer release before purchasing.":"Official survey reference. Not a firm dealer quote.";
function items(){const type=$("quoteType").value;$("quoteItem").replaceChildren();(type==="cement"?["PBS",...Object.keys(data.market.cement)]:type==="bricks"?data.grades:type==="sand"?data.market.sandTypes:type==="crush"?data.market.crushTypes:BuildCalcSteel.products.map(BuildCalcSteel.label)).forEach(v=>option($("quoteItem"),v));$("capacityWrap").hidden=!["sand","crush"].includes(type)}
$("quoteType").addEventListener("change",items);items();
function el(tag,cls,value){const e=document.createElement(tag);if(cls)e.className=cls;if(value!==undefined)e.textContent=value;return e}
function renderAggregates(){
 const grid=$("aggregateGrid"),city=$("rateCity").value,size=$("trolleySize").valueAsNumber,M=data.market;
 grid.replaceChildren();
 const general=M.cityGeneral?.[city],steel=el("article","grade"),q=readLocalQuotes().find(q=>q.city===city&&q.type==="steel"&&(q.item==="Grade 60"||q.item===BuildCalcSteel.label(BuildCalcSteel.byId.city)));
 if(general){steel.append(el("p","",city+" general steel reference · "+general.date+" · not grade-specific"));const a=el("a","text-link","City reference ↗");a.href=general.source;a.target="_blank";a.rel="noopener";steel.append(a)}
 steel.append(el("h3","","Steel / saria — general city benchmark"),el("strong","",q?fmt(q.rate)+" / kg":general?fmt(general.steel)+" / kg":"City quote needed"),el("p","","National reference "+fmt(M.steel[0])+"–"+M.steel[1]+" / kg · "+M.materialsDate));grid.append(steel);
 for(const type of ["sand","crush"])for(const item of M[type+"Types"]){
  const card=el("article","grade"),quote=aggregateQuote(city,type,item,size);
  card.append(el("h3","",item+" "+type),el("strong","",quote?fmt(quote.rate)+" / trolley":"City quote needed"));
  let ref=M.aggregateReferences.find(r=>r.type===type&&r.item===item&&r.city===city)||M.aggregateReferences.find(r=>r.type===type&&r.item===item&&!r.city);
  if(item==="General city benchmark"&&general)ref={range:[general[type+"Cft"],general[type+"Cft"]],date:general.date,scope:city+" generic market benchmark (not origin-specific)",source:general.source};
  if(type==="sand"&&item==="Chenab")ref={range:M.sand,date:M.materialsDate,scope:"National dealer reference",source:M.materialsSource};
  if(type==="crush"&&item==="Sargodha")ref={range:M.crush,date:M.materialsDate,scope:"National dealer reference",source:M.materialsSource};
  if(ref&&Number.isFinite(size)&&size>=1&&size<=10000){card.append(el("p","",fmt(ref.range[0]*size)+"–"+fmt(ref.range[1]*size)+" / "+size+" CFT trolley · "+ref.scope+" · "+ref.date+" · converted, excludes any unquoted delivery charges"));const a=el("a","text-link","Source ↗");a.href=ref.source;a.target="_blank";a.rel="noopener";card.append(a)}
  else card.append(el("p","","No confirmed published type-specific quote."));
  if(quote)card.append(el("p","",quote.supplier+" · "+quote.date+" · user quote"));
  const a=el("a","text-link","Add local quote →");a.href="#quotes";a.addEventListener("click",()=>{$("quoteType").value=type;items();$("quoteItem").value=item;if(Number.isFinite(size)&&size>=1&&size<=10000)$("quoteCapacity").value=size;$("quoteCity").value=city;});card.append(a);grid.append(card);
 }
}
$("trolleySize").addEventListener("input",renderAggregates);
$("checkRates").addEventListener("click",()=>window.BuildCalcRefresh?.());
window.addEventListener("buildcalc:rates",updateCity);

for(const c of data.locations)option($("steelCatalogCity"),c);
option($("steelCatalogBrand"),"All brands");
for(const b of BuildCalcSteel.brands)option($("steelCatalogBrand"),b);
$("steelCatalogCity").addEventListener("change",()=>{$("rateCity").value=$("steelCatalogCity").value;updateCity()});
$("steelCatalogBrand").addEventListener("change",renderSteelCatalog);
$("steelCheck").addEventListener("click",()=>window.BuildCalcSteelRefresh?.());
window.addEventListener("buildcalc:steel-rates",renderSteelCatalog);
function renderSteelCatalog(){
 const city=$("rateCity").value,brand=$("steelCatalogBrand").value,body=$("steelCatalogRows"),quotes=readLocalQuotes();
 $("steelCatalogCity").value=city;body.replaceChildren();
 for(const p of BuildCalcSteel.products.filter(p=>brand==="All brands"||p.brand===brand)){
  const ref=BuildCalcSteel.reference(p.id,city,quotes,data.market.cityGeneral),tr=el("tr"),name=el("td"),src=el("td"),actions=el("td");
  name.append(el("strong","",p.brand),el("p","rate-note",p.spec));
  src.append(el("strong","",ref.kind),el("p","rate-note",(ref.date||"No verified rate")+" · "+ref.detail));
  if(ref.url){const a=el("a","text-link","Price source ↗");a.href=ref.url;a.target="_blank";a.rel="noopener";src.append(a)}
  if(p.manufacturer&&p.manufacturer!==ref.url){const a=el("a","text-link"," Manufacturer ↗");a.href=p.manufacturer;a.target="_blank";a.rel="noopener";src.append(a)}
  const use=el("a","text-link","Use in calculator →");use.href="calculator.html?city="+encodeURIComponent(city)+"&steel="+encodeURIComponent(p.id)+"#steelSection";
  const quote=el("a","text-link","Add local quote →");quote.href="#quotes";quote.addEventListener("click",()=>{$("quoteType").value="steel";items();$("quoteItem").value=BuildCalcSteel.label(p);$("quoteCity").value=city;});
  actions.append(use,el("p",""),quote);
  tr.append(name,el("td","",ref.rate?fmt(ref.rate):"Quote needed"),el("td","",ref.rate?fmt(ref.rate*1000):"—"),src,actions);body.append(tr);
 }
}
function render(){
 const city=$("rateCity").value,quotes=readLocalQuotes();
 renderAggregates();renderSteelCatalog();
 $("brandGrid").replaceChildren();$("gradeGrid").replaceChildren();$("quoteList").replaceChildren();
 for(const [name,range] of Object.entries(data.market.cement)){const c=el("article","manufacturer");c.append(el("h3","",name));const q=quotes.find(x=>x.city===city&&x.type==="cement"&&x.item===name);c.append(el("strong","price-range",fmt(range[0])+"–"+Number(range[1]).toLocaleString("en-PK")),el("p","","National dealer range / 50 kg · 23 Dec 2026 (not city quote)"));
 if(q)c.append(el("p","","Your local quote: "+fmt(q.rate)+" · "+q.date));
 const a=el("a","","Use in estimate →");a.href="calculator.html?city="+encodeURIComponent(city)+"&brand="+encodeURIComponent(name);c.append(a);$("brandGrid").append(c)}
 for(const g of data.grades){const c=el("article","grade"),i=data.grades.indexOf(g);c.append(el("h3","",g));const q=quotes.find(x=>x.city===city&&x.type==="bricks"&&x.item===g);const range=data.market.brickCity[city]?.[i];
 if(i===2){c.append(el("strong","",q?fmt(q.rate)+" / piece":"Supplier quote needed"),el("p","",range?"C-class/Khingar proxy: "+fmt(range[0])+"–"+range[1]+" / piece · December 2026. Not a confirmed Soem quote.":"No confirmed third-class price."));}
 else {c.append(el("strong","",range?fmt(range[0])+"–"+range[1]+" / piece":"Quote needed"),el("p","",range?fmt(range[0]*1000)+"–"+(range[1]*1000).toLocaleString("en-PK")+" / 1,000 · "+(data.market.brickCity[city]?city+" · Dec 2026":"Dealer list · 25 Dec 2026"):"No reference"));}
 if(q)c.append(el("p","","Local quote: "+fmt(q.rate)+" · "+q.date));
 const a=el("a","text-link","Use in estimate →");a.href="calculator.html?city="+encodeURIComponent(city)+"&grade="+encodeURIComponent(g);c.append(a);$("gradeGrid").append(c)}
 if(!quotes.length){$("quoteList").append(el("p","rate-note","No local quotes saved yet."));return}
 for(const q of quotes){const row=el("div","quote-row"),info=el("div");info.append(el("strong","",q.item+" · "+q.city),el("small","",q.supplier+" · "+q.date+(q.capacity?" · "+q.capacity+" CFT / trolley":"")+" · User-entered"));const actions=el("div","quote-actions"),a=el("a","","Use");a.href="calculator.html?quote="+encodeURIComponent(q.id);const b=el("button","","Delete");b.type="button";b.addEventListener("click",()=>{try{localStorage.setItem(data.quoteKey,JSON.stringify(readLocalQuotes().filter(x=>x.id!==q.id)));render()}catch{$("quoteStatus").textContent="Unable to delete quote."}});actions.append(el("b","",fmt(q.rate)),a,b);row.append(info,actions);$("quoteList").append(row)}
}
$("quoteForm").addEventListener("submit",e=>{e.preventDefault();const rate=Number($("quoteRate").value),supplier=$("quoteSupplier").value.trim();if(!Number.isFinite(rate)||rate<=0||!supplier||(["sand","crush"].includes($("quoteType").value)&&!$("quoteCapacity").checkValidity()))return;const q={id:Date.now()+"-"+Math.random().toString(36).slice(2),city:$("quoteCity").value,type:$("quoteType").value,item:$("quoteItem").value,rate,date:$("quoteDate").value,capacity:["sand","crush"].includes($("quoteType").value)?Number($("quoteCapacity").value):undefined,supplier};try{localStorage.setItem(data.quoteKey,JSON.stringify([q,...readLocalQuotes()]));$("rateCity").value=q.city;updateCity();$("quoteStatus").textContent="Local supplier quote saved."; $("quoteRate").value=""}catch{$("quoteStatus").textContent="Could not save quote. Check browser storage."}});
updateCity();
