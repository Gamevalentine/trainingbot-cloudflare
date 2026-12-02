// Admin Posts workspace visual + interaction QA.
// All API requests are intercepted. No production APIs, D1, R2, or user data.
import assert from "node:assert/strict";
import fs from "node:fs";
import {spawn} from "node:child_process";
import {chromium} from "playwright";

for(const file of ["public/admin.html","public/admin_posts_manual_v171.js","public/admin_posts_editor_v183.js","public/admin_posts_feature_v173.js"]){
 assert(fs.existsSync(file),"Missing build asset "+file);
}
const ROOT="http://127.0.0.1:18997",TOKEN="LOCAL-POSTS-UI-QA";
const server=spawn("python3",["-m","http.server","18997","--bind","127.0.0.1","--directory","public"],{stdio:"ignore"});
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const fixture=[
 {id:"qa-published",slug:"qa-published",title:"Tin PUBG đang xuất bản",summary:"Tin thử nghiệm",content:"Nội dung kiểm thử đủ dài về PUBG và trò chơi.",rich_content:"<p>Nội dung kiểm thử đủ dài về PUBG và trò chơi.</p>",status:"published",category:"Tin mới",published_at:"2026-10-26T00:00:00Z",updated_at:"2026-10-26T00:00:00Z",cover_url:"",url:"/bai-viet/qa-published",featured_at:""},
 {id:"qa-draft",slug:"qa-draft",title:"Bản nháp chưa công khai",summary:"Thử nghiệm",content:"Nội dung giả lập để chỉnh sửa và xuất bản.",rich_content:"<p>Nội dung giả lập để chỉnh sửa và xuất bản.</p>",status:"draft",category:"Hướng dẫn",published_at:"",updated_at:"2026-10-27T00:00:00Z",cover_url:"",url:"",featured_at:""}
];
let browser;
async function viewport(width){
 const context=await browser.newContext({viewport:{width,height:920},reducedMotion:"reduce"});
 const posts=fixture.map(post=>({...post})),writes=[],external=[],errors=[];
 await context.route("**/*",async route=>{
  const req=route.request(),url=new URL(req.url()),path=url.pathname,method=req.method();
  if(path.startsWith("/api/")){
   const auth=req.headers().authorization;
   const result=(body,status=200)=>route.fulfill({status,contentType:"application/json",body:JSON.stringify(body)});
   if(auth!=="Bearer "+TOKEN)return result({ok:false,message:"Unauthorized"},401);
   if(path==="/api/v71/admin/posts"){
    if(method==="GET"){
     const id=url.searchParams.get("id");
     if(id){const post=posts.find(item=>item.id===id);return result(post?{ok:true,post}:{ok:false},post?200:404);}
     return result({ok:true,posts});
    }
    const payload=JSON.parse(req.postData()||"{}");writes.push({method,payload});
    if(method==="POST"){
     const id="qa-new-"+posts.length;
     const post={...payload,id,slug:id,cover_url:payload.cover_url||"",status:payload.status||"published",rich_content:payload.rich_content||"",featured_at:"",published_at:payload.status==="draft"?"":"2026-10-28T00:00:00Z",updated_at:"2026-10-28T00:00:00Z",url:payload.status==="draft"?"":"/bai-viet/"+id};
     posts.unshift(post);return result({ok:true,post},201);
    }
    if(method==="PATCH"){
     const post=posts.find(item=>item.id===payload.id);if(!post)return result({ok:false,message:"Missing post"},404);
     Object.assign(post,payload,{url:payload.status==="draft"?"":"/bai-viet/"+post.slug});
     return result({ok:true,post,message:"Đã lưu"});
    }
    if(method==="DELETE"){
     const index=posts.findIndex(item=>item.id===payload.id);if(index<0)return result({ok:false},404);
     posts.splice(index,1);return result({ok:true});
    }
    return result({ok:false,message:"Unsupported mock method"},405);
   }
   if(path==="/api/v71/admin/beta-versions")return result({ok:true,versions:[]});
   if(path==="/api/v49/admin/users")return result({ok:true,users:[],stats:{total:3,active_24h:1,active_7d:2,new_today:0}});
   if(path.includes("admin-contacts"))return result({ok:true,messages:[],counts:{total:0,unread:0,read:0,replied:0}});
   if(path.includes("visitor-events"))return result({ok:true,summary:{today_visitors:0,today_sessions:0,online_visitors:0,online_sessions:0},sessions:[],devices:[],oses:[],browsers:[]});
   if(method!=="GET")return result({ok:false,message:"Mock-only endpoint"},405);
   return result({ok:true,changes:[],page:"/index.html"});
  }
  if(url.origin===ROOT)return route.continue();
  external.push(req.url());return route.abort();
 });
 const page=await context.newPage();
 page.on("pageerror",error=>errors.push(String(error).slice(0,300)));
 const dialogs=[];page.on("dialog",async dialog=>{dialogs.push(dialog.message());await dialog.accept();});
 try{
  await page.goto(ROOT+"/admin.html",{waitUntil:"domcontentloaded",timeout:22000});
  await page.waitForSelector("#tbManualPostCreate",{state:"attached",timeout:18000});
  await page.locator("#adminToken").fill(TOKEN);
  await page.locator('#loginForm button[type="submit"]').click();
  await page.waitForSelector("#adminApp:not(.hidden)",{timeout:14000});
  await page.locator('#sidebar .nav-item[data-view="posts"]').evaluate(node=>node.click());
  await page.waitForFunction(()=>document.querySelectorAll("#tbPostPublishedList .tb-post-row").length===2,undefined,{timeout:10000});

  assert.equal(await page.locator("#tbPostCountTotal").textContent(),"2");
  assert.equal(await page.locator("#tbPostCountPublished").textContent(),"1");
  assert.equal(await page.locator("#tbPostCountDraft").textContent(),"1");
  assert.equal(await page.locator("#tbPostOverview .tb-post-stat").count(),3);
  assert.equal(await page.locator("#tbPostPublishedList .tb-post-state.published").count(),1);
  assert.equal(await page.locator("#tbPostPublishedList .tb-post-state.draft").count(),1);
  const managerStyle=await page.locator("#tbPostManager").evaluate(el=>({background:getComputedStyle(el).backgroundImage,border:getComputedStyle(el).borderRadius}));
  assert(managerStyle.background.includes("linear-gradient"),"Posts manager should have the refreshed surface");
  assert(managerStyle.border!=="0px","Posts manager border missing");

  await page.locator("#tbPostSearch").fill("nháp");
  assert.equal(await page.locator("#tbPostPublishedList .tb-post-row").count(),1);
  await page.locator("#tbPostSearch").fill("");
  await page.locator("#tbPostStatusFilter").selectOption("published");
  assert.equal(await page.locator("#tbPostPublishedList .tb-post-row").count(),1);
  await page.locator("#tbPostStatusFilter").selectOption("draft");
  assert.equal(await page.locator("#tbPostPublishedList .tb-post-row").count(),1);
  assert.equal(await page.locator("#tbPostPublishedList a.tb-post-open[href]").count(),0,"Draft unexpectedly has a public link");
  await page.locator("#tbPostStatusFilter").selectOption("all");

  await page.waitForFunction(()=>document.querySelector('button[data-edit-post="qa-draft"]')&&document.querySelector('button[data-feature-post="qa-draft"]'),undefined,{timeout:8000});
  const actionsStyle=await page.locator("#tbPostPublishedList .tb-post-row-actions").first().evaluate(el=>getComputedStyle(el).gridTemplateColumns);
  assert(actionsStyle.split(" ").length>=2,"Post action buttons should use a clear grid");

  await page.locator('button[data-edit-post="qa-draft"]').click();
  await page.waitForSelector("#tbRichPostModal.open",{timeout:8000});
  await page.waitForFunction(()=>document.querySelector("#tbRichStatus")?.textContent?.includes("Đang chỉnh bản nháp"),undefined,{timeout:9000});
  assert.equal(await page.locator("#tbRichTitle").inputValue(),"Bản nháp chưa công khai");
  const editorStyle=await page.locator("#tbRichPostModal .tb-rich-dialog").evaluate(el=>({width:el.getBoundingClientRect().width,background:getComputedStyle(el).backgroundColor}));
  assert(editorStyle.width>300,"Rich editor dialog did not size correctly");
  await page.locator("#tbRichTitle").fill("Bản nháp được biên tập");
  await page.locator("#tbRichDraft").click();
  await page.waitForFunction(()=>document.querySelector("#tbRichStatus")?.textContent?.includes("Đã lưu nháp"),undefined,{timeout:9000});
  assert(writes.some(item=>item.method==="PATCH"&&item.payload.status==="draft"));
  await page.locator("#tbRichSave").click();
  await page.waitForFunction(()=>document.querySelector("#tbRichStatus")?.textContent?.includes("đã xuất bản"),undefined,{timeout:9000});
  assert(writes.some(item=>item.method==="PATCH"&&item.payload.status==="published"));
  await page.locator("#tbRichPostModal [data-rich-close]").first().click();

  await page.locator("#tbManualPostCreate").click();
  await page.waitForSelector("#tbManualPostModal.open",{timeout:5000});
  await page.locator("#tbPostTitle").fill("Bài nháp mới của QA");
  await page.locator("#tbPostContent").fill("Nội dung kiểm thử đủ dài để lưu bài viết mới ở trạng thái bản nháp, chưa công khai.");
  await page.locator("#tbPostDraftSubmit").click();
  await page.waitForFunction(()=>document.querySelector("#tbPostStatus")?.textContent?.includes("Đã lưu bản nháp"),undefined,{timeout:9000});
  await page.waitForFunction(()=>document.querySelector("#tbPostCountTotal")?.textContent==="3",undefined,{timeout:9000});
  assert(writes.some(item=>item.method==="POST"&&item.payload.status==="draft"));
  await page.locator("#tbManualPostModal [data-close-post]").first().click();
  await page.waitForFunction(()=>!document.querySelector("#tbManualPostModal")?.classList.contains("open"),undefined,{timeout:5000});

  await page.locator('[data-delete-post="qa-new-2"]').click();
  await page.waitForFunction(()=>document.querySelector("#tbPostCountTotal")?.textContent==="2",undefined,{timeout:9000});
  assert(writes.some(item=>item.method==="DELETE"));

  const dimensions=await page.evaluate(()=>({viewport:document.documentElement.clientWidth,document:document.documentElement.scrollWidth,manager:document.querySelector("#tbPostManager")?.getBoundingClientRect().width}));
  assert(dimensions.document<=width+6,"Horizontal overflow at "+width+"px: "+JSON.stringify(dimensions));
  assert(!errors.length,"Browser errors: "+errors.join(" | "));
  console.log("ADMIN POSTS UI "+width+"px PASS; mocked writes="+writes.length+"; external requests blocked="+external.length);
 }finally{await context.close();}
}
try{
 await sleep(850);
 browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_BIN||"/usr/bin/google-chrome",args:["--no-sandbox"]});
 for(const width of [390,768,1440])await viewport(width);
 console.log("ADMIN POSTS WORKSPACE QA PASS — 3 viewports; mock APIs only; no production data changed");
}finally{if(browser)await browser.close();server.kill("SIGTERM");}
