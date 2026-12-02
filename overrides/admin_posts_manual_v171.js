/* TrainingBot Admin - manual post creator v172 */
(()=>{
  "use strict";
  const TOKEN_KEYS=["tb-admin-center-token-v2","tb-admin-center-token-v1","tb-cloud-admin-token-v40","tb-cloud-admin-token-v39"];
  const $=id=>document.getElementById(id);
  const token=()=>TOKEN_KEYS.map(key=>sessionStorage.getItem(key)).find(Boolean)||"";
  const slugify=value=>String(value||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/đ/gi,"d").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-+|-+$/g,"").slice(0,72)||"bai-viet";
  const extFor=file=>({"image/png":"png","image/webp":"webp","image/gif":"gif","image/avif":"avif"}[file?.type]||"jpg");
  const make=(tag,className,text)=>{const el=document.createElement(tag);if(className)el.className=className;if(text!==undefined)el.textContent=text;return el;};
  let postsCache=[],hasPosts=false,postDirty=false,postSaving=false;
  const modalOpen=()=>!!$("tbManualPostModal")?.classList.contains("open");

  function addStyle(){
    if($("tbManualPostStyle"))return;
    const style=document.createElement("style");style.id="tbManualPostStyle";style.textContent=`
.tb-post-create-btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:42px;padding:0 16px;border:0;border-radius:12px;background:linear-gradient(135deg,#745cff,#2acbea);color:#fff;font-weight:900;cursor:pointer;white-space:nowrap;box-shadow:0 12px 30px rgba(72,103,255,.18)}
.tb-post-create-btn:hover{transform:translateY(-1px);filter:brightness(1.08)}
.tb-post-modal{position:fixed;inset:0;z-index:99999;display:none;align-items:center;justify-content:center;padding:24px;background:rgba(2,6,18,.78);backdrop-filter:blur(8px)}.tb-post-modal.open{display:flex}
.tb-post-dialog{width:min(860px,100%);max-height:min(880px,94vh);overflow:auto;border:1px solid #27344d;border-radius:20px;background:#0b1220;box-shadow:0 30px 90px rgba(0,0,0,.5)}
.tb-post-dialog-head{position:sticky;top:0;z-index:2;display:flex;align-items:center;justify-content:space-between;gap:12px;padding:17px 20px;border-bottom:1px solid #202c43;background:#0b1220}.tb-post-dialog-head h3{margin:0;font-size:20px}.tb-post-close{width:38px;height:38px;border:1px solid #2a3750;border-radius:10px;background:#111b2e;color:#cbd5e1;font-size:20px;cursor:pointer}
.tb-post-form{display:grid;gap:15px;padding:20px}.tb-post-grid{display:grid;grid-template-columns:1fr 240px;gap:13px}.tb-post-field{display:grid;gap:7px}.tb-post-field label{color:#9aa9c1;font-size:11px;font-weight:800}.tb-post-field input,.tb-post-field select,.tb-post-field textarea{width:100%;box-sizing:border-box;border:1px solid #2a3750;border-radius:11px;background:#071022;color:#fff;padding:11px 12px;outline:none;font:inherit}.tb-post-field input:focus,.tb-post-field select:focus,.tb-post-field textarea:focus{border-color:#745cff}.tb-post-field textarea{min-height:280px;resize:vertical;line-height:1.6}.tb-post-help{color:#6f809a;font-size:10px;line-height:1.5}.tb-post-actions{display:flex;align-items:center;justify-content:flex-end;gap:10px;padding-top:4px}.tb-post-cancel,.tb-post-submit{min-height:42px;padding:0 16px;border-radius:11px;font-weight:900;cursor:pointer}.tb-post-cancel{border:1px solid #2a3750;background:#111b2e;color:#cbd5e1}.tb-post-submit{border:0;background:linear-gradient(135deg,#745cff,#2acbea);color:#fff}.tb-post-submit:disabled{opacity:.55;cursor:wait}.tb-post-status{min-height:20px;color:#91a0b7;font-size:11px}.tb-post-status.error{color:#fda4af}.tb-post-status.ok{color:#86efac}.tb-post-status a{color:#aef5ff;font-weight:900}
.tb-post-manager{margin:0 0 14px;padding:16px;border:1px solid #202c43;border-radius:16px;background:#0b1220}.tb-post-manager-head{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:10px}.tb-post-manager-head h3{margin:0;font-size:16px}.tb-post-manager-head small{display:block;margin-top:4px;color:#75849d;font-size:10px}.tb-post-refresh{min-height:34px;padding:0 11px;border:1px solid #2a3750;border-radius:9px;background:#111b2e;color:#cbd5e1;font-weight:800;cursor:pointer}.tb-post-manager-status{min-height:16px;margin:4px 0 8px;color:#7888a2;font-size:10px}.tb-post-manager-status.error{color:#fda4af}.tb-post-manager-status.ok{color:#86efac}.tb-post-list{display:grid;gap:8px}.tb-post-row{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:12px;align-items:center;padding:12px;border:1px solid #202c43;border-radius:12px;background:#071022}.tb-post-row h4{margin:0 0 5px;font-size:12px}.tb-post-row p{margin:0;color:#74839c;font-size:9px!important}.tb-post-row-actions{display:flex;gap:7px}.tb-post-open,.tb-post-delete{display:inline-flex;align-items:center;justify-content:center;min-height:34px;padding:0 11px;border-radius:9px;font-size:10px;font-weight:900;text-decoration:none;cursor:pointer}.tb-post-open{border:1px solid #2a3750;background:#111b2e;color:#cbd5e1}.tb-post-delete{border:1px solid rgba(244,63,94,.34);background:rgba(244,63,94,.09);color:#fda4af}.tb-post-delete:disabled{opacity:.5;cursor:wait}.tb-post-empty{padding:18px;border:1px dashed #26344d;border-radius:12px;color:#7e8da7;text-align:center;font-size:10px}
@media(max-width:720px){.tb-post-modal{padding:10px}.tb-post-dialog{max-height:96vh}.tb-post-grid{grid-template-columns:1fr}.tb-post-actions{display:grid;grid-template-columns:1fr 1fr}.tb-post-create-btn{width:100%;margin-top:12px}.tb-post-field textarea{min-height:230px}.tb-post-manager-head{align-items:stretch;flex-direction:column}.tb-post-refresh{width:100%}.tb-post-row{grid-template-columns:1fr}.tb-post-row-actions{display:grid;grid-template-columns:1fr 1fr}.tb-post-open,.tb-post-delete{width:100%;box-sizing:border-box}}
\n.tb-post-filters{display:grid;grid-template-columns:minmax(0,1fr) 190px;gap:9px;margin:10px 0}.tb-post-filters input,.tb-post-filters select{min-height:44px;min-width:0;border:1px solid #35445d;border-radius:10px;padding:10px;background:#091426;color:#e2e8f0}.tb-post-open.disabled{pointer-events:none;opacity:.55}.tb-post-actions{flex-wrap:wrap}@media(max-width:720px){.tb-post-filters{grid-template-columns:1fr}}\n
/* Admin Posts workspace polish — selectors are scoped to the post manager/modal. */
#tbPostManager{padding:22px;border-color:#2b3d57;border-radius:18px;background:linear-gradient(145deg,#101e31,#0b1627);box-shadow:0 14px 36px rgba(0,0,0,.12)}
#tbPostManager .tb-post-manager-head{align-items:center;margin-bottom:18px}
#tbPostManager .tb-post-manager-head h3{font-size:21px;letter-spacing:-.02em;color:#f2f6ff}
#tbPostManager .tb-post-manager-head small{margin-top:6px;color:#a8bad2;font-size:12px;line-height:1.55}
#tbPostManager .tb-post-refresh{min-height:40px;padding:0 15px;border-color:#405875;background:#1a2c43;color:#e5effb;font-size:12px}
#tbPostManager .tb-post-refresh:hover{border-color:#6c8bab;background:#223a56}
#tbPostManager .tb-post-overview{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;margin:0 0 20px}
#tbPostManager .tb-post-stat{display:flex;align-items:center;gap:13px;min-width:0;padding:15px 16px;border:1px solid #30445f;border-radius:14px;background:#14253b}
#tbPostManager .tb-post-stat-icon{display:grid;place-items:center;flex:0 0 38px;width:38px;height:38px;border:1px solid #405978;border-radius:11px;background:#1b3450;color:#b9d6f1;font-size:17px;font-weight:800}
#tbPostManager .tb-post-stat-copy{display:grid;gap:4px;min-width:0}
#tbPostManager .tb-post-stat-copy small{color:#b2c3d8;font-size:11px;line-height:1.35}
#tbPostManager .tb-post-stat-copy strong{color:#f4f8ff;font-size:27px;line-height:1.05;font-variant-numeric:tabular-nums}
#tbPostManager #tbPostCountPublished{color:#91e4bd}
#tbPostManager #tbPostCountDraft{color:#f3cc87}
#tbPostManager .tb-post-filters{grid-template-columns:minmax(0,1fr) 210px;gap:10px;margin:0 0 12px}
#tbPostManager .tb-post-filters input,#tbPostManager .tb-post-filters select{min-height:46px;border-color:#344a65;border-radius:11px;background:#091629;color:#edf4ff;font-size:13px}
#tbPostManager .tb-post-filters input::placeholder{color:#8498b2}
#tbPostManager .tb-post-manager-status{min-height:22px;margin:8px 0 12px;color:#a8bad1;font-size:12px;line-height:1.5}
#tbPostManager .tb-post-manager-status.ok{color:#98e4bc}
#tbPostManager .tb-post-manager-status.error{color:#ffb7c0}
#tbPostManager .tb-post-list{gap:10px}
#tbPostManager .tb-post-row{grid-template-columns:minmax(0,1fr) minmax(200px,auto);gap:18px;padding:16px 17px;border-color:#2a3d57;border-radius:14px;background:#122239;transition:border-color .16s,background .16s,transform .16s}
#tbPostManager .tb-post-row:hover{border-color:#4b6686;background:#172b44;transform:translateY(-1px)}
#tbPostManager .tb-post-row-copy{display:grid;gap:9px;min-width:0}
#tbPostManager .tb-post-row h4{margin:0;color:#f3f7ff;font-size:15px;font-weight:800;line-height:1.45;overflow-wrap:anywhere}
#tbPostManager .tb-post-row-meta{display:flex;align-items:center;flex-wrap:wrap;gap:7px}
#tbPostManager .tb-post-state,#tbPostManager .tb-post-category,#tbPostManager .tb-post-date{display:inline-flex;align-items:center;min-height:25px;padding:4px 9px;border-radius:999px;font-size:10px;font-weight:750;line-height:1.25}
#tbPostManager .tb-post-state.published{border:1px solid rgba(52,211,153,.25);background:rgba(16,185,129,.1);color:#a7f3d0}
#tbPostManager .tb-post-state.draft{border:1px solid rgba(245,158,11,.25);background:rgba(245,158,11,.1);color:#fcd58f}
#tbPostManager .tb-post-category{border:1px solid #354b66;background:#192d45;color:#c4d5e9}
#tbPostManager .tb-post-date{padding-left:2px;background:transparent;color:#93a8c1;font-weight:550}
#tbPostManager .tb-post-row-actions{display:grid;grid-template-columns:repeat(2,minmax(94px,1fr));align-content:center;gap:8px;min-width:200px}
#tbPostManager .tb-post-row-actions :is(.tb-post-open,.tb-post-delete,.tb-post-edit,.tb-post-feature){width:100%;min-height:40px;box-sizing:border-box;padding:7px 10px;border-radius:10px;font-size:11px;line-height:1.25;white-space:normal}
#tbPostManager .tb-post-open{border-color:#405b79;background:#1c3450;color:#e1edfb}
#tbPostManager .tb-post-open:hover{border-color:#6d8eae;background:#254462}
#tbPostManager .tb-post-delete{border-color:rgba(251,113,133,.3);background:rgba(190,24,93,.1);color:#ffb5c0}
#tbPostManager .tb-post-delete:hover:not(:disabled){background:rgba(190,24,93,.2)}
#tbPostManager .tb-post-empty{padding:28px 18px;border-color:#3a506c;border-radius:13px;color:#b0c1d7;font-size:13px;line-height:1.6}
#tbPostManager :is(input,select,button,a):focus-visible{outline:2px solid #7dd3fc;outline-offset:3px}
#tbManualPostModal .tb-post-dialog{width:min(960px,100%);max-height:94dvh;border-color:#344964;border-radius:20px;background:#0e1a2b}
#tbManualPostModal .tb-post-dialog-head{padding:20px 24px;border-color:#2a3e58;background:#101f33}
#tbManualPostModal .tb-post-dialog-head h3{color:#f4f8ff;font-size:22px;font-weight:850;letter-spacing:-.02em}
#tbManualPostModal .tb-post-close{width:42px;height:42px;border-color:#405875;background:#1a2d44;color:#e5effb}
#tbManualPostModal .tb-post-form{gap:17px;padding:24px}
#tbManualPostModal .tb-post-grid{grid-template-columns:minmax(0,1fr) minmax(210px,.65fr);gap:15px}
#tbManualPostModal .tb-post-field{gap:8px}
#tbManualPostModal .tb-post-field label{color:#c0d0e4;font-size:11px;letter-spacing:.045em}
#tbManualPostModal .tb-post-field :is(input,select,textarea){min-height:46px;border-color:#354b66;border-radius:11px;background:#091629;color:#f1f6fd;font-size:14px}
#tbManualPostModal .tb-post-field :is(input,select,textarea):focus{border-color:#60a5fa;box-shadow:0 0 0 3px rgba(96,165,250,.12)}
#tbManualPostModal .tb-post-field textarea{min-height:340px;line-height:1.75}
#tbManualPostModal .tb-post-help{color:#9aadc5;font-size:11px;line-height:1.55}
#tbManualPostModal .tb-post-actions{gap:9px;padding-top:8px}
#tbManualPostModal .tb-post-cancel,#tbManualPostModal .tb-post-submit{min-height:44px;padding:0 18px;border-radius:10px;font-size:12px}
#tbManualPostModal .tb-post-cancel{border-color:#405875;background:#1a2d44;color:#e1ebf8}
#tbManualPostModal .tb-post-submit{background:linear-gradient(135deg,#347fa1,#3675ba);box-shadow:0 8px 20px rgba(36,111,167,.18)}
#tbManualPostModal .tb-post-status{font-size:12px;line-height:1.55}
@media(max-width:900px){
 #tbPostManager{padding:17px}
 #tbPostManager .tb-post-row{grid-template-columns:minmax(0,1fr);gap:13px}
 #tbPostManager .tb-post-row-actions{min-width:0;grid-template-columns:repeat(2,minmax(0,1fr))}
}
@media(max-width:650px){
 #tbPostManager{padding:14px;border-radius:15px}
 #tbPostManager .tb-post-manager-head{align-items:stretch;flex-direction:column}
 #tbPostManager .tb-post-manager-head h3{font-size:19px}
 #tbPostManager .tb-post-refresh{width:100%}
 #tbPostManager .tb-post-overview{gap:7px}
 #tbPostManager .tb-post-stat{display:grid;gap:8px;padding:10px 9px;border-radius:12px}
 #tbPostManager .tb-post-stat-icon{width:30px;height:30px;flex-basis:30px;font-size:14px}
 #tbPostManager .tb-post-stat-copy small{font-size:10px}
 #tbPostManager .tb-post-stat-copy strong{font-size:23px}
 #tbPostManager .tb-post-filters{grid-template-columns:minmax(0,1fr)}
 #tbPostManager .tb-post-row{padding:13px}
 #tbPostManager .tb-post-row h4{font-size:14px}
 #tbPostManager .tb-post-row-actions{grid-template-columns:repeat(2,minmax(0,1fr))!important}
 #tbManualPostModal{padding:8px}
 #tbManualPostModal .tb-post-dialog{max-height:98dvh;border-radius:15px}
 #tbManualPostModal .tb-post-dialog-head{padding:15px}
 #tbManualPostModal .tb-post-form{gap:14px;padding:15px}
 #tbManualPostModal .tb-post-grid{grid-template-columns:minmax(0,1fr)}
 #tbManualPostModal .tb-post-field textarea{min-height:260px}
 #tbManualPostModal .tb-post-actions{display:grid;grid-template-columns:repeat(2,minmax(0,1fr))}
 #tbManualPostModal .tb-post-actions .tb-post-cancel:first-child{grid-column:1/-1}
}
@media(prefers-reduced-motion:reduce){#tbPostManager .tb-post-row{transition:none}#tbPostManager .tb-post-row:hover{transform:none}}
`;document.head.appendChild(style);
  }

  function field(labelText,input,help){
    const wrap=make("div","tb-post-field");wrap.append(make("label","",labelText),input);if(help)wrap.append(make("div","tb-post-help",help));return wrap;
  }

  function buildModal(){
    if($("tbManualPostModal"))return;
    const modal=make("div","tb-post-modal");modal.id="tbManualPostModal";
    const dialog=make("div","tb-post-dialog");dialog.setAttribute("role","dialog");dialog.setAttribute("aria-modal","true");
    const head=make("div","tb-post-dialog-head");head.append(make("h3","","Tạo bài đăng"));const x=make("button","tb-post-close","×");x.type="button";x.dataset.closePost="1";head.append(x);
    const form=make("form","tb-post-form");form.id="tbManualPostForm";
    const title=document.createElement("input");title.id="tbPostTitle";title.maxLength=180;title.required=true;title.placeholder="Nhập tiêu đề bài viết";
    const summary=document.createElement("input");summary.id="tbPostSummary";summary.maxLength=260;summary.placeholder="Bỏ trống để tự lấy từ nội dung";
    const category=document.createElement("select");category.id="tbPostCategory";["Tin mới","Bản cập nhật","Giải đấu & Esports","Cộng đồng","Hướng dẫn"].forEach(value=>{const option=document.createElement("option");option.value=value;option.textContent=value;category.appendChild(option);});
    const cover=document.createElement("input");cover.id="tbPostCover";cover.type="file";cover.accept="image/png,image/jpeg,image/webp,image/gif,image/avif";
    const content=document.createElement("textarea");content.id="tbPostContent";content.required=true;content.placeholder="Viết nội dung ở đây...\n\n## Tiêu đề phụ\nNội dung đoạn văn\n\n- Gạch đầu dòng";
    const grid=make("div","tb-post-grid");grid.append(field("MÔ TẢ NGẮN",summary),field("CHUYÊN MỤC",category));
    const status=make("div","tb-post-status");status.id="tbPostStatus";
    const actions=make("div","tb-post-actions");const cancel=make("button","tb-post-cancel","Hủy");cancel.type="button";cancel.dataset.closePost="1";const draft=make("button","tb-post-cancel","Lưu nháp");draft.type="submit";draft.id="tbPostDraftSubmit";draft.dataset.postStatus="draft";const submit=make("button","tb-post-submit","Xuất bản");submit.type="submit";submit.id="tbPostSubmit";submit.dataset.postStatus="published";actions.append(cancel,draft,submit);
    form.append(field("TIÊU ĐỀ *",title),grid,field("ẢNH BÌA",cover,"Có thể bỏ trống. Ảnh được lưu vào kho ảnh hiện có của TrainingBot."),field("NỘI DUNG *",content,"Dùng ## cho tiêu đề phụ, - cho gạch đầu dòng, **chữ** để in đậm."),status,actions);
    dialog.append(head,form);modal.appendChild(dialog);document.body.appendChild(modal);
    modal.addEventListener("click",event=>{if(event.target===modal||event.target.closest("[data-close-post]"))closeModal();});
    form.addEventListener("input",()=>{postDirty=true;});
    form.addEventListener("change",()=>{postDirty=true;});
    form.addEventListener("submit",publish);
  }

  function setStatus(message,type="",link=""){
    const el=$("tbPostStatus");if(!el)return;el.className=`tb-post-status ${type}`;el.replaceChildren(document.createTextNode(message||""));
    if(link){el.append(document.createTextNode(" "));const a=make("a","","Mở bài ↗");a.href=link;a.target="_blank";a.rel="noopener";el.appendChild(a);}
  }
  function managerStatus(message,type=""){
    const el=$("tbPostManagerStatus");if(!el)return;el.textContent=message||"";el.className=`tb-post-manager-status ${type}`;el.dataset.state=type==="error"?"error":type==="ok"?"success":"loading";
  }
  function openModal(){buildModal();$("tbManualPostModal").classList.add("open");setTimeout(()=>$("tbPostTitle")?.focus(),0);}
  function closeModal(){if(postSaving)return;if(postDirty&&!confirm("Bài đang soạn chưa được lưu. Bạn muốn đóng và bỏ thay đổi?"))return;$("tbManualPostModal")?.classList.remove("open");}
  window.addEventListener("beforeunload",event=>{if(!modalOpen()||!postDirty)return;event.preventDefault();event.returnValue="";});

  async function uploadCover(file,title){
    if(!file)return "";
    if(file.size>12*1024*1024)throw new Error("Ảnh bìa vượt quá 12 MB.");
    const target=`/user-posts/${slugify(title)}-${Date.now()}.${extFor(file)}`;
    const formData=new FormData();formData.set("target",target);formData.set("file",file);
    const response=await fetch("/api/v71/admin/image-replace",{method:"POST",headers:{Authorization:`Bearer ${token()}`},body:formData});
    const data=await response.json().catch(()=>null);
    if(!response.ok||data?.ok!==true){
      const message=data?.message||(
        response.status===413?"Ảnh vượt giới hạn tải lên của máy chủ.":
        response.status===401?"Phiên quản trị đã hết hạn.":
        `Máy chủ không thể lưu ảnh bìa (HTTP ${response.status}).`);
      throw new Error(message);
    }
    return data.url||target;
  }

  function updatePostOverview(posts,loaded=true){
    const values=[
      ["tbPostCountTotal",loaded?posts.length:"—"],
      ["tbPostCountPublished",loaded?posts.filter(post=>post.status==="published").length:"—"],
      ["tbPostCountDraft",loaded?posts.filter(post=>post.status==="draft").length:"—"]
    ];
    for(const [id,value] of values){const node=$(id);if(node)node.textContent=String(value);}
  }

  function renderPosts(posts){
    const list=$("tbPostPublishedList");if(!list)return;
    list.replaceChildren();
    updatePostOverview(posts,true);
    const term=($("tbPostSearch")?.value||"").trim().toLocaleLowerCase("vi-VN");
    const state=$("tbPostStatusFilter")?.value||"all";
    const shown=(posts||[]).filter(post=>(state==="all"||post.status===state)&&(!term||[post.title,post.category,post.slug].some(v=>String(v||"").toLocaleLowerCase("vi-VN").includes(term))));
    if(!shown.length){list.append(make("div","tb-post-empty",posts?.length?"Không tìm thấy bài phù hợp bộ lọc.":"Danh sách đã tải thành công và chưa có bài viết."));return;}
    shown.forEach(post=>{
      const row=make("article","tb-post-row");
      const copy=make("div","tb-post-row-copy");
      const meta=make("div","tb-post-row-meta");
      const draft=post.status==="draft";
      meta.append(make("span",`tb-post-state ${draft?"draft":"published"}`,draft?"Bản nháp":"Đã xuất bản"));
      meta.append(make("span","tb-post-category",post.category||"Tin mới"));
      const date=new Date(draft?post.updated_at:post.published_at);
      const dateText=Number.isNaN(date.getTime())?"":date.toLocaleDateString("vi-VN");
      if(dateText)meta.append(make("span","tb-post-date",dateText));
      copy.append(meta,make("h4","",post.title||"Bài viết"));
      const actions=make("div","tb-post-row-actions");
      const open=make("a","tb-post-open",draft?"Chưa công khai":"Mở bài");
      if(draft){open.removeAttribute("href");open.setAttribute("aria-disabled","true");open.classList.add("disabled");}
      else{open.href=post.url;open.target="_blank";open.rel="noopener";}
      const del=make("button","tb-post-delete","Xóa");del.type="button";del.dataset.deletePost=post.id;del.dataset.postTitle=post.title||"Bài viết";
      if(post.id==="tb-static-flash-20261106"){del.disabled=true;del.title="Bài FLASH gốc: dùng Lưu nháp để ẩn; không thể xóa nhầm bản tĩnh.";}
      actions.append(open,del);row.append(copy,actions);list.appendChild(row);
    });
  }

  async function loadPosts(){
    const list=$("tbPostPublishedList");
    postsCache=[];hasPosts=false;
    updatePostOverview([],false);
    if(list){list.replaceChildren();list.append(make("div","tb-post-empty","Chưa tải dữ liệu bài viết đã xác thực."));}
    const auth=token();if(!auth)return managerStatus("Chưa đăng nhập quản trị. Hãy đăng nhập rồi tải lại.","error");
    managerStatus("Đang tải bài đã đăng…");
    try{
      const response=await fetch("/api/v71/admin/posts",{headers:{Authorization:`Bearer ${auth}`},cache:"no-store"});
      const data=await response.json().catch(()=>({}));
      if(response.status===401)throw new Error("Phiên đăng nhập đã hết hạn hoặc không hợp lệ. Hãy đăng nhập lại.");
      if(response.status===403)throw new Error("Tài khoản không đủ quyền xem danh sách bài viết.");
      if(!response.ok||data.ok!==true)throw new Error(data.message||"Không tải được danh sách bài.");
      if(!Array.isArray(data.posts))throw new Error("API không trả danh sách bài viết hợp lệ.");
      postsCache=data.posts;hasPosts=true;renderPosts(postsCache);
      document.dispatchEvent(new CustomEvent("tb:posts-loaded",{detail:{count:postsCache.length}}));
      managerStatus(`${data.posts.length} bài đã tải thành công.`,data.posts.length?"ok":"");
    }catch(error){
      if(list){list.replaceChildren();list.append(make("div","tb-post-empty","Không tải được danh sách. Không thể kết luận có 0 bài viết."));}
      managerStatus(error.message||"Không tải được danh sách bài.","error");
    }
  }

  async function deletePost(id,title,button){
    if(!id||!confirm(`Xóa vĩnh viễn bài “${title}”?`))return;
    button.disabled=true;managerStatus("Đang xóa bài…");
    try{
      const response=await fetch("/api/v71/admin/posts",{method:"DELETE",headers:{Authorization:`Bearer ${token()}`,"Content-Type":"application/json"},body:JSON.stringify({id})});
      const data=await response.json().catch(()=>({}));if(!response.ok||!data.ok)throw new Error(data.message||"Không xóa được bài.");
      managerStatus("✓ Đã xóa bài khỏi website.","ok");await loadPosts();
    }catch(error){managerStatus(error.message||"Không xóa được bài.","error");button.disabled=false;}
  }

  async function publish(event){
    event.preventDefault();const auth=token();if(!auth)return setStatus("Phiên quản trị không còn hợp lệ. Hãy đăng nhập lại.","error");
    const title=$("tbPostTitle").value.trim(),content=$("tbPostContent").value.trim();if(title.length<4||content.length<20)return setStatus("Cần nhập tiêu đề và nội dung đầy đủ.","error");
    const targetStatus=event.submitter?.dataset.postStatus==="draft"?"draft":"published";
    const submit=$("tbPostSubmit"),draft=$("tbPostDraftSubmit");postSaving=true;submit.disabled=true;draft.disabled=true;setStatus(targetStatus==="draft"?"Đang lưu nháp…":"Đang xuất bản…");
    try{
      const coverUrl=await uploadCover($("tbPostCover").files[0],title);
      const response=await fetch("/api/v71/admin/posts",{method:"POST",headers:{Authorization:`Bearer ${auth}`,"Content-Type":"application/json"},body:JSON.stringify({title,summary:$("tbPostSummary").value.trim(),category:$("tbPostCategory").value,content,cover_url:coverUrl,status:targetStatus})});
      const data=await response.json().catch(()=>({}));if(!response.ok||!data.ok)throw new Error(data.message||"Không đăng được bài.");
      $("tbManualPostForm").reset();postDirty=false;setStatus(targetStatus==="draft"?"✓ Đã lưu bản nháp, chưa công khai.":"✓ Đã xuất bản bài viết.","ok",data.post.url||"");loadPosts();
    }catch(error){setStatus(error.message||"Không lưu được bài.","error");}finally{postSaving=false;submit.disabled=false;draft.disabled=false;}
  }

  function inject(){
    if($("tbManualPostCreate"))return true;
    const panel=document.querySelector('[data-view-panel="posts"]');const head=panel?.querySelector(".section-title");if(!head)return false;
    const button=make("button","tb-post-create-btn","＋ Tạo bài đăng");button.id="tbManualPostCreate";button.type="button";button.addEventListener("click",openModal);head.appendChild(button);
    const manager=make("section","tb-post-manager");manager.id="tbPostManager";
    const managerHead=make("div","tb-post-manager-head");const copy=make("div","");copy.append(make("h3","","Quản lý bài viết"),make("small","","Tìm kiếm, lọc bản nháp / đã xuất bản, chỉnh sửa và quản lý bài viết."));
    const refresh=make("button","tb-post-refresh","Làm mới");refresh.type="button";refresh.addEventListener("click",loadPosts);managerHead.append(copy,refresh);
    const overview=make("div","tb-post-overview");overview.id="tbPostOverview";
    for(const [id,label,glyph] of [["tbPostCountTotal","Tổng bài viết","▤"],["tbPostCountPublished","Đã xuất bản","✓"],["tbPostCountDraft","Bản nháp","◷"]]){
      const card=make("article","tb-post-stat");
      const icon=make("span","tb-post-stat-icon",glyph);
      const statCopy=make("span","tb-post-stat-copy");
      statCopy.append(make("small","",label),make("strong","—"));statCopy.lastChild.id=id;
      card.append(icon,statCopy);overview.append(card);
    }
    const status=make("div","tb-post-manager-status");status.id="tbPostManagerStatus";status.setAttribute("role","status");status.setAttribute("aria-live","polite");const list=make("div","tb-post-list");list.id="tbPostPublishedList";
    list.addEventListener("click",event=>{const del=event.target.closest("button[data-delete-post]");if(del)deletePost(del.dataset.deletePost,del.dataset.postTitle,del);});
    const filters=make("div","tb-post-filters");
    const search=make("input","");search.id="tbPostSearch";search.type="search";search.placeholder="Tìm theo tiêu đề, chuyên mục, slug";search.setAttribute("aria-label","Tìm bài viết");
    const select=make("select","");select.id="tbPostStatusFilter";select.setAttribute("aria-label","Lọc trạng thái bài viết");
    [["all","Tất cả"],["published","Đã xuất bản"],["draft","Bản nháp"]].forEach(([value,label])=>{const option=make("option","",label);option.value=value;select.append(option);});
    search.addEventListener("input",()=>{if(hasPosts)renderPosts(postsCache);});
    select.addEventListener("change",()=>{if(hasPosts)renderPosts(postsCache);});
    filters.append(search,select);manager.append(managerHead,overview,filters,status,list);head.insertAdjacentElement("afterend",manager);loadPosts();return true;
  }

  addStyle();let tries=0;const boot=()=>{inject();if(++tries<100&&!$("tbManualPostCreate"))setTimeout(boot,150);};if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",boot,{once:true});else boot();
})();
