/* Preview only: mark the newest available version in the selected group, avoid duplicate release hero. */
(()=>{
 const panel=document.querySelector(".hub-beta-regular");
 const hero=panel?.querySelector(".release-hero");
 if(!panel||!hero)return;
 let queued=false;
 const reconcile=()=>{
  queued=false;
  const url=hero.querySelector(".hero-actions a.btn.primary")?.getAttribute("href");
  const cards=[...panel.querySelectorAll(".beta-build-card")];
  let duplicate=false;
  for(const card of cards){
   const link=card.querySelector("a.beta-build-btn.primary");
   const latest=Boolean(url&&link&&link.getAttribute("href")===url);
   if(latest)card.dataset.hubLatest="true";
   else delete card.dataset.hubLatest;
   if(latest&&!card.closest(".beta-build-group")?.hidden)duplicate=true;
  }
  hero.classList.toggle("hub-duplicate-hero",duplicate);
 };
 const schedule=()=>{if(!queued){queued=true;queueMicrotask(reconcile)}};
 new MutationObserver(schedule).observe(panel,{subtree:true,childList:true,attributes:true,attributeFilter:["hidden","href"]});
 schedule();
})();
