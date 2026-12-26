(function(){
 const D=BuildCalcMEP,$=id=>document.getElementById(id),fmt=n=>"Rs. "+Number(n).toLocaleString("en-PK",{maximumFractionDigits:2});
 const el=(tag,text)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;return n};
 function options(sel,values){sel.replaceChildren();for(const v of values){const o=el("option",Array.isArray(v)?v[1]:v);o.value=Array.isArray(v)?v[0]:v;sel.append(o)}}
 const currentCity=()=>$("rateCity").value;options($("mepCatalogCity"),BuildCalcRates.locations);$("mepCatalogCity").value=currentCity();$("mepCatalogCity").addEventListener("change",()=>{$("rateCity").value=$("mepCatalogCity").value;$("rateCity").dispatchEvent(new Event("change"))});
 function filters(){const group=$("mepCatalogGroup").value;options($("mepCatalogBrand"),["All brands",...D.brands[group]]);render();}
 function render(){const group=$("mepCatalogGroup").value,b=$("mepCatalogBrand").value,city=currentCity(),term=$("mepSearch").value.trim().toLowerCase(),body=$("mepCatalogRows");body.replaceChildren();
 for(const brand of D.brands[group].filter(x=>b==="All brands"||x===b))for(const item of D.items.filter(i=>i.group===group&&(!term||(i.label+" "+brand).toLowerCase().includes(term)))){
  const r=D.reference(brand,item.id,city),tr=el("tr"),description=el("td");description.append(el("strong",brand+" · "+item.label),el("small",item.pack||"Per item"));tr.append(description,el("td",item.unit),el("td",r.rate===null?"Quote needed":fmt(r.rate)));
  const source=el("td");source.append(el("strong",r.rate===null?"Quote required":r.kind),el("small",[r.date,r.detail].filter(Boolean).join(" · ")));if(r.url){const a=el("a","Source ↗");a.href=r.url;a.target="_blank";a.rel="noopener";source.append(a)}tr.append(source);
  const cell=el("td"),button=el("button","Enter quote");button.type="button";button.className="mep-quote-btn";button.addEventListener("click",()=>{$("mepQuoteGroup").value=group;quoteOptions();$("mepQuoteBrand").value=brand;$("mepQuoteItem").value=item.id;$("mepQuoteRate").value=r.rate??"";$("mepQuoteSupplier").focus();$("mepQuoteForm").scrollIntoView({behavior:"smooth",block:"center"})});cell.append(button);tr.append(cell);body.append(tr);
 }
 }
 function quoteOptions(){const group=$("mepQuoteGroup").value;options($("mepQuoteBrand"),D.brands[group]);options($("mepQuoteItem"),D.items.filter(i=>i.group===group).map(i=>[i.id,i.label+" / "+i.unit]))}
 $("mepCatalogGroup").addEventListener("change",filters);$("mepCatalogBrand").addEventListener("change",render);$("mepSearch").addEventListener("input",render);$("rateCity").addEventListener("change",()=>{$("mepCatalogCity").value=currentCity();render()});
 $("mepQuoteGroup").addEventListener("change",quoteOptions);quoteOptions();
 const d=new Date();$("mepQuoteDate").value=d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");$("mepQuoteDate").max=$("mepQuoteDate").value;
 $("mepQuoteForm").addEventListener("submit",e=>{e.preventDefault();try{D.saveQuote({brand:$("mepQuoteBrand").value,id:$("mepQuoteItem").value,city:currentCity(),rate:$("mepQuoteRate").valueAsNumber,supplier:$("mepQuoteSupplier").value.trim(),date:$("mepQuoteDate").value});$("mepQuoteStatus").textContent="Saved local quote for "+currentCity()+". It will be used in building calculator.";render()}catch(err){$("mepQuoteStatus").textContent=err.message}});
 $("mepCheck").addEventListener("click",()=>window.BuildCalcMEPRefresh?.());window.addEventListener("buildcalc:mep-rates",render);window.addEventListener("storage",render);filters();
})();
