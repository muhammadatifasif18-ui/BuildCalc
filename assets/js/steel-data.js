/* Dated steel price references: price selection is not a structural specification. */
(function(root){
 const official={islamabad:"https://islamabadsteel.com/",supreme:"https://mughalsteel.com.pk/supreme/",ittehad:"https://ittehad.com.pk/"};
 const dealer="https://renobild.com/guides/saria-rate-today-pakistan/",bulk="https://www.urdupoint.com/business/steel-bar-price/mughal-supreme-steel-grade-72.html",capital="https://bajriwaly.com/saria-steel-rate-today-pakistan/";
 const products=[];
 const add=(id,brand,spec,rate,date,kind,url,detail,manufacturer)=>products.push({id,brand,spec,rate,date,kind,url,detail,manufacturer});
 add("city","General city benchmark","Grade / size not specified",null,null,"City reference",null,"Not brand or grade specific.");
 for(const [key,brand,a,b] of [["mughal","Mughal Steel",260,262],["amreli","Amreli Steels",259,261],["ittefaq","Ittefaq Steel",261,263],["agha","Agha Steel",261,263],["af","AF Steel",258,260],["mehboob","Mehboob Steel",258,260],["moiz","Moiz Steel",255,257],["union","Union Steel",255,257],["naveena","Naveena Steel",252,254]]){
  for(const [g,v] of [[40,a],[60,b]])add(key+"-"+g+"-12",brand,"Grade "+g+" · 12 mm (4 sutar)",v,"2026-12-25","National dealer reference",dealer,"12 mm national dealer benchmark; delivery and local quote may differ.");
 }
 add("ff-60-12","FF Steel","Grade 60 · 12 mm (4 sutar)",263,"2026-12-25","National dealer reference",dealer,"12 mm national dealer benchmark; delivery and local quote may differ.","https://www.ff.com.pk/rate");
 add("supreme-72","Mughal Supreme","Grade 72 · size confirm",286,"2026-12-26","Published bulk reference",bulk,"Published company/bulk rate reported by UrduPoint; not direct manufacturer price; confirm size, order minimum and delivery.",official.supreme);
 add("islamabad-60-12","Islamabad Supreme / Capital","Grade 60 · 12 mm (4 sutar)",243,"2026-12-25","Dealer reference (Capital Steel)",capital,"Listed as Islamabad Capital Steel; confirm exact Islamabad Supreme product, mill and delivery.",official.islamabad);
 add("islamabad-40","Islamabad Supreme / Capital","Grade 40 · size confirm",null,null,"Quote required",official.islamabad,"Manufacturer confirms Grade 40 product; no matching public price verified.",official.islamabad);
 for(const [size,prices] of [[10,[240,242,244]],[12,[238,240,242]],[16,[238,240,242]],[20,[238,240,242]],[22,[238,240,242]],[25,[238,241,243]]])for(const [i,g] of [40,60,80].entries())add("ittehad-"+g+"-"+size,"Ittehad Steel","Grade "+g+" · "+size+" mm",prices[i],"2026-12-26","Official manufacturer table",official.ittehad,"Manufacturer table observed 26 Dec 2026; no effective date stated; confirm delivered rate.",official.ittehad);
 add("other","Other / local supplier","Enter approved product details in quote",null,null,"Quote required",null,"Enter your supplier rate and confirm grade/size.");
 const byId=Object.fromEntries(products.map(p=>[p.id,p])),brands=[...new Set(products.map(p=>p.brand))],live={};
 const label=p=>p.brand+" — "+p.spec;
 function reference(id,city,quotes=[],cityGeneral={}){
  const p=byId[id]||byId.city;
  const q=quotes.find(q=>q.type==="steel"&&q.city===city&&(q.item===label(p)||(p.id==="city"&&q.item==="Grade 60"))&&Number.isFinite(q.rate)&&q.rate>0);
  if(q)return {...p,rate:q.rate,date:q.date,kind:"Local supplier quote",detail:q.supplier+" · "+city,url:null};
  if(p.id==="city"){const c=cityGeneral[city];return {...p,rate:c?.steel??null,date:c?.date??null,url:c?.source??null,detail:c?"General "+city+" market reference; not brand/grade-specific.":"No city benchmark; enter supplier quote."}}
  return {...p,...live[p.id]};
 }
 function applyLive(data){for(const [id,v] of Object.entries(data||{}))if(byId[id]?.brand==="Ittehad Steel"&&Number.isFinite(v.rate)&&v.rate>=100&&v.rate<=600&&/^\d{4}-\d{2}-\d{2}$/.test(v.date)&&v.date>="2026-12-26")live[id]={rate:v.rate,date:v.date,kind:"Official manufacturer table",detail:"Official Ittehad table checked "+v.date+"; no effective date stated; confirm delivered rate.",url:official.ittehad}}
 root.BuildCalcSteel={products,byId,brands,label,reference,applyLive};
})(typeof window!=="undefined"?window:globalThis);
