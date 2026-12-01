/* TrainingBot Admin - beta version manager v175 */
(()=>{
  "use strict";
  const TOKEN_KEYS=["tb-admin-center-token-v2","tb-admin-center-token-v1","tb-cloud-admin-token-v40","tb-cloud-admin-token-v39"];
  const $=id=>document.getElementById(id);
  const token=()=>TOKEN_KEYS.map(key=>sessionStorage.getItem(key)).find(Boolean)||"";
  let rows=null,editingId="",loading=false;

  function style(){
    if($("tbBetaAdminStyle"))return;
    const node=document.createElement("style");
    node.id="tbBetaAdminStyle";
    node.textContent=`
.tb-beta-admin{margin:0 0 16px;padding:18px;border:1px solid #24324b;border-radius:18px;background:#0b1220}
.tb-beta-head{display:flex;align-items:flex-start;justify-content:space-between;gap:14px;margin-bottom:14px}.tb-beta-head h3{margin:2px 0 5px;font-size:18px}.tb-beta-head p{margin:0;color:#7f8da5;font-size:10px!important}.tb-beta-open{display:inline-flex;align-items:center;justify-content:center;min-height:38px;padding:0 13px;border:1px solid #2a3853;border-radius:10px;background:#111b2e;color:#d5def0;font-weight:850;text-decoration:none;white-space:nowrap}
.tb-beta-form{display:grid;grid-template-columns:150px 120px 150px minmax(220px,1fr) auto;gap:9px;align-items:end}.tb-beta-field{display:grid;gap:6px}.tb-beta-field label{color:#8290a8;font-size:9px;font-weight:900}.tb-beta-field input,.tb-beta-field select{width:100%;min-height:42px;box-sizing:border-box;border:1px solid #2a3750;border-radius:10px;background:#071022;color:#fff;padding:0 11px;outline:none;font:inherit}.tb-beta-field input:focus,.tb-beta-field select:focus{border-color:#745cff}
.tb-beta-save{min-height:42px;padding:0 15px;border:0;border-radius:10px;background:linear-gradient(135deg,#745cff,#2acbea);color:#fff;font-weight:900;cursor:pointer}.tb-beta-save:disabled{opacity:.55;cursor:wait}.tb-beta-cancel{display:none;min-height:42px;padding:0 13px;border:1px solid #2a3750;border-radius:10px;background:#111b2e;color:#cbd5e1;font-weight:850;cursor:pointer}.tb-beta-cancel.show{display:block}
.tb-beta-note{margin:9px 0 2px;color:#6f7e97;font-size:9px}.tb-beta-status{min-height:18px;margin:8px 0;color:#7f8da5;font-size:10px}.tb-beta-status.ok{color:#86efac}.tb-beta-status.error{color:#fda4af}
.tb-beta-list{display:grid;gap:8px;margin-top:10px}.tb-beta-row{display:grid;grid-template-columns:120px 90px minmax(0,1fr) auto;gap:10px;align-items:center;padding:11px 12px;border:1px solid #202c43;border-radius:12px;background:#071022}.tb-beta-version{font-size:13px;font-weight:950}.tb-beta-badge{display:inline-flex;width:max-content;padding:4px 8px;border-radius:999px;background:rgba(245,158,11,.12);color:#fbbf24;font-size:9px;font-weight:900}.tb-beta-badge.released{background:rgba(34,211,238,.1);color:#aef5ff}.tb-beta-link{min-width:0;color:#73819a;font-size:9px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.tb-beta-actions{display:flex;gap:7px}.tb-beta-edit,.tb-beta-delete{min-height:32px;padding:0 10px;border-radius:9px;font-size:9px;font-weight:900;cursor:pointer}.tb-beta-edit{border:1px solid #2a3750;background:#111b2e;color:#cbd5e1}.tb-beta-delete{border:1px solid rgba(244,63,94,.32);background:rgba(244,63,94,.08);color:#fda4af}.tb-beta-empty{padding:18px;border:1px dashed #26344d;border-radius:12px;color:#7e8da7;text-align:center;font-size:10px}
@media(max-width:980px){.tb-beta-form{grid-template-columns:1fr 1fr}.tb-beta-field.link{grid-column:1/-1}.tb-beta-save,.tb-beta-cancel{width:100%}.tb-beta-row{grid-template-columns:110px 90px minmax(0,1fr)}}@media(max-width:650px){.tb-beta-head{flex-direction:column}.tb-beta-open{width:100%;box-sizing:border-box}.tb-beta-form{grid-template-columns:1fr}.tb-beta-field.link{grid-column:auto}.tb-beta-row{grid-template-columns:1fr}.tb-beta-actions{display:grid;grid-template-columns:1fr 1fr}.tb-beta-edit,.tb-beta-delete{width:100%}}

#tbBetaAdmin{padding:clamp(14px,2vw,26px);border-color:#30435d;background:#101d30;min-width:0;color:#eef4ff}
#tbBetaAdmin *{box-sizing:border-box}
#tbBetaAdmin .tb-beta-head{align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:20px}
#tbBetaAdmin .tb-beta-head>div:first-child{flex:1 1 230px;min-width:0}
#tbBetaAdmin .tb-beta-head h3{font-size:23px;line-height:1.3;margin:4px 0}
#tbBetaAdmin .tb-beta-head p{font-size:13px!important;color:#aabbd3;line-height:1.5}
#tbBetaAdmin .tb-beta-open{min-height:42px;font-size:12px;padding:8px 14px;background:#192b43;border-color:#354d6b;cursor:pointer}
#tbBetaAdmin .tb-beta-open:hover{background:#223953}
#tbBetaAdmin .tb-beta-metrics{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;margin-bottom:22px}
#tbBetaAdmin .tb-beta-metric{display:grid;gap:7px;padding:16px;min-width:0;border:1px solid #30415b;border-radius:14px;background:#14243a}
#tbBetaAdmin .tb-beta-metric small{font-size:12px;color:#b2c3d8;font-weight:600}
#tbBetaAdmin .tb-beta-metric strong{font-size:30px;font-variant-numeric:tabular-nums;line-height:1.1;color:#f4f8ff}
#tbBetaAdmin .tb-beta-metric:nth-child(2) strong{color:#87e4bb}
#tbBetaAdmin .tb-beta-metric:nth-child(3) strong{color:#f7cf88}
#tbBetaAdmin .tb-beta-toolbar{display:flex;flex-wrap:wrap;align-items:center;gap:10px;margin:18px 0 10px}
#tbBetaAdmin .tb-beta-toolbar h4{margin:0 auto 0 0;font-size:17px}
#tbBetaAdmin .tb-beta-toolbar input,#tbBetaAdmin .tb-beta-toolbar select{min-width:0;min-height:42px;border:1px solid #3a4d69;border-radius:10px;background:#0c1728;color:#eef4ff;padding:8px 12px;font:inherit;font-size:13px}
#tbBetaAdmin .tb-beta-toolbar input{flex:1 1 180px;max-width:340px}
#tbBetaAdmin .tb-beta-filter-count{color:#a4b6ce;font-size:12px;margin:0 0 7px}
#tbBetaAdmin .tb-beta-group{display:grid;gap:8px;min-width:0;margin:6px 0 14px}
#tbBetaAdmin .tb-beta-group-title{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:0;padding:10px 0;color:#b9cde7;font-size:14px;font-weight:750;border-bottom:1px solid #31425a}
#tbBetaAdmin .tb-beta-group-title small{font-size:12px;color:#9eb3cc;font-weight:500}
#tbBetaAdmin .tb-beta-row{display:grid;grid-template-columns:minmax(110px,.7fr) minmax(120px,.8fr) minmax(0,1.6fr) auto;gap:12px;align-items:center;padding:14px;border:1px solid #30435d;background:#142338;border-radius:13px;min-width:0}
#tbBetaAdmin .tb-beta-row:hover{border-color:#4a6483}
#tbBetaAdmin .tb-beta-version{display:grid;gap:4px;font-size:17px;font-weight:800}
#tbBetaAdmin .tb-beta-version small{font-size:12px;color:#9bb0cb;font-weight:500}
#tbBetaAdmin .tb-beta-badge{padding:6px 9px;font-size:11px;white-space:normal;max-width:100%;background:#3c3021;color:#fbd38c}
#tbBetaAdmin .tb-beta-badge.released{background:#123d34;color:#a0efcc}
#tbBetaAdmin .tb-beta-link{font-size:12px;color:#b7c9df;line-height:1.5;white-space:normal;overflow-wrap:anywhere;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}
#tbBetaAdmin .tb-beta-actions{gap:7px;flex-wrap:wrap;justify-content:flex-end}
#tbBetaAdmin .tb-beta-edit,#tbBetaAdmin .tb-beta-delete{min-height:40px;font-size:12px;padding:8px 13px}
#tbBetaAdmin .tb-beta-edit{background:#243a55;border-color:#3d5779;color:#e5effc}
#tbBetaAdmin .tb-beta-delete{color:#ffb5c0}
#tbBetaAdmin .tb-beta-status{min-height:24px;font-size:13px;line-height:1.5;margin:12px 0;color:#a9bad0;overflow-wrap:anywhere}
#tbBetaAdmin .tb-beta-status.ok{color:#9be5be}
#tbBetaAdmin .tb-beta-status.error{color:#ffb5c0}
#tbBetaAdmin .tb-beta-empty{font-size:13px;padding:24px 15px;line-height:1.65}
#tbBetaAdmin .tb-c-beta-editor{padding:12px;border-color:#3a4e6b;background:#0e1a2c}
#tbBetaAdmin .tb-c-beta-editor summary{background:#203653;border-color:#486687}
#tbBetaAdmin .tb-c-beta-editor-copy strong{font-size:15px}
#tbBetaAdmin .tb-c-beta-editor-copy small{font-size:12px}
#tbBetaAdmin .tb-beta-form{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,.8fr) minmax(0,1fr);gap:14px;margin:15px 0 0}
#tbBetaAdmin .tb-beta-field.link{grid-column:1/-1}
#tbBetaAdmin .tb-beta-field label{font-size:12px;color:#bbcae0}
#tbBetaAdmin .tb-beta-field input,#tbBetaAdmin .tb-beta-field select{font-size:14px;min-height:46px;background:#0a1526}
#tbBetaAdmin .tb-beta-save,#tbBetaAdmin .tb-beta-cancel{font-size:13px;min-height:44px;width:auto}
#tbBetaAdmin .tb-beta-save{background:#367d93;color:white}
#tbBetaAdmin .tb-beta-note{font-size:12px;color:#a5b7ce;line-height:1.6}
#tbBetaAdmin :is(input,select,button,a,summary):focus-visible{outline:2px solid #83e3e3;outline-offset:3px}
@media(max-width:1050px){#tbBetaAdmin .tb-beta-row{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}}
@media(max-width:650px){#tbBetaAdmin .tb-beta-head{flex-direction:row}#tbBetaAdmin .tb-beta-head>div:first-child{flex-basis:100%}#tbBetaAdmin .tb-beta-open{width:auto;flex:1 1 135px;white-space:normal}#tbBetaAdmin .tb-beta-metrics{gap:7px}#tbBetaAdmin .tb-beta-metric{padding:10px 8px;gap:7px}#tbBetaAdmin .tb-beta-metric small{font-size:10px;line-height:1.4}#tbBetaAdmin .tb-beta-metric strong{font-size:24px}#tbBetaAdmin .tb-beta-toolbar h4{flex-basis:100%}#tbBetaAdmin .tb-beta-toolbar input{max-width:none;flex-basis:100%}#tbBetaAdmin .tb-beta-toolbar select{width:100%}#tbBetaAdmin .tb-beta-row{padding:12px;grid-template-columns:minmax(0,1fr) auto;gap:10px}#tbBetaAdmin .tb-beta-link,#tbBetaAdmin .tb-beta-actions{grid-column:1/-1}#tbBetaAdmin .tb-beta-actions{display:grid;grid-template-columns:1fr 1fr}#tbBetaAdmin .tb-beta-form{grid-template-columns:minmax(0,1fr)}#tbBetaAdmin .tb-c-beta-editor summary{flex-wrap:wrap}#tbBetaAdmin .tb-c-beta-editor-action{margin-left:auto}#tbBetaAdmin .tb-beta-save,#tbBetaAdmin .tb-beta-cancel{width:100%}}
`;
    document.head.appendChild(node);
  }

  function status(message,type="",state=""){
    const el=$("tbBetaStatus");if(!el)return;
    el.textContent=message||"";el.className=`tb-beta-status ${type}`;
    el.dataset.state=state||(type==="error"?"error":type==="ok"?"success":"loading");
  }
  async function api(method="GET",body){
    const auth=token();
    if(!auth)throw new Error("Chưa đăng nhập quản trị. Hãy đăng nhập rồi thử lại.");
    const headers={Authorization:`Bearer ${auth}`};
    if(body!==undefined)headers["Content-Type"]="application/json";
    const response=await fetch("/api/v71/admin/beta-versions",{method,headers,body:body===undefined?undefined:JSON.stringify(body),cache:"no-store"});
    const data=await response.json().catch(()=>({}));
    if(response.status===401)throw new Error("Phiên đăng nhập không hợp lệ hoặc đã hết hạn. Hãy đăng nhập lại; dữ liệu đang nhập chưa bị xóa.");
    if(response.status===403)throw new Error("Không đủ quyền để xem hoặc thay đổi phiên bản Beta.");
    if(!response.ok||data.ok===false)throw new Error(data.message||`Yêu cầu thất bại (${response.status}).`);
    return data;
  }
  function render(){
    const list=$("tbBetaList");if(!list)return;
    list.replaceChildren();
    for(const [id,value] of [["tbBetaTotal",rows?.length],["tbBetaReleased",rows?.filter(r=>r.status==="released").length],["tbBetaUpcoming",rows?.filter(r=>r.status==="coming_soon").length]]){if($(id))$(id).textContent=rows===null?"—":String(value);}
    const search=$("tbBetaSearch"),filter=$("tbBetaFilter"),count=$("tbBetaFilterCount");
    if(search)search.disabled=rows===null;
    if(filter)filter.disabled=rows===null;
    if(count)count.textContent="";
    if(rows===null){const e=document.createElement("div");e.className="tb-beta-empty";e.textContent="Chưa có dữ liệu đã xác thực. Chọn Tải lại sau khi đăng nhập hoặc kiểm tra kết nối.";list.appendChild(e);return;}
    if(!rows.length){const e=document.createElement("div");e.className="tb-beta-empty";e.textContent="Tải thành công: chưa có phiên bản Beta nào.";list.appendChild(e);return;}
    const term=(search?.value||"").trim().toLowerCase(),state=filter?.value||"all";
    const visible=rows.filter(row=>(state==="all"||row.status===state)&&[row.version,row.arch,row.major].some(value=>String(value||"").toLowerCase().includes(term)));
    if(count)count.textContent=visible.length+" / "+rows.length+" phiên bản";
    if(!visible.length){const e=document.createElement("div");e.className="tb-beta-empty";e.textContent="Không tìm thấy phiên bản phù hợp.";list.append(e);return;}
    const groups=new Map();
    visible.forEach(row=>{
      const major=String(row.major||String(row.version||"").split(".").slice(0,2).join(".")||"Khác");
      let group=groups.get(major);
      if(!group){group=document.createElement("section");group.className="tb-beta-group";const h=document.createElement("h5");h.className="tb-beta-group-title";h.textContent=major;group.append(h);groups.set(major,group);list.append(group);}

      const item=document.createElement("article");item.className="tb-beta-row";
      const v=document.createElement("div");v.className="tb-beta-version";v.textContent=row.version;const arch=document.createElement("small");arch.textContent=row.arch||"—";v.append(arch);
      const badge=document.createElement("span");badge.className=`tb-beta-badge ${row.status==="released"?"released":""}`;badge.textContent=row.status==="released"?"Đã phát hành":"Sắp ra mắt";
      const link=document.createElement("div");link.className="tb-beta-link";link.textContent=row.download_url||"Chưa có link tải";link.title=row.download_url||"";
      const actions=document.createElement("div");actions.className="tb-beta-actions";
      const edit=document.createElement("button");edit.type="button";edit.className="tb-beta-edit";edit.textContent="Sửa";edit.dataset.editBeta=row.id;edit.setAttribute("aria-label","Sửa "+row.version);
      const del=document.createElement("button");del.type="button";del.className="tb-beta-delete";del.textContent="Xóa";del.dataset.deleteBeta=row.id;del.setAttribute("aria-label","Xóa "+row.version);
      actions.append(edit,del);item.append(v,badge,link,actions);group.appendChild(item);
    });
  }
  async function load(){
    if(loading)return;
    rows=null;render();
    if(!token())return status("Chưa đăng nhập quản trị. Hãy đăng nhập rồi tải lại danh sách.","error","unauthenticated");
    loading=true;
    const reload=$("tbBetaReload");if(reload)reload.disabled=true;
    status("Đang tải phiên bản…","","loading");
    try{
      const data=await api();
      if(!Array.isArray(data.versions))throw new Error("API không trả danh sách phiên bản hợp lệ.");
      rows=data.versions;render();
      status(`${rows.length} phiên bản Beta đã tải thành công.`,"ok",rows.length?"success":"empty");
    }catch(error){status(error.message||"Không tải được phiên bản. Thử lại khi có kết nối.","error","error");}
    finally{loading=false;if(reload)reload.disabled=false;}
  }
  function reset(){
    editingId="";
    $("tbBetaForm")?.reset();
    if($("tbBetaArch"))$("tbBetaArch").value="x64";
    if($("tbBetaState"))$("tbBetaState").value="coming_soon";
    if($("tbBetaSave"))$("tbBetaSave").textContent="Thêm phiên bản";
    $("tbBetaCancel")?.classList.remove("show");
    toggleLink();
  }
  function toggleLink(){
    const released=$("tbBetaState")?.value==="released";
    const input=$("tbBetaLink");if(!input)return;
    input.disabled=!released;
    input.placeholder=released?"Dán link APK tại đây":"Không cần link khi đang Sắp ra mắt";
    if(!released)input.value="";
  }
  function edit(id){
    const row=Array.isArray(rows)?rows.find(x=>x.id===id):null;if(!row)return;
    editingId=id;$("tbBetaVersion").value=row.version||"";$("tbBetaArch").value=row.arch||"x64";$("tbBetaState").value=row.status||"coming_soon";$("tbBetaLink").value=row.download_url||"";
    $("tbBetaSave").textContent="Lưu thay đổi";$("tbBetaCancel").classList.add("show");toggleLink();$("tbBetaVersion").focus();
  }
  async function remove(id){
    const row=Array.isArray(rows)?rows.find(x=>x.id===id):null;if(!row||!confirm(`Xóa ${row.version} khỏi danh sách beta?`))return;
    status(`Đang xóa ${row.version}…`);
    try{const data=await api("DELETE",{id});rows=data.versions||[];render();if(editingId===id)reset();status(`✓ Đã xóa ${row.version}.`,"ok");}
    catch(error){status(error.message||"Không xóa được phiên bản.","error");}
  }
  async function submit(event){
    event.preventDefault();
    const button=$("tbBetaSave"),body={version:$("tbBetaVersion").value.trim(),arch:$("tbBetaArch").value.trim(),status:$("tbBetaState").value,download_url:$("tbBetaLink").value.trim()};
    if(editingId)body.id=editingId;
    button.disabled=true;status(editingId?"Đang lưu thay đổi…":"Đang thêm phiên bản…");
    try{
      const data=await api(editingId?"PATCH":"POST",body);rows=data.versions||[];render();
      const name=body.version.toUpperCase();reset();status(`✓ Đã lưu ${name}. Trang Bản cập nhật sẽ tự đồng bộ.`,"ok");
    }catch(error){status(error.message||"Không lưu được phiên bản.","error");}
    finally{button.disabled=false;}
  }
  function field(labelText,input,className=""){
    const wrap=document.createElement("div");wrap.className=`tb-beta-field ${className}`;
    const label=document.createElement("label");label.textContent=labelText;label.htmlFor=input.id;wrap.append(label,input);return wrap;
  }
  function inject(){
    if($("tbBetaAdmin"))return true;
    const panel=document.querySelector('[data-view-panel="content"]')||document.querySelector('[data-view-panel="posts"]');
    if(!panel)return false;
    const box=document.createElement("section");box.className="tb-beta-admin";box.id="tbBetaAdmin";
    const head=document.createElement("div");head.className="tb-beta-head";
    head.innerHTML='<div><span class="eyebrow">PUBG MOBILE BETA</span><h3>Quản lý phiên bản Beta</h3><p>Theo dõi và quản lý các bản thử nghiệm PUBG Mobile.</p></div>';
    const reload=document.createElement("button");reload.type="button";reload.className="tb-beta-open";reload.id="tbBetaReload";reload.textContent="Tải lại danh sách";reload.addEventListener("click",load);
    const open=document.createElement("a");open.className="tb-beta-open";open.href="/ban-cap-nhat";open.target="_blank";open.rel="noopener";open.textContent="Xem trang Beta ↗";head.append(reload,open);

    const form=document.createElement("form");form.className="tb-beta-form";form.id="tbBetaForm";
    const version=document.createElement("input");version.id="tbBetaVersion";version.required=true;version.placeholder="V4.8.1";version.autocomplete="off";
    const arch=document.createElement("input");arch.id="tbBetaArch";arch.value="x64";arch.placeholder="x64";
    const state=document.createElement("select");state.id="tbBetaState";state.innerHTML='<option value="coming_soon">Sắp ra mắt</option><option value="released">Đã phát hành</option>';
    const link=document.createElement("input");link.id="tbBetaLink";link.type="url";link.placeholder="Không cần link khi đang Sắp ra mắt";
    const save=document.createElement("button");save.type="submit";save.className="tb-beta-save";save.id="tbBetaSave";save.textContent="Thêm phiên bản";
    const cancel=document.createElement("button");cancel.type="button";cancel.className="tb-beta-cancel";cancel.id="tbBetaCancel";cancel.textContent="Hủy sửa";
    form.append(field("PHIÊN BẢN",version),field("KIẾN TRÚC",arch),field("TRẠNG THÁI",state),field("LINK APK",link,"link"),save,cancel);

    const note=document.createElement("div");note.className="tb-beta-note";note.textContent="Ví dụ: nhập V4.8.1 thì website tự tạo nhóm V4.8. Phiên bản cao nhất sẽ được mở mặc định.";
    const stat=document.createElement("div");stat.className="tb-beta-status";stat.id="tbBetaStatus";stat.setAttribute("role","status");stat.setAttribute("aria-live","polite");
    const list=document.createElement("div");list.className="tb-beta-list";list.id="tbBetaList";
    const metrics=document.createElement("div");metrics.className="tb-beta-metrics";
    for(const [id,label] of [["tbBetaTotal","Tổng phiên bản"],["tbBetaReleased","Đã phát hành"],["tbBetaUpcoming","Sắp ra mắt"]]){
      const card=document.createElement("div");card.className="tb-beta-metric";
      const caption=document.createElement("small");caption.textContent=label;
      const value=document.createElement("strong");value.id=id;value.textContent="—";card.append(caption,value);metrics.append(card);
    }
    const toolbar=document.createElement("div");toolbar.className="tb-beta-toolbar";
    toolbar.innerHTML='<h4>Danh sách phiên bản</h4><input id="tbBetaSearch" type="search" aria-label="Tìm phiên bản Beta" placeholder="Tìm phiên bản, kiến trúc…"><select id="tbBetaFilter" aria-label="Lọc trạng thái"><option value="all">Tất cả trạng thái</option><option value="released">Đã phát hành</option><option value="coming_soon">Sắp ra mắt</option></select>';
    const count=document.createElement("p");count.className="tb-beta-filter-count";count.id="tbBetaFilterCount";count.setAttribute("aria-live","polite");
    box.append(head,metrics,stat,toolbar,count,form,list,note);
    toolbar.querySelector("input").addEventListener("input",render);
    toolbar.querySelector("select").addEventListener("change",render);

    const title=panel.querySelector(".section-title");if(title)title.insertAdjacentElement("afterend",box);else panel.prepend(box);
    state.addEventListener("change",toggleLink);cancel.addEventListener("click",reset);form.addEventListener("submit",submit);
    list.addEventListener("click",event=>{const e=event.target.closest("[data-edit-beta]");if(e)edit(e.dataset.editBeta);const d=event.target.closest("[data-delete-beta]");if(d)remove(d.dataset.deleteBeta);});
    toggleLink();load();return true;
  }

  style();let tries=0;const boot=()=>{inject();if(++tries<100&&!$("tbBetaAdmin"))setTimeout(boot,150);};
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",boot,{once:true});else boot();
})();
