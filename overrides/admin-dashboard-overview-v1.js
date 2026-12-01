/* TrainingBot Admin Dashboard Overview V1.
 * Read-only presentation layer. Uses existing Admin DOM and the authenticated,
 * read-only visitor-summary endpoint. No Worker, D1/R2, auth or write changes.
 */
(()=> {
 "use strict";
 const app=document.getElementById("adminApp");
 const dashboard=app?.querySelector('[data-view-panel="dashboard"]');
 if(!app||!dashboard||app.dataset.tbDashboardOverview==="1")return;
 app.dataset.tbDashboardOverview="1";

 const TOKEN_KEYS=["tb-admin-center-token-v2","tb-admin-center-token-v1","tb-cloud-admin-token-v40","tb-cloud-admin-token-v39"];
 const $=id=>document.getElementById(id);
 const token=()=>{
  try{return TOKEN_KEYS.map(key=>sessionStorage.getItem(key)).find(Boolean)||"";}
  catch{return "";}
 };
 const number=value=>{
  const raw=String(value??"").trim().replace(/[,_\s]/g,"");
  if(!/^-?\d+(?:\.\d+)?$/.test(raw))return null;
  const parsed=Number(raw);
  return Number.isFinite(parsed)?parsed:null;
 };
 const format=value=>Number(value||0).toLocaleString("vi-VN");
 const dateTime=value=>{
  const parsed=Date.parse(String(value||""));
  if(!Number.isFinite(parsed))return "—";
  return new Intl.DateTimeFormat("vi-VN",{
   timeZone:"Asia/Ho_Chi_Minh",hour:"2-digit",minute:"2-digit",day:"2-digit",month:"2-digit"
  }).format(new Date(parsed));
 };
 const nav=app.querySelector("#sidebar .side-nav");
 const go=key=>{
  if(app.classList.contains("hidden"))return;
  const target=key==="visitor-tracking"
   ?$("tbVisitorNav")
   :nav?.querySelector('.nav-item[data-view="'+key+'"]');
  target?.click();
 };
 const make=(tag,className,text)=>{
  const element=document.createElement(tag);
  if(className)element.className=className;
  if(text!==undefined)element.textContent=text;
  return element;
 };
 const style=document.createElement("link");
 style.id="tbDashboardOverviewStyles";
 style.rel="stylesheet";
 style.href="/admin-dashboard-overview-v1.css?v=1";
 document.head.append(style);
 document.body.classList.add("tb-admin-dashboard-v1");

 function actionButton(label,key,className=""){
  const button=make("button",className,label);
  button.type="button";
  button.addEventListener("click",()=>go(key));
  return button;
 }

 function enhanceHero(){
  const hero=$("tb3Hero")||dashboard.querySelector(".command-hero");
  if(!hero)return;
  const eyebrow=hero.querySelector(".tb3-eyebrow,.eyebrow");
  const heading=hero.querySelector("h2");
  const description=hero.querySelector("p");
  const actions=hero.querySelector(".tb3-hero-buttons,.hero-actions");
  const stats=hero.querySelector(".tb3-hero-statgrid");
  if(eyebrow)eyebrow.textContent="TRAININGBOT / ADMIN CONTROL CENTER";
  if(heading){
   heading.replaceChildren(document.createTextNode("Nắm nhanh tình hình"),document.createElement("br"));
   const accent=make("span","","TrainingBot. Theo dõi và xử lý tại một nơi.");
   heading.append(accent);
  }
  if(description)description.textContent="Tổng quan người dùng, liên hệ, lượt truy cập và trạng thái các dịch vụ quản trị.";
  if(actions){
   actions.replaceChildren(
    actionButton("Mở hộp thư","inbox","tb-dashboard-hero-primary"),
    actionButton("Theo dõi truy cập","visitor-tracking","tb-dashboard-hero-secondary")
   );
  }
  if(stats){
   stats.className="tb-dashboard-live-grid";
   stats.replaceChildren();
   const service=make("article","tb-dashboard-live-card");
   const serviceIcon=make("span","tb-dashboard-live-icon","◎");
   const serviceCopy=make("span","tb-dashboard-live-copy");
   serviceCopy.append(
    make("small","","TRẠNG THÁI DỊCH VỤ"),
    make("strong","","Đang kiểm tra"),
    make("em","","Chờ kết quả kiểm tra API")
   );
   serviceCopy.children[1].id="tbDashboardHeroHealth";
   serviceCopy.children[2].id="tbDashboardHeroHealthSub";
   service.append(serviceIcon,serviceCopy);

   const tasks=make("article","tb-dashboard-live-card");
   const taskIcon=make("span","tb-dashboard-live-icon","✓");
   const taskCopy=make("span","tb-dashboard-live-copy");
   taskCopy.append(
    make("small","","VIỆC CẦN CHÚ Ý"),
    make("strong","","—"),
    make("em","","Đang tổng hợp dữ liệu")
   );
   taskCopy.children[1].id="tbDashboardHeroTasks";
   taskCopy.children[2].id="tbDashboardHeroTasksSub";
   tasks.append(taskIcon,taskCopy);
   stats.append(service,tasks);
  }
 }

 function enhanceSectionLabels(){
  const overview=$("tb3OverviewLabel");
  if(overview){
   const title=overview.querySelector("b"),note=overview.querySelector("small");
   if(title)title.textContent="NGƯỜI DÙNG & CỘNG ĐỒNG";
   if(note)note.textContent="Số liệu tài khoản và hộp thư từ API quản trị";
  }
  const actionHead=dashboard.querySelector(".action-center .panel-head");
  if(actionHead){
   const eyebrow=actionHead.querySelector(".eyebrow");
   const heading=actionHead.querySelector("h3");
   if(eyebrow)eyebrow.textContent="ƯU TIÊN";
   if(heading)heading.textContent="Việc cần xử lý";
   if(!actionHead.querySelector(".tb-dashboard-panel-note"))
    actionHead.append(make("small","tb-dashboard-panel-note","Tự tổng hợp từ hộp thư và kiểm tra dịch vụ"));
  }
  const healthHead=dashboard.querySelector(".health-score .panel-head");
  if(healthHead){
   const eyebrow=healthHead.querySelector(".eyebrow");
   const heading=healthHead.querySelector("h3");
   if(eyebrow)eyebrow.textContent="TÌNH TRẠNG HỆ THỐNG";
   if(heading)heading.textContent="Dịch vụ & API";
  }
  const shortcutLabel=$("tb3ShortcutsLabel");
  if(shortcutLabel){
   const title=shortcutLabel.querySelector("b"),note=shortcutLabel.querySelector("small");
   if(title)title.textContent="TRUY CẬP NHANH";
   if(note)note.textContent="Mở trực tiếp các khu vực thường dùng";
  }
  const lower=dashboard.querySelector(".dash-grid.lower");
  if(lower){
   const quickHead=lower.children[0]?.querySelector(".panel-head");
   const quickEyebrow=quickHead?.querySelector(".eyebrow");
   const quickTitle=quickHead?.querySelector("h3");
   if(quickEyebrow)quickEyebrow.textContent="TRUY CẬP NHANH";
   if(quickTitle)quickTitle.textContent="Công cụ thường dùng";
   const recentHead=lower.children[1]?.querySelector(".panel-head");
   const recentEyebrow=recentHead?.querySelector(".eyebrow");
   const recentTitle=recentHead?.querySelector("h3");
   if(recentEyebrow)recentEyebrow.textContent="HOẠT ĐỘNG MỚI";
   if(recentTitle)recentTitle.textContent="Người dùng & liên hệ gần đây";
  }
 }

 function addTrafficSection(){
  if($("tbDashboardTraffic"))return;
  const kpis=dashboard.querySelector(".kpi-grid");
  if(!kpis)return;
  const section=make("section","tb-dashboard-traffic");
  section.id="tbDashboardTraffic";
  section.innerHTML=`
   <div class="tb-dashboard-section-head">
    <div class="tb-dashboard-section-copy">
     <span class="tb-dashboard-section-kicker">TRUY CẬP WEBSITE</span>
     <h3>Khách truy cập</h3>
     <p>Theo dõi lượt khách trên TrainingBot, tách biệt với số tài khoản đăng ký.</p>
    </div>
    <div class="tb-dashboard-section-tools">
     <span id="tbDashboardTrafficStatus" role="status" aria-live="polite">Đang chờ dữ liệu…</span>
     <button id="tbDashboardTrafficReload" type="button">↻ Cập nhật</button>
    </div>
   </div>
   <div class="tb-dashboard-traffic-grid">
    <article class="tb-dashboard-traffic-card">
     <span class="tb-dashboard-traffic-icon violet">◎</span>
     <div><small>Khách duy nhất</small><strong id="tbDashboardVisitorsTotal">—</strong><em>Tổng mã khách đã ghi nhận</em></div>
    </article>
    <article class="tb-dashboard-traffic-card">
     <span class="tb-dashboard-traffic-icon cyan">✦</span>
     <div><small>Khách mới hôm nay</small><strong id="tbDashboardVisitorsNew">—</strong><em>Lần đầu xuất hiện hôm nay</em></div>
    </article>
    <article class="tb-dashboard-traffic-card">
     <span class="tb-dashboard-traffic-icon orange">◷</span>
     <div><small>Khách hoạt động hôm nay</small><strong id="tbDashboardVisitorsToday">—</strong><em>Có phiên hoạt động trong ngày</em></div>
    </article>
    <article class="tb-dashboard-traffic-card">
     <span class="tb-dashboard-traffic-icon green">●</span>
     <div><small>Đang hoạt động</small><strong id="tbDashboardVisitorsOnline">—</strong><em>Hoạt động trong 5 phút gần nhất</em></div>
    </article>
   </div>
   <p class="tb-dashboard-traffic-note" id="tbDashboardTrafficNote">Số liệu khách truy cập sẽ hiển thị sau khi tải thành công.</p>
  `;
  kpis.insertAdjacentElement("afterend",section);
  const actionGrid=dashboard.querySelector(".dash-grid:not(.lower)");
  const shortcuts=$("tbCDashboardActions");
  const shortcutsLabel=$("tb3ShortcutsLabel");
  if(shortcuts&&actionGrid){
   actionGrid.insertAdjacentElement("afterend",shortcuts);
   if(shortcutsLabel)shortcuts.insertAdjacentElement("beforebegin",shortcutsLabel);
  }
  $("tbDashboardTrafficReload").addEventListener("click",()=>loadTraffic(true));
 }

 let trafficLoaded=false,trafficLoading=false;
 function setTrafficStatus(message,state=""){
  const status=$("tbDashboardTrafficStatus");
  if(status){status.textContent=message;status.dataset.state=state;}
 }
 function setTrafficMetrics(summary){
  const fields=[
   ["tbDashboardVisitorsTotal","total_visitors"],
   ["tbDashboardVisitorsNew","today_new"],
   ["tbDashboardVisitorsToday","today_active"],
   ["tbDashboardVisitorsOnline","online_visitors"]
  ];
  for(const [id,key] of fields){
   const value=summary?.[key];
   $(id).textContent=value!==null&&value!==undefined&&Number.isFinite(Number(value))?format(Number(value)):"—";
  }
 }
 async function loadTraffic(force=false){
  if(trafficLoading||(!force&&trafficLoaded))return;
  const auth=token();
  if(!auth){
   setTrafficStatus("Đăng nhập để xem số liệu","muted");
   return;
  }
  trafficLoading=true;
  const reload=$("tbDashboardTrafficReload");
  if(reload){reload.disabled=true;reload.textContent="Đang tải…";}
  setTrafficStatus("Đang đọc dữ liệu khách truy cập…","loading");
  try{
   const response=await fetch("/api/v72/admin/visitor-summary",{
    method:"GET",
    headers:{Authorization:"Bearer "+auth},
    cache:"no-store"
   });
   const data=await response.json().catch(()=>({}));
   if(response.status===401)throw new Error("Phiên quản trị không hợp lệ hoặc đã hết hạn.");
   if(!response.ok||data.ok!==true||!data.summary)throw new Error(data.message||"Không đọc được dữ liệu khách truy cập.");
   setTrafficMetrics(data.summary);
   setTrafficStatus("Cập nhật lúc "+dateTime(data.generated_at),"success");
   const note=$("tbDashboardTrafficNote");
   if(note){
    note.textContent=data.tracked_since_deployment===false
     ?"Lượt ghé theo cơ chế mới chưa được ghi nhận; số liệu hiện tại được tổng hợp từ các phiên truy cập đang có."
     :"Khách là mã trình duyệt ẩn danh, không phải định danh con người. “Đang hoạt động” nghĩa là có hoạt động trong 5 phút gần nhất.";
   }
   trafficLoaded=true;
  }catch(error){
   setTrafficMetrics(null);
   setTrafficStatus("Không tải được số liệu","error");
   const note=$("tbDashboardTrafficNote");
   if(note)note.textContent=(error.message||"Có lỗi khi đọc dữ liệu.")+" Không thay lỗi đọc dữ liệu bằng số 0.";
  }finally{
   trafficLoading=false;
   if(reload){reload.disabled=false;reload.textContent="↻ Cập nhật";}
  }
 }

 function taskSnapshot(){
  const unread=number($("kpiUnread")?.textContent);
  const newToday=number($("kpiNewToday")?.textContent);
  const healthScore=number($("healthScore")?.textContent);
  const sourceErrors=[
   ["người dùng",$("kpiUsersSub")?.textContent],
   ["hộp thư",$("kpiInboxTotal")?.textContent]
  ].filter(([,value])=>/chưa tải được|không tải được|chưa xác thực|chưa thể xác nhận/i.test(String(value||""))).map(([name])=>name);
  const serviceRows=[...($("serviceMiniList")?.querySelectorAll(".service-row")||[])];
  const badRows=serviceRows.filter(row=>row.querySelector(".status-dot.bad"));
  const tasks=[];
  if(unread!==null&&unread>0){
   tasks.push({
    id:"inbox",priority:true,icon:"✉",tag:"ƯU TIÊN",
    title:format(unread)+" liên hệ chưa đọc",
    description:"Mở hộp thư để kiểm tra nội dung và phản hồi khi cần.",
    action:"Mở hộp thư"
   });
  }
  if(badRows.length){
   const names=badRows.map(row=>row.querySelector("b")?.textContent?.trim()).filter(Boolean);
   tasks.push({
    id:"system",priority:true,icon:"◇",tag:"CẦN KIỂM TRA",
    title:badRows.length+" dịch vụ chưa sẵn sàng",
    description:names.length?names.join(" · "):"Có dịch vụ quản trị cần kiểm tra.",
    action:"Kiểm tra hệ thống"
   });
  }else if(healthScore!==null&&healthScore<100&&serviceRows.length===0){
   tasks.push({
    id:"system",priority:true,icon:"◇",tag:"CẦN KIỂM TRA",
    title:"Trạng thái dịch vụ chưa hoàn tất",
    description:"Mở trang hệ thống để xem kết quả kiểm tra chi tiết.",
    action:"Kiểm tra hệ thống"
   });
  }
  if(sourceErrors.length){
   tasks.push({
    id:"system",priority:true,icon:"!",tag:"THIẾU DỮ LIỆU",
    title:"Chưa tải được dữ liệu "+sourceErrors.join(" và "),
    description:"Chưa thể xác nhận đầy đủ việc cần xử lý. Kiểm tra kết nối quản trị.",
    action:"Kiểm tra hệ thống"
   });
  }
  if(newToday!==null&&newToday>0){
   tasks.push({
    id:"users",priority:false,icon:"+",tag:"THEO DÕI",
    title:format(newToday)+" tài khoản mới hôm nay",
    description:"Xem danh sách người dùng vừa đăng ký.",
    action:"Xem người dùng"
   });
  }
  return {
   tasks,
   unread,newToday,healthScore,sourceErrors,
   loaded:unread!==null||newToday!==null||healthScore!==null||sourceErrors.length>0,
   badCount:badRows.length,
   serviceCount:serviceRows.length
  };
 }

 let lastTaskSignature="";
 function renderActionCenter(){
  const host=$("actionCenter");
  if(!host)return;
  const snapshot=taskSnapshot();
  const signature=JSON.stringify({
   unread:snapshot.unread,newToday:snapshot.newToday,healthScore:snapshot.healthScore,
   sourceErrors:snapshot.sourceErrors,badCount:snapshot.badCount,serviceCount:snapshot.serviceCount
  });
  if(signature===lastTaskSignature)return;
  lastTaskSignature=signature;
  host.replaceChildren();
  if(!snapshot.loaded){
   const empty=make("div","tb-dashboard-task-empty");
   empty.append(make("strong","","Đang tổng hợp dữ liệu"),make("span","","Các chỉ số sẽ xuất hiện sau khi API quản trị phản hồi."));
   host.append(empty);
   updateHero(snapshot);
   return;
  }
  if(!snapshot.tasks.length){
   const empty=make("div","tb-dashboard-task-empty is-clear");
   empty.append(make("span","tb-dashboard-clear-icon","✓"),make("strong","","Chưa có việc ưu tiên"),make("span","","Không phát hiện mục cần ưu tiên trong các dữ liệu đã tải."));
   host.append(empty);
   updateHero(snapshot);
   return;
  }
  snapshot.tasks.forEach(task=>{
   const row=make("article","tb-dashboard-task"+(task.priority?" is-priority":""));
   const icon=make("span","tb-dashboard-task-icon",task.icon);
   const copy=make("span","tb-dashboard-task-copy");
   const title=make("strong","",task.title);
   const description=make("small","",task.description);
   copy.append(title,description);
   const side=make("span","tb-dashboard-task-side");
   side.append(make("em",task.priority?"is-priority":"",task.tag));
   side.append(actionButton(task.action,task.id,"tb-dashboard-task-action"));
   row.append(icon,copy,side);
   host.append(row);
  });
  updateHero(snapshot);
 }

 function updateHero(snapshot=taskSnapshot()){
  const health=$("tbDashboardHeroHealth");
  const healthSub=$("tbDashboardHeroHealthSub");
  const taskCount=$("tbDashboardHeroTasks");
  const taskSub=$("tbDashboardHeroTasksSub");
  const global=$("globalStatus");
  const score=snapshot.healthScore;
  const serviceRows=[...($("serviceMiniList")?.querySelectorAll(".service-row")||[])];
  const badServices=serviceRows.filter(row=>row.querySelector(".status-dot.bad")).length;
  const goodServices=Math.max(0,serviceRows.length-badServices);
  if(health){
   health.textContent=global?.classList.contains("bad")?"Có cảnh báo":global?.classList.contains("ok")?"Ổn định":"Đang kiểm tra";
   health.dataset.state=global?.classList.contains("bad")?"error":global?.classList.contains("ok")?"success":"";
  }
  if(healthSub){
   healthSub.textContent=serviceRows.length
    ?goodServices+"/"+serviceRows.length+" dịch vụ sẵn sàng"
    :score===null?"Đang kiểm tra các dịch vụ quản trị":score+"/100 điểm kiểm tra dịch vụ";
  }
  const priority=snapshot.tasks.filter(task=>task.priority).length;
  if(taskCount)taskCount.textContent=snapshot.loaded?String(priority).padStart(2,"0"):"—";
  if(taskSub)taskSub.textContent=snapshot.loaded?(priority?"Mục cần ưu tiên":"Không có việc ưu tiên"):"Đang tổng hợp dữ liệu";
 }

 function scheduleRender(){
  if(scheduleRender.pending)return;
  scheduleRender.pending=true;
  requestAnimationFrame(()=>{
   scheduleRender.pending=false;
   renderActionCenter();
   updateHero();
  });
 }

 enhanceHero();
 enhanceSectionLabels();
 addTrafficSection();
 renderActionCenter();
 updateHero();
 const watched=["kpiUnread","kpiNewToday","healthScore","serviceMiniList","globalStatus","actionCenter"]
  .map(id=>$(id)).filter(Boolean);
 const observer=new MutationObserver(scheduleRender);
 watched.forEach(node=>observer.observe(node,{
  subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:["class"]
 }));
 const loginObserver=new MutationObserver(()=>{
  if(!app.classList.contains("hidden"))loadTraffic();
 });
 loginObserver.observe(app,{attributes:true,attributeFilter:["class"]});
 if(!app.classList.contains("hidden"))loadTraffic();
})();
