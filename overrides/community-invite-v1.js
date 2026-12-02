/* TrainingBot public community welcome - schedule controlled from Admin Center.
   Shows once per tab session. Reads only the public schedule endpoint. */
"use strict";
(()=>{
  const FLAG="tb-community-invite-seen-v1";
  function seen(){
    try{return sessionStorage.getItem(FLAG)==="1";}catch{return false;}
  }
  function markSeen(){
    try{sessionStorage.setItem(FLAG,"1");}catch{/* private mode still works */}
  }
  async function loadSchedule(){
    try{
      const response=await fetch("/api/v72/community-invite",{
        method:"GET",cache:"no-store",credentials:"same-origin",
        headers:{Accept:"application/json"}
      });
      if(!response.ok)return null;
      const data=await response.json();
      const settings=data?.settings;
      if(!data?.ok||!settings||typeof settings.enabled!=="boolean"||
         !Array.isArray(settings.days)||!/^([01]\\d|2[0-3]):[0-5]\\d$/.test(settings.start_time||"")||
         !/^([01]\\d|2[0-3]):[0-5]\\d$/.test(settings.end_time||"")||
         settings.start_time>=settings.end_time||
         settings.timezone!=="Asia/Ho_Chi_Minh")return null;
      return settings;
    }catch{return null;}
  }
  function isWithinSchedule(settings,now=new Date()){
    if(!settings||settings.enabled!==true)return false;
    try{
      const parts=new Intl.DateTimeFormat("en-US",{
        timeZone:settings.timezone,
        weekday:"short",
        hour:"2-digit",
        minute:"2-digit",
        hourCycle:"h23"
      }).formatToParts(now);
      const local=Object.fromEntries(parts.map(part=>[part.type,part.value]));
      const day=({Sun:0,Mon:1,Tue:2,Wed:3,Thu:4,Fri:5,Sat:6})[local.weekday];
      const time=local.hour+":"+local.minute;
      return Number.isInteger(day)&&settings.days.includes(day)&&
        time>=settings.start_time&&time<=settings.end_time;
    }catch{return false;}
  }
  function make(tag,klass,label){
    const node=document.createElement(tag);
    if(klass)node.className=klass;
    if(label!==undefined)node.textContent=label;
    return node;
  }
  async function init(){
    if(seen()||document.querySelector("[data-tb-community-invite]"))return;
    const settings=await loadSchedule();
    if(!isWithinSchedule(settings)||seen()||document.querySelector("[data-tb-community-invite]"))return;
    const previous=document.activeElement;
    const veil=make("div","tb-community-invite");
    veil.hidden=true;
    veil.setAttribute("data-tb-community-invite","");
    veil.setAttribute("role","presentation");
    const card=make("section","tb-community-invite-card");
    card.setAttribute("role","dialog");
    card.setAttribute("aria-modal","true");
    card.setAttribute("aria-labelledby","tb-community-invite-heading");
    card.setAttribute("aria-describedby","tb-community-invite-description");

    const x=make("button","tb-community-invite-close","×");
    x.type="button";x.setAttribute("aria-label","Đóng thông báo cộng đồng");
    // Use the real circular TrainingBot logo already displayed in the site header.
    const brand=make("div","tb-community-invite-brand");
    const brandLogo=make("img","tb-community-invite-logo");
    brandLogo.src="/trainingbot-logo-v110.png";
    brandLogo.alt="Logo TrainingBot";
    brandLogo.width=58;brandLogo.height=58;
    brandLogo.decoding="async";
    brandLogo.addEventListener("error",()=>{
      if(!brandLogo.src.endsWith("/favicon.svg"))brandLogo.src="/favicon.svg";
    },{once:true});
    const brandText=make("div","tb-community-invite-brand-text");
    brandText.append(
      make("strong","tb-community-invite-brand-name","TRAININGBOT"),
      make("span","tb-community-invite-brand-sub","GAMING KNOWLEDGE HUB")
    );
    brand.append(brandLogo,brandText);
    const eyebrow=make("p","tb-community-invite-eyebrow","Cộng đồng TrainingBot");
    const title=make("h2","tb-community-invite-title",
      "Đừng bỏ lỡ tin PUBG MOBILE mới nhất!");
    title.id="tb-community-invite-heading";
    const body=make("p","tb-community-invite-copy",
      "Tham gia Telegram để theo dõi thông báo về PUBG MOBILE, bản Beta và lịch cập nhật. Kết nối trên Discord để thảo luận và chia sẻ cùng cộng đồng.");
    body.id="tb-community-invite-description";
    const actions=make("div","tb-community-invite-actions");
    function link(href,style,label,subtitle){
      const a=make("a","tb-community-invite-action "+style);
      a.href=href;a.target="_blank";a.rel="noopener noreferrer";
      const logo=make("img","tb-community-invite-action-logo");
      logo.src="/community-logo-"+style+"-v1.svg";
      logo.alt="";
      logo.width=30;logo.height=30;
      logo.setAttribute("aria-hidden","true");
      const copy=make("span","tb-community-invite-action-copy");
      const main=make("strong","",label),small=make("small","",subtitle);
      copy.append(main,small);
      a.append(logo,copy);
      actions.append(a);
      return a;
    }
    const telegram=link("https://t.me/TraininggBott","telegram",
      "Tham gia Telegram","Theo dõi thông báo mới");
    const discord=link("https://discord.com/invite/5BVF9YeFCM","discord",
      "Tham gia Discord","Giao lưu & thảo luận");
    const later=make("button","tb-community-invite-later","Để sau, tiếp tục xem web");
    later.type="button";
    card.append(x,brand,eyebrow,title,body,actions,later);
    veil.append(card);
    document.body.append(veil);

    let open=false;
    const focusables=[x,telegram,discord,later];
    function dismiss(){
      if(!open)return;
      open=false;markSeen();
      document.body.classList.remove("tb-community-invite-active");
      veil.hidden=true;
      document.removeEventListener("keydown",handleKeys,true);
      if(previous&&previous.isConnected&&typeof previous.focus==="function"&&
         previous!==document.body)
        previous.focus({preventScroll:true});
    }
    function handleKeys(event){
      if(!open)return;
      if(event.key==="Escape"){
        event.preventDefault();dismiss();return;
      }
      if(event.key!=="Tab")return;
      const index=focusables.indexOf(document.activeElement);
      if(event.shiftKey&&(index<=0)){event.preventDefault();later.focus();}
      else if(!event.shiftKey&&index===focusables.length-1){
        event.preventDefault();x.focus();
      }
    }
    x.addEventListener("click",dismiss);
    later.addEventListener("click",dismiss);
    veil.addEventListener("click",event=>{if(event.target===veil)dismiss();});
    for(const a of [telegram,discord])a.addEventListener("click",dismiss);
    if(seen())return;
    open=true;veil.hidden=false;
    document.body.classList.add("tb-community-invite-active");
    document.addEventListener("keydown",handleKeys,true);
    x.focus({preventScroll:true});
  }
  if(document.readyState==="loading")
    document.addEventListener("DOMContentLoaded",()=>{void init();},{once:true});
  else void init();
})();