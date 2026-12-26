/* Phase 11 — 4D-style construction sequence controls and visibility-aware playback. */
document.addEventListener("DOMContentLoaded",()=>{
 const SC=window.BuildCalcScene,root=document.documentElement,media=window.matchMedia("(prefers-reduced-motion: reduce)");
 if(!SC)return;
 const duration=SC.duration||22;
 for(const panel of document.querySelectorAll("[data-site-scene]")){
  const canvas=panel.querySelector("canvas"),ctx=canvas?.getContext("2d");if(!ctx)continue;
  const mode=panel.dataset.siteScene,stage=panel.querySelector(".scene-stage"),floorLabel=panel.querySelector(".scene-floors"),pause=panel.querySelector(".scene-pause"),replay=panel.querySelector(".scene-replay"),
   scrub=panel.querySelector(".scene-scrub"),timeLabel=panel.querySelector(".scene-time"),speedEl=panel.querySelector(".scene-speed"),steps=[...panel.querySelectorAll("[data-stage]")];
  const floor=document.getElementById(mode==="home"?"homeFloors":"floorCount"),front=document.getElementById(mode==="home"?"homeFront":"front"),length=document.getElementById(mode==="home"?"homeLength":"length");
  let time=.65,last=0,lastFrame=0,visible=true,paused=false,raf=0,speed=1,renderFloor=2,ratio=.8,previousStage=-1,manual=false;
  const reduced=()=>root.dataset.motionOff==="true"||media.matches;
  function getValues(){
   renderFloor=Math.max(1,Math.min(6,Number(floor?.value)||2));
   ratio=front?.valueAsNumber>0&&length?.valueAsNumber>0?Math.max(.55,Math.min(1.6,front.valueAsNumber/length.valueAsNumber)):.8;
   floorLabel.textContent=renderFloor+" level"+(renderFloor===1?"":"s")+(mode==="rates"||mode==="dashboard"||mode==="room"?" · sample":"");
  }
  function paint(){
   const still=reduced()&&!manual, v=SC.draw(ctx,still?20.2:time,renderFloor,{ratio,static:still});
   if(v.stageIndex!==previousStage){stage.textContent=v.stage;panel.dataset.stage=String(v.stageIndex);steps.forEach((b,i)=>{b.classList.toggle("active",i===v.stageIndex);b.setAttribute("aria-current",i===v.stageIndex?"step":"false")});previousStage=v.stageIndex}
   const value=still?20.2:time;
   scrub.value=String(Math.min(duration-.01,value));scrub.style.setProperty("--progress",(value/duration*100)+"%");
   scrub.setAttribute("aria-valuetext",v.stage+", "+Math.floor(value)+" seconds");
   const text=String(Math.floor(value)).padStart(2,"0")+" / "+duration+"s";if(timeLabel.textContent!==text)timeLabel.textContent=text;
  }
  function buttons(){const stopped=reduced()||paused;pause.textContent=stopped?"▶ Play":"Ⅱ Pause";pause.setAttribute("aria-label",stopped?"Play construction animation":"Pause construction animation");pause.disabled=media.matches;panel.dataset.playing=String(!stopped)}
  function stop(){if(raf)cancelAnimationFrame(raf);raf=0;last=0}
  function frame(now){raf=0;if(!visible||document.hidden||paused||reduced()){last=0;return}
   if(!last)last=now;time=(time+Math.min(.1,(now-last)/1000)*speed)%duration;last=now;
   if(now-lastFrame>30){paint();lastFrame=now}
   raf=requestAnimationFrame(frame)
  }
  function start(){stop();buttons();if(reduced()||paused||!visible||document.hidden){paint();return}raf=requestAnimationFrame(frame)}
  pause.addEventListener("click",()=>{
   const wasPlaying=!paused&&!reduced();
   if(reduced()&&!media.matches){const toggle=document.querySelector(".motion-toggle");if(toggle&&!toggle.disabled)toggle.click()}
   if(!reduced()){paused=wasPlaying;manual=false}start()
  });
  replay.addEventListener("click",()=>{time=0;manual=true;paused=reduced();paint();start()});
  scrub.addEventListener("input",()=>{time=Math.max(0,Math.min(duration-.01,Number(scrub.value)));manual=true;paused=true;paint();start()});
  steps.forEach((b,i)=>b.addEventListener("click",()=>{time=SC.stages[i].time+(i===0?2.9:i===1?1.1:i===2?1.4:i===3?1.3:i===4?1.3:0);manual=true;paused=true;paint();start()}));
  speedEl.addEventListener("change",()=>{speed=Number(speedEl.value)||1;last=0});
  floor?.addEventListener("change",()=>{getValues();time=1.5;paint();start()});
  for(const field of [front,length])field?.addEventListener("input",()=>{getValues();paint()});
  if("IntersectionObserver" in window)new IntersectionObserver(entries=>{for(const e of entries){visible=e.isIntersecting;start()}},{threshold:.04}).observe(panel);
  document.addEventListener("visibilitychange",start);
  new MutationObserver(()=>{manual=false;start()}).observe(root,{attributes:true,attributeFilter:["data-motion-off"]});
  media.addEventListener?.("change",()=>{manual=false;start()});
  getValues();paint();start();
 }
 const selectors=".market-tile,.process-card,.blueprint,.welcome-panel,.rates-title,.est-title,.metric,.calc-heading,.rate-card,.project-row";
 if("IntersectionObserver" in window){const io=new IntersectionObserver(items=>items.forEach(i=>i.target.classList.toggle("motion-in-view",i.isIntersecting)),{threshold:.06});document.querySelectorAll(selectors).forEach(el=>io.observe(el))}
 else document.querySelectorAll(selectors).forEach(el=>el.classList.add("motion-in-view"));
 if(root.dataset.motionOff!=="true"&&!media.matches){document.body.classList.add("studio-enter","blueprint-enter");setTimeout(()=>document.body.classList.remove("studio-enter","blueprint-enter"),900)}
});
