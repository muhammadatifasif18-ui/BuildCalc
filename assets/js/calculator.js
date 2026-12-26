/* BuildCalc: preliminary quantity calculations, using feet and inches. */
const $ = id => document.getElementById(id);
const storageKey = "buildcalc.projects.v1";
const numericFields = ["length","width","height","thickness","rooms","doors","doorW","doorH","windows","windowW","windowH","brickL","brickW","brickH","joint","ratio","mWaste","tWaste","coverage","coats","pWaste"];
const checks = ["masonry","flooring","painting"];
const materials = [
    {key:"bricks",name:"Bricks",unit:"pcs"},
    {key:"cement",name:"Cement (50 kg)",unit:"bags"},
    {key:"sand",name:"Sand",unit:"CFT"},
    {key:"tiles",name:"Floor tiles",unit:"sq.ft"},
    {key:"paint",name:"Interior wall paint",unit:"L"}
];
const fmt = n => Number(n).toLocaleString("en-PK",{maximumFractionDigits:2});
const money = n => "Rs. "+Number(n).toLocaleString("en-PK",{maximumFractionDigits:2,minimumFractionDigits:2});
const ceil2 = n => Math.ceil(n*100-1e-9)/100;
let rates = {};
let rateContext = {city:"Sialkot",brand:"PBS reference (unbranded)",grade:"Awwal (First class)",notes:""};
let result = null;
let estimateId = new URLSearchParams(location.search).get("project");
let savedProject = null;
function readProjects() {
    const list = JSON.parse(localStorage.getItem(storageKey)||"[]");
    return Array.isArray(list) ? list : [];
}
function readInput() {
    const data = {};
    for (const k of numericFields) data[k] = $(k).valueAsNumber ?? Number($(k).value);
    data.thickness = Number($("thickness").value);
    for (const k of checks) data[k] = $(k).checked;
    return data;
}
// Pure calculation; can also be tested without DOM.
function calculate(d) {
    const {length:l,width:w,height:h,rooms:n}=d, t=d.thickness/12;
    if (numericFields.some(k=>!Number.isFinite(d[k])) || l<=0||w<=0||h<=0||t<=0||n<1||!Number.isInteger(n)||d.coverage<=0||d.ratio<=0||d.brickL<=0||d.brickW<=0||d.brickH<=0||d.joint<=0||d.coats<1) throw Error("Enter valid positive dimensions and assumptions.");
    if ((d.doors && (d.doorH>h||d.doorW>Math.max(l,w))) || (d.windows && (d.windowH>h||d.windowW>Math.max(l,w)))) throw Error("Each opening must fit within a room wall.");
    const openingOne=d.doors*d.doorW*d.doorH + d.windows*d.windowW*d.windowH;
    const insideWall=2*(l+w)*h;
    if (openingOne>=insideWall) throw Error("Combined door and window area must be smaller than the wall area.");
    if (!d.masonry&&!d.flooring&&!d.painting) throw Error("Select at least one material category.");
    const floor=l*w*n, openings=openingOne*n, wallArea=(insideWall-openingOne)*n;
    // Exact rectangular wall ring (outer - inner) less full-depth openings.
    const volume=(((l+2*t)*(w+2*t)-l*w)*h-openingOne*t)*n;
    const brickVol=d.brickL*d.brickW*d.brickH/1728;
    const moduleVol=(d.brickL+d.joint)*(d.brickW+d.joint)*(d.brickH+d.joint)/1728;
    const theoreticalBricks=volume/moduleVol;
    const mortarWet=Math.max(0,volume-theoreticalBricks*brickVol);
    const mortarDry=mortarWet*1.33*(1+d.mWaste/100);
    const q={};
    if(d.masonry) { q.bricks=Math.ceil(theoreticalBricks*(1+d.mWaste/100)); q.cement=Math.ceil(mortarDry/(1+d.ratio)/1.23); q.sand=ceil2(mortarDry*d.ratio/(1+d.ratio)); }
    if(d.flooring) q.tiles=ceil2(floor*(1+d.tWaste/100));
    if(d.painting) q.paint=ceil2(wallArea*d.coats/d.coverage*(1+d.pWaste/100));
    return {floor,openings,wallArea,volume,q};
}
function drawPlan(d,r) {
    const c=$("plan"), ctx=c.getContext("2d"), W=c.width,H=c.height;
    ctx.fillStyle="#eff5f7";ctx.fillRect(0,0,W,H);
    ctx.strokeStyle="#dbe8ec"; ctx.lineWidth=1;
    for(let x=0;x<W;x+=20){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,H);ctx.stroke()}
    for(let y=0;y<H;y+=20){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(W,y);ctx.stroke()}
    ctx.textAlign="center";ctx.textBaseline="middle";
    if(!r){ctx.fillStyle="#bbb";ctx.font="18px Arial";ctx.fillText("Enter valid room dimensions",W/2,H/2);return;}
    const s=Math.min(405/d.length,255/d.width), bw=d.length*s,bh=d.width*s,x=(W-bw)/2,y=(H-bh)/2;
    const t=Math.max(3,Math.min(18,d.thickness/12*s));
    ctx.fillStyle="#c5e3db";ctx.fillRect(x-t,y-t,bw+2*t,bh+2*t);
    ctx.fillStyle="#f8fbfc";ctx.fillRect(x,y,bw,bh);
    ctx.strokeStyle="#087f73";ctx.lineWidth=2;ctx.strokeRect(x-t,y-t,bw+2*t,bh+2*t);
    ctx.strokeStyle="#6fa99e";ctx.strokeRect(x,y,bw,bh);
    ctx.strokeStyle="#75949e";ctx.beginPath();ctx.moveTo(x,y-t-22);ctx.lineTo(x+bw,y-t-22);ctx.moveTo(x,y-t-28);ctx.lineTo(x,y-t-16);ctx.moveTo(x+bw,y-t-28);ctx.lineTo(x+bw,y-t-16);ctx.stroke();
    ctx.fillStyle="#15364b";ctx.font="bold 17px Arial";ctx.fillText(fmt(d.length)+" ft",W/2,y-t-35);
    ctx.beginPath();ctx.moveTo(x+bw+t+22,y);ctx.lineTo(x+bw+t+22,y+bh);ctx.moveTo(x+bw+t+16,y);ctx.lineTo(x+bw+t+28,y);ctx.moveTo(x+bw+t+16,y+bh);ctx.lineTo(x+bw+t+28,y+bh);ctx.stroke();
    ctx.save();ctx.translate(x+bw+t+39,H/2);ctx.rotate(Math.PI/2);ctx.fillText(fmt(d.width)+" ft",0,0);ctx.restore();
    if(bh>45&&bw>90){ctx.fillStyle="#15364b";ctx.font="bold 18px Arial";ctx.fillText("ROOM",W/2,H/2-13);ctx.fillStyle="#087f73";ctx.font="16px Arial";ctx.fillText(fmt(d.length*d.width)+" sq.ft",W/2,H/2+13);}
    ctx.fillStyle="#536675";ctx.font="13px Arial";ctx.fillText("TOP VIEW  •  "+d.rooms+" identical room"+(d.rooms===1?"":"s"),W/2,H-15);
}
function buildRows() {
    $("materialRows").replaceChildren();
    for(const m of materials) {
        const tr=document.createElement("tr");tr.id="row-"+m.key;
        for(const value of [m.name,"—",m.unit]){const td=document.createElement("td"); td.textContent=value;tr.append(td)}
        const rateCell=document.createElement("td"),input=document.createElement("input");
        input.type="number";input.min="0";input.step="0.01";input.placeholder="Enter rate";input.id="rate-"+m.key;input.setAttribute("aria-label",m.name+" unit price in PKR");input.value=rates[m.key]??"";
        input.addEventListener("input",()=>{rates[m.key]=input.value;if(m.key==="cement"||m.key==="bricks"){rateContext.notes="Cement or brick rate manually edited. Verify supplier quote before purchase."; $("rateProvenance").textContent=rateContext.notes;}updateCosts()});
        rateCell.append(input);tr.append(rateCell);
        const amount=document.createElement("td");amount.textContent="—";tr.append(amount);$("materialRows").append(tr);
    }
}
function costData() {
    if(!result)return null;
    let material=0, missing=false;
    for(const m of materials) {
        if(!(m.key in result.q))continue;
        const rate=rates[m.key];
        const num=Number(rate);
        if(rate==null||rate===""||!Number.isFinite(num)||num<0){missing=true;continue;}
        material+=result.q[m.key]*num;
    }
    const labor=Number($("labor").value||0);
    if(missing||!Number.isFinite(labor)||labor<0)return null;
    return {material, labor, total:material+labor};
}
function updateCosts(){
    for(const m of materials){
        const tr=$("row-"+m.key);
        const rate=rates[m.key], n=Number(rate);
        tr.lastElementChild.textContent=result&&m.key in result.q&&rate!==undefined&&rate!==""&&Number.isFinite(n)&&n>=0?money(result.q[m.key]*n):"—";
    }
    const cost=costData();
    $("materialCost").textContent=cost?money(cost.material):"—";
    $("grandTotal").textContent=cost?money(cost.total):"—";
    $("rateMessage").textContent=cost?"Total for the selected materials only.":"Enter valid rates for every selected material to see a complete total.";
}
function update(){
    const d=readInput();
    try{
        if(numericFields.some(k=>!$(k).checkValidity()))throw Error("Check all measurements and assumptions — use values within the indicated limits.");
        result=calculate(d);$("error").textContent="";
    }catch(e){result=null;$("error").textContent=e.message;}
    drawPlan(d,result);
    for(const [id,key,unit] of [["floorArea","floor","sq.ft"],["wallArea","wallArea","sq.ft"],["openingArea","openings","sq.ft"],["wallVolume","volume","CFT"]])$(id).textContent=result?fmt(result[key])+" "+unit:"—";
    $("plan").setAttribute("aria-label",result?d.length+" by "+d.width+" feet room, "+fmt(d.length*d.width)+" square feet":"Invalid room dimensions");
    $("quickResults").replaceChildren();
    for(const m of materials){
        const tr=$("row-"+m.key), visible=result&&m.key in result.q;
        tr.hidden=!visible;
        $("rate-"+m.key).disabled=!visible;
        tr.children[1].textContent=visible?fmt(result.q[m.key]):"—";
        if(visible){const row=document.createElement("div");row.className="quick-line";const label=document.createElement("span"),value=document.createElement("strong");label.textContent=m.name;value.textContent=fmt(result.q[m.key])+" "+m.unit;row.append(label,value);$("quickResults").append(row);}
    }
    $("saveEstimate").disabled=!result;$("printEstimate").disabled=!result;
    updateCosts();
}
function loadProject(){
    if(!estimateId)return;
    try{savedProject=readProjects().find(p=>p.id===estimateId)||null;}catch(e){return}
    if(!savedProject){estimateId=null;return}
    $("projectName").value=savedProject.name||"";
    const saved=savedProject.estimate;
    if(saved){
        numericFields.forEach(k=>{if(saved.inputs&&saved.inputs[k]!==undefined)$(k).value=saved.inputs[k]});
        checks.forEach(k=>{if(saved.inputs&&typeof saved.inputs[k]==="boolean")$(k).checked=saved.inputs[k]});
        rates=saved.rates||{};rateContext={...rateContext,...saved.rateContext};$("labor").value=saved.labor||"";
    }
}
loadProject();buildRows();update();
const rateData=BuildCalcRates, params=new URLSearchParams(location.search);
function addOption(select,value){const o=document.createElement("option");o.value=value;o.textContent=value;select.append(o);}
for(const city of Object.keys(rateData.cities))addOption($("calcCity"),city);
addOption($("calcBrand"),"PBS reference (unbranded)");
for(const brand of rateData.brands)addOption($("calcBrand"),brand.name);
for(const grade of rateData.grades)addOption($("calcGrade"),grade);
function setContext(){ $("calcCity").value=rateContext.city; $("calcBrand").value=rateContext.brand; $("calcGrade").value=rateContext.grade; if(rateContext.notes)$("rateProvenance").textContent=rateContext.notes; }
setContext();
function applySelectedRates(){
    const city=$("calcCity").value, brand=$("calcBrand").value, grade=$("calcGrade").value, quotes=readLocalQuotes();
    const cement=quotes.find(q=>q.type==="cement"&&q.item===brand&&q.city===city);
    const brick=quotes.find(q=>q.type==="bricks"&&q.item===grade&&q.city===city);
    const notes=[];
    if(brand==="PBS reference (unbranded)"){rates.cement=String(rateData.cities[city]);notes.push("Cement: PBS survey "+rateData.date+" (not a dealer quote).");}
    else if(cement){rates.cement=String(cement.rate);notes.push("Cement: local quote "+cement.date+" · "+cement.supplier+".");}
    else{rates.cement="";notes.push("Cement: no verified brand quote; enter local rate.");}
    if(brick){rates.bricks=String(brick.rate);notes.push("Bricks: local quote "+brick.date+" · "+brick.supplier+".");}
    else{rates.bricks="";notes.push("Bricks: no verified grade quote; enter supplier rate.");}
    rateContext={city,brand,grade,notes:notes.join(" ")};
    $("rate-cement").value=rates.cement;$("rate-bricks").value=rates.bricks;$("rateProvenance").textContent=rateContext.notes;
    updateCosts();
}
$("applyRates").addEventListener("click",applySelectedRates);
for(const id of ["calcCity","calcBrand","calcGrade"])$(id).addEventListener("change",()=>{$("rateProvenance").textContent="Selection changed. Click Apply selected rates to replace cement and brick prices.";});
if(!estimateId&&params.get("reference")==="1"&&rateData.cities[params.get("city")]){$("calcCity").value=params.get("city");applySelectedRates();}
if(!estimateId&&params.get("quote")){const q=readLocalQuotes().find(q=>q.id===params.get("quote"));if(q){$("calcCity").value=q.city;if(q.type==="cement")$("calcBrand").value=q.item;else $("calcGrade").value=q.item;applySelectedRates();rates[q.type]=String(q.rate);$("rate-"+q.type).value=q.rate;rateContext.notes="Selected local quote: "+q.item+" · "+q.supplier+" · "+q.date+". Other applied rates: see selected city/brand/grade; verify before buying.";$("rateProvenance").textContent=rateContext.notes;updateCosts();}}

$("calcForm").addEventListener("input",e=>{if(e.target.id==="labor"){updateCosts();return}if(!e.target.id.startsWith("rate-"))update()});
$("calcForm").addEventListener("submit",e=>{e.preventDefault();update();if(result)$("estimate").scrollIntoView({behavior:"smooth"})});
$("reset").addEventListener("click",()=>{if(!confirm("Reset all measurements and rates? Your saved projects will not be deleted."))return;$("calcForm").reset();estimateId=null;savedProject=null;rates={};rateContext={city:"Sialkot",brand:"PBS reference (unbranded)",grade:"Awwal (First class)",notes:""};setContext();$("rateProvenance").textContent="Rates are editable. A PBS reference is not a brand-specific selling price.";buildRows();$("saveMessage").textContent="";history.replaceState(null,"",location.pathname);update()});
$("printEstimate").addEventListener("click",()=>{if(result)window.print()});
$("saveEstimate").addEventListener("click",()=>{
    if(!result)return;
    try{
        const list=readProjects();
        const id=estimateId||(globalThis.crypto&&crypto.randomUUID?crypto.randomUUID():Date.now()+"-"+Math.random().toString(36).slice(2));
        const old=list.find(p=>p.id===id)||savedProject;
        const now=new Date().toISOString();
        const record={...old,id,name:$("projectName").value.trim()||"Room estimate",type:old?.type||"Single room",location:old?.location||"",createdAt:old?.createdAt||now,updatedAt:now,status:"Estimated",estimate:{inputs:readInput(),rates:{...rates},rateContext:{...rateContext},labor:$("labor").value,quantities:result.q,cost:costData()}};
        localStorage.setItem(storageKey,JSON.stringify([record,...list.filter(p=>p.id!==id)]));
        estimateId=id;savedProject=record;history.replaceState(null,"",location.pathname+"?project="+encodeURIComponent(id));
        $("saveMessage").textContent="Estimate saved in this browser. Open My Projects to view it again.";
    }catch(e){$("saveMessage").textContent="Unable to save. Check browser storage settings.";}
});
