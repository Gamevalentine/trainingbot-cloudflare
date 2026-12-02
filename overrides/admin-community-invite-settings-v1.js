/* TrainingBot Admin: editable public community invite schedule.
 * Uses the existing Admin session token and protected D1 settings API.
 * Only adds one card inside the existing System panel.
 */
(()=>{
 "use strict";
 const ROOT_ID="tbCommunityInviteAdmin";
 if(document.getElementById(ROOT_ID))return;
 const TOKEN_KEYS=["tb-admin-center-token-v2","tb-admin-center-token-v1","tb-cloud-admin-token-v40","tb-cloud-admin-token-v39"];
 const token=()=>TOKEN_KEYS.map(key=>{try{return sessionStorage.getItem(key)||"";}catch{return "";}}).find(Boolean)||"";
 const DAYS=[
  {value:1,label:"Thứ Hai"},{value:2,label:"Thứ Ba"},{value:3,label:"Thứ Tư"},
  {value:4,label:"Thứ Năm"},{value:5,label:"Thứ Sáu"},{value:6,label:"Thứ Bảy"},
  {value:0,label:"Chủ nhật"}
 ];
 const DEFAULT={enabled:true,days:[0,6],start_time:"18:00",end_time:"23:59"};
 const css=document.createElement("style");
 css.id="tbCommunityInviteAdminStyle";
 css.textContent=[
  ".tb-ci-admin{margin:18px 0 24px;padding:22px;border:1px solid #344a68;border-radius:17px;background:linear-gradient(145deg,#111f35,#0c1729);color:#eaf1ff;box-shadow:0 16px 36px rgba(0,0,0,.16)}",
  ".tb-ci-admin-head{display:flex;justify-content:space-between;align-items:flex-start;gap:16px;margin-bottom:18px}",
  ".tb-ci-admin-eyebrow{display:block;margin-bottom:7px;color:#8ee4dc;font-size:10px;font-weight:900;letter-spacing:.14em}",
  ".tb-ci-admin-head h3{margin:0 0 6px;color:#fff;font-size:18px;font-weight:850}",
  ".tb-ci-admin-head p{margin:0;color:#9fb0c9;font-size:12px;line-height:1.65;max-width:650px}",
  ".tb-ci-admin-toggle{display:flex;align-items:center;gap:9px;flex:none;padding:10px 12px;border:1px solid #3c5676;border-radius:11px;background:#142943;color:#dceaff;font-size:12px;font-weight:800}",
  ".tb-ci-admin-toggle input{width:18px;height:18px;accent-color:#62d6c8}",
  ".tb-ci-admin-grid{display:grid;grid-template-columns:minmax(0,1.35fr) minmax(230px,.85fr);gap:13px}",
  ".tb-ci-admin-field{min-width:0;padding:15px;border:1px solid #2e435f;border-radius:13px;background:rgba(6,16,30,.52)}",
  ".tb-ci-admin-field legend,.tb-ci-admin-label{display:block;margin-bottom:11px;color:#dfe9fa;font-size:12px;font-weight:850}",
  ".tb-ci-admin-days{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}",
  ".tb-ci-admin-day{display:flex;align-items:center;gap:8px;min-height:38px;padding:7px 9px;border:1px solid #344a66;border-radius:9px;background:#12233a;color:#c7d5e9;font-size:11px;font-weight:700}",
  ".tb-ci-admin-day input{width:16px;height:16px;accent-color:#69d6c9}",
  ".tb-ci-admin-times{display:grid;gap:12px}",
  ".tb-ci-admin-time{display:grid;gap:7px;color:#aabbd2;font-size:11px;font-weight:700}",
  ".tb-ci-admin-time input{width:100%;min-height:43px;padding:8px 11px;border:1px solid #405a78;border-radius:9px;background:#091729;color:#f2f7ff;font:inherit;font-size:14px;font-weight:750;line-height:1.2;color-scheme:dark}",
  ".tb-ci-admin input:focus-visible,.tb-ci-admin button:focus-visible{outline:2px solid #75e3d5;outline-offset:2px}",
  ".tb-ci-admin-actions{display:flex;flex-wrap:wrap;gap:9px;align-items:center;margin-top:15px}",
  ".tb-ci-admin-actions button{min-height:42px;padding:9px 14px;border:1px solid #3b5575;border-radius:10px;background:#172a43;color:#dce9fb;font-size:11px;font-weight:850;cursor:pointer}",
  ".tb-ci-admin-actions button.primary{border-color:#7768d6;background:linear-gradient(110deg,#5d4ab7,#347a9b);color:#fff}",
  ".tb-ci-admin-actions button:disabled{opacity:.5;cursor:not-allowed}",
  ".tb-ci-admin-status{min-height:22px;margin:11px 0 0;color:#91a7c4;font-size:11px;line-height:1.55}",
  ".tb-ci-admin-status[data-kind=success]{color:#8de4bd}",
  ".tb-ci-admin-status[data-kind=error]{color:#ffb0b0}",
  ".tb-ci-admin-foot{margin-top:10px;color:#7f94b0;font-size:10px;line-height:1.6}",
  ".tb-ci-admin[aria-busy=true]{opacity:.82}",
  "@media(max-width:760px){.tb-ci-admin{padding:16px}.tb-ci-admin-head{display:grid}.tb-ci-admin-toggle{width:max-content}.tb-ci-admin-grid{grid-template-columns:1fr}.tb-ci-admin-days{grid-template-columns:repeat(2,minmax(0,1fr))}}"
 ].join("\n");
 document.head.append(css);
 const el=(tag,className,text)=>{
  const node=document.createElement(tag);
  if(className)node.className=className;
  if(text!==undefined)node.textContent=text;
  return node;
 };
 function mount(){
  const app=document.getElementById("adminApp");
  const panel=app?.querySelector('.view[data-view-panel="system"]');
  if(!app||!panel)return false;
  if(document.getElementById(ROOT_ID))return true;
  const card=el("section","tb-ci-admin");
  card.id=ROOT_ID;
  card.setAttribute("aria-labelledby","tbCiAdminTitle");
  const head=el("div","tb-ci-admin-head");
  const intro=el("div","");
  intro.append(el("span","tb-ci-admin-eyebrow","CÀI ĐẶT WEBSITE"));
  const title=el("h3","","Lịch hiển thị popup cộng đồng");
  title.id="tbCiAdminTitle";
  intro.append(title,el("p","","Chọn ngày và khung giờ popup Telegram/Discord được phép xuất hiện. Thay đổi được lưu trên Cloudflare D1; website đọc cấu hình mới ở lượt truy cập tiếp theo."));
  const enabledLabel=el("label","tb-ci-admin-toggle");
  const enabled=document.createElement("input");enabled.type="checkbox";enabled.id="tbCiInviteEnabled";
  enabledLabel.append(enabled,el("span","","Bật popup"));
  head.append(intro,enabledLabel);
  const grid=el("div","tb-ci-admin-grid");
  const dayField=el("fieldset","tb-ci-admin-field");
  const dayLegend=el("legend","","Ngày được phép hiển thị");
  const dayGrid=el("div","tb-ci-admin-days");
  const dayInputs=new Map();
  for(const day of DAYS){
   const label=el("label","tb-ci-admin-day");
   const input=document.createElement("input");input.type="checkbox";input.value=String(day.value);input.id="tbCiInviteDay"+day.value;
   dayInputs.set(day.value,input);
   label.append(input,el("span","",day.label));dayGrid.append(label);
  }
  dayField.append(dayLegend,dayGrid);
  const timeField=el("section","tb-ci-admin-field");
  const times=el("div","tb-ci-admin-times");
  const startLabel=el("label","tb-ci-admin-time","Giờ bắt đầu");
  const start=document.createElement("input");start.type="time";start.step="60";start.id="tbCiInviteStart";
  startLabel.append(start);
  const endLabel=el("label","tb-ci-admin-time","Giờ kết thúc");
  const end=document.createElement("input");end.type="time";end.step="60";end.id="tbCiInviteEnd";
  endLabel.append(end);
  times.append(startLabel,endLabel);
  timeField.append(el("span","tb-ci-admin-label","Khung giờ (giờ Việt Nam)"),times);
  grid.append(dayField,timeField);
  const actions=el("div","tb-ci-admin-actions");
  const save=el("button","primary","Lưu cấu hình");save.type="button";save.id="tbCiInviteSave";
  const reload=el("button","","Tải lại");reload.type="button";reload.id="tbCiInviteReload";
  const reset=el("button","","Khôi phục mặc định");reset.type="button";reset.id="tbCiInviteReset";
  actions.append(save,reload,reset);
  const status=el("p","tb-ci-admin-status","Mở mục Hệ thống để tải cấu hình.");
  status.id="tbCiInviteStatus";status.setAttribute("role","status");status.setAttribute("aria-live","polite");
  const foot=el("p","tb-ci-admin-foot","Múi giờ cố định: Asia/Ho_Chi_Minh (UTC+7). Giờ bắt đầu và kết thúc tính trong cùng một ngày; kết thúc phải sau bắt đầu.");
  card.append(head,grid,actions,status,foot);
  panel.append(card);

  let loaded=false,loading=false,saving=false;
  const setStatus=(message,kind="info")=>{status.textContent=message;status.dataset.kind=kind;};
  const setBusy=value=>{
   card.setAttribute("aria-busy",String(value));
   save.disabled=value||!loaded;
   reload.disabled=value;
   reset.disabled=value||!loaded;
  };
  const apply=settings=>{
   enabled.checked=!!settings.enabled;
   for(const [day,input] of dayInputs)input.checked=Array.isArray(settings.days)&&settings.days.includes(day);
   start.value=settings.start_time||DEFAULT.start_time;
   end.value=settings.end_time||DEFAULT.end_time;
   loaded=true;
   setBusy(false);
  };
  const read=()=>({
   enabled:enabled.checked,
   days:[...dayInputs.entries()].filter(([,input])=>input.checked).map(([day])=>day),
   start_time:start.value,
   end_time:end.value
  });
  async function request(method="GET",body){
   const auth=token();
   if(!auth)throw new Error("Bạn cần đăng nhập Admin để quản lý cài đặt này.");
   const options={method,cache:"no-store",credentials:"same-origin",headers:{Authorization:"Bearer "+auth,Accept:"application/json"}};
   if(body){options.headers["Content-Type"]="application/json";options.body=JSON.stringify(body);}
   const response=await fetch("/api/v72/admin/community-invite",options);
   const data=await response.json().catch(()=>({}));
   if(!response.ok||!data.ok)throw new Error(data.message||("API trả về lỗi "+response.status));
   return data;
  }
  async function load(){
   if(loading||saving||!app||app.classList.contains("hidden")||!panel.classList.contains("active"))return;
   loading=true;setBusy(true);setStatus("Đang tải cấu hình từ Cloudflare D1…");
   try{
    const data=await request("GET");
    apply(data.settings||DEFAULT);
    const stamp=data.settings?.updated_at?new Date(data.settings.updated_at).toLocaleString("vi-VN",{timeZone:"Asia/Ho_Chi_Minh"}):"chưa có lần thay đổi";
    setStatus("Đã tải cấu hình. Cập nhật lần cuối: "+stamp,"success");
   }catch(error){
    loaded=false;setBusy(false);save.disabled=true;reset.disabled=true;
    setStatus(error.message||"Không tải được cấu hình.","error");
   }finally{loading=false;}
  }
  async function persist(){
   if(saving||!loaded)return;
   const value=read();
   if(value.enabled&&!value.days.length){setStatus("Hãy chọn ít nhất một ngày hoặc tắt popup.","error");return;}
   if(!value.start_time||!value.end_time||value.start_time>=value.end_time){
    setStatus("Giờ kết thúc phải sau giờ bắt đầu trong cùng một ngày.","error");return;
   }
   saving=true;setBusy(true);setStatus("Đang lưu cấu hình…");
   try{
    const data=await request("POST",value);
    apply(data.settings||value);
    setStatus((data.message||"Đã lưu cấu hình.")+" Cấu hình áp dụng cho lượt truy cập tiếp theo.","success");
   }catch(error){setStatus(error.message||"Không lưu được cấu hình.","error");}
   finally{saving=false;setBusy(false);}
  }
  save.addEventListener("click",persist);
  reload.addEventListener("click",()=>{loaded=false;load();});
  reset.addEventListener("click",()=>{
   apply(DEFAULT);
   setStatus("Đã điền lịch mặc định. Nhấn Lưu cấu hình để áp dụng.","info");
  });
  const observe=()=>{
   if(!app.classList.contains("hidden")&&panel.classList.contains("active")&&!loaded)load();
  };
  const watcher=new MutationObserver(observe);
  watcher.observe(app,{attributes:true,attributeFilter:["class"]});
  watcher.observe(panel,{attributes:true,attributeFilter:["class"]});
  app.addEventListener("click",event=>{
   if(event.target.closest('.nav-item[data-view="system"]'))setTimeout(observe,0);
  },true);
  observe();
  return true;
 }
 if(!mount()){
  const observer=new MutationObserver(()=>{if(mount())observer.disconnect();});
  observer.observe(document.documentElement,{childList:true,subtree:true});
 }
})();