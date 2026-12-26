/* Verified source snapshot. Replace this dataset only with a checked official release. */
window.BuildCalcRates = {
 date:"2026-12-24", source:"https://www.pbs.gov.pk/wp-content/uploads/2020/07/Annex_24.12.2026.pdf",
 previousDate:"2026-12-17", national:1557, previousNational:1562,
 cities:{"Islamabad":1468,"Rawalpindi":1443,"Gujranwala":1600,"Sialkot":1580,"Lahore":1622,"Faisalabad":1550,"Sargodha":1610,"Multan":1611,"Bahawalpur":1600,"Karachi":1519,"Hyderabad":1610,"Sukkur":1700,"Larkana":1523,"Peshawar":1495,"Bannu":1300,"Quetta":1610,"Khuzdar":1683},
 brands:[
  {name:"DG Khan Cement",url:"https://www.dgcement.com/generalContact.html"},
  {name:"Pioneer Cement",url:"https://www.pioneercement.com/contact-us/"},
  {name:"Fauji Cement",url:"https://fccl.com.pk/eng/contact/"},
  {name:"Lucky Cement",url:"https://lucky-cement.com/en/contact-us"},
  {name:"Bestway Cement",url:"https://www.bestway.com.pk/"},
  {name:"Kohat Cement",url:"https://www.kohatcement.com/sales_offices.aspx"}
 ],
 grades:["Awwal (First class)","Doem (Second class)","Soem (Third class)"],
 bricksSource:"https://www.pbs.gov.pk/monthly-inflation-report-for-nov-2026/",
 statsSource:"https://www.pbs.gov.pk/price-statistics/",
 quoteKey:"buildcalc.localquotes.v1"
};
window.readLocalQuotes = function(){try{const q=JSON.parse(localStorage.getItem(BuildCalcRates.quoteKey)||"[]");return Array.isArray(q)?q:[]}catch{return []}};
/* Dated third-party published market references, NOT manufacturer-issued prices. */
BuildCalcRates.market = {
 cementDate:"2026-12-23", cementSource:"https://renobild.com/guides/cement-rate-today-pakistan/",
 cement:{
  "DG Khan Cement":[1590,1635],"Pioneer Cement":[1565,1620],"Fauji Cement":[1580,1620],
  "Lucky Cement":[1585,1625],"Bestway Cement":[1590,1625],"Kohat Cement":[1565,1620],
  "Maple Leaf Cement":[1610,1645],"Cherat Cement":[1560,1630],"Pakcem":[1600,1645],
  "Paidar Cement":[1580,1615],"Flying Cement":[1505,1545]
 },
 materialsDate:"2026-12-25", materialsSource:"https://renobild.com/guides/construction-material-price-list-pakistan/",
 brick:{"Awwal (First class)":[16,22],"Doem (Second class)":[12,14.5]},
 brickCityDate:"December 2026",brickCitySource:"https://steelratetoday.pk/brick-rate-today/",
 brickCity:{"Sialkot":[[18,22],[14,16],[9,12]],"Lahore":[[17,20],[13,15],[8,11]],"Karachi":[[19,22],[15,17],[10,13]],"Islamabad":[[18,22],[14,16],[9,12]],"Rawalpindi":[[18,21],[14,16],[9,12]],"Gujranwala":[[17,20],[13,15],[8,11]],"Faisalabad":[[17,20],[13,15],[8,10]],"Multan":[[17,21],[13,15],[8,11]],"Peshawar":[[22,25],[15,18],[10,13]],"Hyderabad":[[18,22],[14,16],[9,12]],"Bahawalpur":[[17,21],[13,15],[8,11]],"Sargodha":[[17,20],[13,15],[8,11]]},
 steel:[260,265], sand:[55,80], crush:[115,140],
 budgets:{grey:[4050,5250],economy:7600,standard:9200,premium:12200},
 budgetDate:"2026-12-23",
 supplierBrick:{city:"Lahore",date:"2026-12-25",awwal:28,doem:25.5,source:"https://bajrihub.pk/guides/eent-ka-rate-lahore-aaj/"}
};
/* Trolley quotes require a matching city, type and capacity. National ranges are reference only. */
Object.assign(BuildCalcRates.market,{
 sandTypes:["Chenab","Ravi","Lawrencepur","Ghazi","Sutlej","Local / other"],
 crushTypes:["Margalla / Islamabad","Taxila","Sargodha","Sargodha plant / B grade","Dina / local","Other"],
 aggregateReferences:[
 {type:"crush",item:"Margalla / Islamabad",city:null,range:[140,170],date:"2026-12-04",source:"https://propertydealer.pk/today-bajri-rate-in-pakistan",scope:"Pakistan market reference"},
 {type:"crush",item:"Sargodha",city:null,range:[130,145],date:"2026-12-04",source:"https://propertydealer.pk/today-bajri-rate-in-pakistan",scope:"Pakistan market reference"},
 {type:"crush",item:"Sargodha plant / B grade",city:null,range:[100,120],date:"2026-12-04",source:"https://propertydealer.pk/today-bajri-rate-in-pakistan",scope:"Pakistan market reference"},
 {type:"crush",item:"Dina / local",city:null,range:[95,110],date:"2026-12-04",source:"https://propertydealer.pk/today-bajri-rate-in-pakistan",scope:"Pakistan market reference"}
 ]
});
BuildCalcRates.locations=[...Object.keys(BuildCalcRates.cities),"Other Pakistan city","International (manual PKR equivalent)"];
window.aggregateQuote=function(city,type,item,capacity){return readLocalQuotes().find(q=>q.city===city&&q.type===type&&q.item===item&&Number(q.capacity)===Number(capacity))};
/* General city-market benchmark, not a brand/grade/origin-specific dealer quote. */
BuildCalcRates.market.cityGeneral = {
 Sialkot:{date:"2026-11",source:"https://jaidadfinder.com/construction-cost/sialkot",steel:222,sandCft:80,crushCft:160,brick:24}
};
BuildCalcRates.market.sandTypes.unshift("General city benchmark");
BuildCalcRates.market.crushTypes.unshift("General city benchmark");
