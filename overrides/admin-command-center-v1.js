/* TrainingBot Admin Command Center V1.
 * Fast, keyboard-accessible navigation across existing Admin routes.
 * UI only: no API calls, credentials, storage, D1/R2 or Worker changes.
 */
(()=> {
 "use strict";
 const app=document.getElementById("adminApp");
 const nav=app?.querySelector("#sidebar .side-nav");
 const host=app?.querySelector(".topbar-right")||app?.querySelector(".topbar");
 if(!app||!nav||!host||document.getElementById("tbAdminCommandTrigger"))return;

 const ROUTES=[
  {id:"dashboard",title:"Tổng quan",group:"Tổng quan",desc:"Trang điều hành và các chỉ số chung",terms:"dashboard home overview"},
  {id:"posts",title:"Bài viết",group:"Nội dung",desc:"Soạn thảo, quản lý nháp và xuất bản bài viết",terms:"post article news editor"},
  {id:"content",title:"Trang web",group:"Nội dung",desc:"Quản lý nội dung các trang công khai",terms:"page website web content"},
  {id:"wiki",title:"Wiki",group:"Nội dung",desc:"Quản lý dữ liệu và nội dung Wiki",terms:"knowledge guide"},
  {id:"studio",title:"Studio V2",group:"Nội dung",desc:"Không gian biên tập nội dung",terms:"studio editor workspace"},
  {id:"beta",title:"Phiên bản Beta",group:"Nội dung",desc:"Quản lý phiên bản, trạng thái phát hành và link APK",terms:"beta version release apk download update"},
  {id:"media",title:"Thư viện media",group:"Thư viện",desc:"Quản lý hình ảnh và tài sản đa phương tiện",terms:"media library image video asset"},
  {id:"users",title:"Người dùng",group:"Cộng đồng",desc:"Tài khoản và hoạt động cộng đồng",terms:"user account member"},
  {id:"inbox",title:"Hộp thư",group:"Cộng đồng",desc:"Tin nhắn và yêu cầu liên hệ",terms:"inbox message contact mail email"},
  {id:"analytics",title:"Thống kê",group:"Thống kê",desc:"Các chỉ số hoạt động tổng hợp",terms:"analytics statistic report metrics"},
  {id:"visitor-tracking",title:"Theo dõi truy cập",group:"Thống kê",desc:"Phiên truy cập và hoạt động khách truy cập",terms:"visitor tracking traffic session visit"},
  {id:"security",title:"Bảo mật",group:"Cài đặt",desc:"Phiên đăng nhập và kiểm tra bảo mật",terms:"security safety session"},
  {id:"system",title:"Hệ thống",group:"Cài đặt",desc:"Trạng thái API và công cụ quản trị",terms:"system api status configuration settings"}
 ];
 const normalize=value=>String(value||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/đ/g,"d").replace(/Đ/g,"D").toLowerCase().trim();
 const style=document.createElement("link");
 style.id="tbAdminCommandStyles";style.rel="stylesheet";
 style.href="/admin-command-center-v1.css?v=1";
 document.head.append(style);

 const trigger=document.createElement("button");
 trigger.type="button";trigger.id="tbAdminCommandTrigger";trigger.className="tb-command-trigger";
 trigger.setAttribute("aria-haspopup","dialog");trigger.setAttribute("aria-controls","tbAdminCommandOverlay");
 trigger.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6.8"></circle><path d="m16 16 4.2 4.2"></path></svg><span class="tb-command-trigger-label">Tìm nhanh</span><kbd>Ctrl K</kbd>';
 if(host.classList.contains("topbar-right"))host.insertBefore(trigger,host.firstElementChild);
 else host.append(trigger);

 const overlay=document.createElement("div");
 overlay.id="tbAdminCommandOverlay";overlay.className="tb-command-overlay";overlay.hidden=true;
 overlay.setAttribute("aria-hidden","true");
 const dialog=document.createElement("section");
 dialog.className="tb-command-dialog";dialog.setAttribute("role","dialog");
 dialog.setAttribute("aria-modal","true");dialog.setAttribute("aria-labelledby","tbCommandTitle");
 const header=document.createElement("div");header.className="tb-command-header";
 const heading=document.createElement("div");heading.className="tb-command-heading";
 const title=document.createElement("strong");title.id="tbCommandTitle";title.textContent="Đi đến chức năng";
 const subtitle=document.createElement("small");subtitle.textContent="Tìm nhanh trong TrainingBot Admin Center";
 heading.append(title,subtitle);
 const closeButton=document.createElement("button");closeButton.type="button";closeButton.className="tb-command-close";
 closeButton.setAttribute("aria-label","Đóng tìm kiếm");closeButton.textContent="×";
 header.append(heading,closeButton);
 const searchRow=document.createElement("label");searchRow.className="tb-command-search";
 const searchIcon=document.createElement("span");searchIcon.setAttribute("aria-hidden","true");searchIcon.textContent="⌕";
 const input=document.createElement("input");input.id="tbAdminCommandInput";input.type="search";
 input.autocomplete="off";input.spellcheck=false;input.placeholder="Tìm bài viết, Beta, người dùng, thống kê...";
 input.setAttribute("aria-label","Tìm chức năng quản trị");
 searchRow.append(searchIcon,input);
 const resultHead=document.createElement("div");resultHead.className="tb-command-result-head";
 const resultLabel=document.createElement("span");resultLabel.textContent="CHỨC NĂNG";
 const resultCount=document.createElement("span");resultCount.className="tb-command-count";
 resultHead.append(resultLabel,resultCount);
 const results=document.createElement("div");results.id="tbAdminCommandResults";
 results.className="tb-command-results";results.setAttribute("role","listbox");
 results.setAttribute("aria-label","Kết quả tìm kiếm");
 const footer=document.createElement("div");footer.className="tb-command-footer";
 footer.innerHTML='<span><kbd>↑</kbd><kbd>↓</kbd> Di chuyển</span><span><kbd>Enter</kbd> Mở chức năng</span><span><kbd>Esc</kbd> Đóng</span>';
 dialog.append(header,searchRow,resultHead,results,footer);overlay.append(dialog);document.body.append(overlay);

 let filtered=ROUTES.slice(),activeIndex=0,previousFocus=null;
 function routeButton(id){
  if(id==="visitor-tracking")return document.getElementById("tbVisitorNav");
  return nav.querySelector('.nav-item[data-view="'+id+'"]');
 }
 function close(restore=true){
  if(overlay.hidden)return;
  overlay.hidden=true;overlay.setAttribute("aria-hidden","true");
  document.body.classList.remove("tb-command-open");
  if(restore)(previousFocus?.isConnected?previousFocus:trigger).focus();
 }
 function syncVisibleNavigation(item){
  // The legacy router owns the actual panel and hash. Keep the newer V5
  // category hub/breadcrumb in sync even when navigation starts in this overlay.
  document.body.classList.remove("tb-admin-group-home");
  const hub=document.getElementById("tb5GroupHome");if(hub)hub.hidden=true;
  const crumb=document.getElementById("tb5Breadcrumb");
  if(crumb){
   crumb.hidden=item.id==="dashboard";
   const group=document.getElementById("tb5CrumbGroup");
   const page=document.getElementById("tb5CrumbPage");
   if(group)group.textContent=item.group;
   if(page)page.textContent=item.title;
  }
  const title=document.getElementById("pageTitle");
  const eyebrow=document.getElementById("pageEyebrow");
  if(title)title.textContent=item.title;
  if(eyebrow)eyebrow.textContent=item.group.toUpperCase();
  const groupId=({ "Tổng quan":"dashboard","Nội dung":"content","Thư viện":"library","Cộng đồng":"community","Thống kê":"analytics","Cài đặt":"settings"})[item.group];
  if(groupId){
   document.querySelectorAll("#tb5Categories [data-tb5-group]").forEach(button=>{
    const active=button.dataset.tb5Group===groupId;
    button.classList.toggle("active",active);
    if(active)button.setAttribute("aria-current","page");else button.removeAttribute("aria-current");
   });
  }
 }
 function choose(item){
  if(!item||app.classList.contains("hidden"))return;
  const target=routeButton(item.id);
  if(!target)return;
  close(true);
  target.click();
  syncVisibleNavigation(item);
  // The legacy router may finish its own title/hash update on the next frame.
  // Re-sync only if this destination is still active and no category hub opened.
  requestAnimationFrame(()=>{
   const active=item.id==="visitor-tracking"?document.getElementById("tbVisitorNav"):nav.querySelector('.nav-item[data-view="'+item.id+'"]');
   if(active?.classList.contains("active")&&!document.body.classList.contains("tb-admin-group-home"))syncVisibleNavigation(item);
  });
 }
 function selectActive(){
  const nodes=[...results.querySelectorAll("[role=option]")];
  nodes.forEach((node,index)=>{
   const active=index===activeIndex;
   node.classList.toggle("is-active",active);
   node.setAttribute("aria-selected",String(active));
  });
  const current=nodes[activeIndex];
  if(current){
   input.setAttribute("aria-activedescendant",current.id);
   current.scrollIntoView({block:"nearest"});
  }else input.removeAttribute("aria-activedescendant");
 }
 function render(){
  const q=normalize(input.value);
  const words=q.split(/\s+/).filter(Boolean);
  filtered=ROUTES.filter(item=>{
   const haystack=normalize([item.title,item.group,item.desc,item.terms,item.id].join(" "));
   return words.every(word=>haystack.includes(word));
  });
  activeIndex=0;results.replaceChildren();
  resultCount.textContent=String(filtered.length).padStart(2,"0");
  if(!filtered.length){
   const empty=document.createElement("div");empty.className="tb-command-empty";
   const strong=document.createElement("strong");strong.textContent="Không tìm thấy chức năng";
   const hint=document.createElement("span");hint.textContent="Thử từ khóa khác, ví dụ “Beta” hoặc “bài viết”.";
   empty.append(strong,hint);results.append(empty);input.removeAttribute("aria-activedescendant");return;
  }
  filtered.forEach((item,index)=>{
   const button=document.createElement("button");button.type="button";
   button.id="tb-command-option-"+item.id;button.className="tb-command-option";
   button.setAttribute("role","option");button.setAttribute("aria-selected","false");
   const icon=document.createElement("span");icon.className="tb-command-option-icon";icon.setAttribute("aria-hidden","true");
   icon.textContent=({dashboard:"▦",posts:"▤",content:"◫",wiki:"▧",studio:"✦",beta:"↓",media:"▧",users:"♙",inbox:"✉",analytics:"⌁","visitor-tracking":"◎",security:"◇",system:"⚙"})[item.id]||"›";
   const copy=document.createElement("span");copy.className="tb-command-option-copy";
   const name=document.createElement("strong");name.textContent=item.title;
   const desc=document.createElement("small");desc.textContent=item.desc;
   copy.append(name,desc);
   const group=document.createElement("span");group.className="tb-command-option-group";group.textContent=item.group;
   const arrow=document.createElement("span");arrow.className="tb-command-option-arrow";arrow.textContent="↵";
   button.append(icon,copy,group,arrow);
   button.addEventListener("click",()=>choose(item));
   button.addEventListener("pointermove",()=>{activeIndex=index;selectActive()});
   results.append(button);
  });
  selectActive();
 }
 function open(){
  if(app.classList.contains("hidden"))return;
  previousFocus=document.activeElement;
  overlay.hidden=false;overlay.setAttribute("aria-hidden","false");
  document.body.classList.add("tb-command-open");
  input.value="";render();
  requestAnimationFrame(()=>input.focus());
 }
 trigger.addEventListener("click",open);
 closeButton.addEventListener("click",()=>close());
 overlay.addEventListener("mousedown",event=>{if(event.target===overlay)close()});
 input.addEventListener("input",render);
 input.addEventListener("keydown",event=>{
  if(event.key==="ArrowDown"){event.preventDefault();activeIndex=Math.min(activeIndex+1,filtered.length-1);selectActive()}
  else if(event.key==="ArrowUp"){event.preventDefault();activeIndex=Math.max(activeIndex-1,0);selectActive()}
  else if(event.key==="Enter"){event.preventDefault();choose(filtered[activeIndex])}
  else if(event.key==="Escape"){event.preventDefault();close()}
  else if(event.key==="Tab"){
   const focusables=[closeButton,...results.querySelectorAll("button[role=option]")];
   if(event.shiftKey&&document.activeElement===input){event.preventDefault();closeButton.focus()}
   else if(!event.shiftKey&&document.activeElement===input&&focusables.length){event.preventDefault();focusables[1]?.focus()}
  }
 });
 closeButton.addEventListener("keydown",event=>{
  if(event.key==="Tab"&&!event.shiftKey){event.preventDefault();input.focus()}
  if(event.key==="Tab"&&event.shiftKey){event.preventDefault();input.focus()}
 });
 document.addEventListener("keydown",event=>{
  if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==="k"){
   event.preventDefault();if(overlay.hidden)open();else input.focus();
  }else if(event.key==="Escape"&&!overlay.hidden){event.preventDefault();close()}
 });
 new MutationObserver(()=>{if(app.classList.contains("hidden"))close(false)}).observe(app,{attributes:true,attributeFilter:["class"]});
})();
