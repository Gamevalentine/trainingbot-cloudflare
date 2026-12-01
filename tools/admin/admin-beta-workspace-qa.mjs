import assert from "node:assert/strict";
import fs from "node:fs";
import {spawn} from "node:child_process";
import {chromium} from "playwright";
const ROOT="http://127.0.0.1:18997",TOKEN="BETA_QA_SYNTHETIC";
const server=spawn("python3",["-m","http.server","18997","--bind","127.0.0.1","--directory","public"],{stdio:"ignore"});
let browser;
try{
 await new Promise(r=>setTimeout(r,800));
 browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_BIN||"/usr/bin/google-chrome",args:["--no-sandbox"]});
 for(const width of [390,768,1440]){
  const context=await browser.newContext({viewport:{width,height:1000},reducedMotion:"reduce"});
  const versions=[
   {id:"a",version:"V4.8.2",major:"V4.8",arch:"x64",status:"coming_soon",download_url:""},
   {id:"b",version:"V4.8.1",major:"V4.8",arch:"x64",status:"released",download_url:"https://example.invalid/very-long-file-name-for-a-beta-release-12345678901234567890.apk"},
   {id:"c",version:"V4.7.3",major:"V4.7",arch:"arm64",status:"released",download_url:"https://example.invalid/old.apk"}
  ];
  const writes=[],errors=[];
  await context.route("**/*",route=>{
   const req=route.request(),u=new URL(req.url()),p=u.pathname;
   const reply=(data,status=200)=>route.fulfill({status,contentType:"application/json",body:JSON.stringify(data)});
   if(u.origin!==ROOT)return u.hostname==="fonts.googleapis.com"?route.fulfill({status:200,contentType:"text/css",body:""}):route.abort();
   if(!p.startsWith("/api/"))return route.continue();
   if(req.headers().authorization!=="Bearer "+TOKEN)return reply({ok:false},401);
   if(p==="/api/v71/admin/beta-versions"){
    if(req.method()==="GET")return reply({ok:true,versions});
    const body=JSON.parse(req.postData()||"{}");writes.push({method:req.method(),body});
    if(req.method()==="POST")versions.unshift({...body,id:"new",major:body.version.split(".").slice(0,2).join(".")});
    if(req.method()==="PATCH")Object.assign(versions.find(v=>v.id===body.id),body);
    if(req.method()==="DELETE")versions.splice(versions.findIndex(v=>v.id===body.id),1);
    return reply({ok:true,versions});
   }
   if(p==="/api/v49/admin/users")return reply({ok:true,users:[],stats:{total:0,active_24h:0,active_7d:0,new_today:0}});
   if(p.includes("admin-contacts"))return reply({ok:true,messages:[],counts:{total:0,unread:0,read:0,replied:0}});
   if(req.method()!=="GET")throw Error("Unexpected write "+p);
   return reply({ok:true,summary:{total_visitors:0,today_new:0,today_active:0,online_visitors:0},changes:[],services:[],page:"/index.html"});
  });
  const page=await context.newPage();page.on("pageerror",e=>errors.push(e.message));
  try{
   await page.goto(ROOT+"/admin.html",{waitUntil:"domcontentloaded"});
   await page.waitForSelector("#tbBetaAdmin",{state:"attached"});
   await page.waitForSelector("#tb5Categories",{state:"attached"});
   assert.equal(await page.locator("#tbBetaTotal").textContent(),"—");
   await page.locator("#adminToken").fill(TOKEN);
   await page.locator('#loginForm button[type="submit"]').click();
   await page.waitForSelector("#adminApp:not(.hidden)");
   await page.locator('#sidebar .nav-item[data-view="beta"]').evaluate(el=>el.click());
   await page.waitForFunction(()=>document.querySelector("#tbBetaTotal")?.textContent==="3");
   assert.equal(await page.locator("#tbBetaReleased").textContent(),"2");
   assert.equal(await page.locator("#tbBetaUpcoming").textContent(),"1");
   assert.equal(await page.locator(".tb-beta-group-title").count(),2);
   await page.locator("#tbBetaFilter").selectOption("coming_soon");
   assert.equal(await page.locator(".tb-beta-row").count(),1);
   await page.locator("#tbBetaFilter").selectOption("all");
   await page.locator("#tbBetaSearch").fill("arm64");
   assert.equal(await page.locator(".tb-beta-row").count(),1);
   await page.locator("#tbBetaSearch").fill("");
   const bounds=await page.evaluate(()=>({doc:document.documentElement.scrollWidth,viewport:innerWidth,items:[...document.querySelectorAll("#tbBetaAdmin,.tb-beta-row,.tb-beta-metric,.tb-beta-toolbar")].map(el=>{const b=el.getBoundingClientRect();return {left:b.left,right:b.right};})}));
   assert(bounds.doc<=width+2,JSON.stringify(bounds));
   assert(bounds.items.every(x=>x.left>=-1&&x.right<=width+2),JSON.stringify(bounds));
   fs.mkdirSync("admin-qa-screenshots",{recursive:true});
   await page.screenshot({path:"admin-qa-screenshots/beta-"+width+".png",fullPage:true,animations:"disabled"});
   assert.equal(writes.length,0,"Browsing/filtering must not write");
   await page.locator('[data-edit-beta="b"]').click();
   assert.equal(await page.locator("#tbBetaVersion").inputValue(),"V4.8.1");
   assert.equal(await page.locator("#tbCBetaEditor[open]").count(),1);
   await page.locator("#tbBetaArch").fill("arm64");
   await page.locator("#tbBetaSave").click();
   await page.waitForFunction(()=>document.querySelector("#tbBetaStatus")?.textContent.includes("Đã lưu"));
   assert.equal(writes[0].method,"PATCH");assert.equal(writes[0].body.id,"b");
   if(!(await page.locator("#tbCBetaEditor").evaluate(el=>el.open)))await page.locator("#tbCBetaEditor summary").click();
   await page.locator("#tbBetaVersion").fill("V4.9.1");
   await page.locator("#tbBetaSave").click();
   await page.waitForFunction(()=>document.querySelector("#tbBetaTotal")?.textContent==="4");
   assert.equal(writes[1].method,"POST");
   page.once("dialog",d=>d.accept());
   await page.locator('[data-delete-beta="new"]').click();
   await page.waitForFunction(()=>document.querySelector("#tbBetaTotal")?.textContent==="3");
   assert.equal(writes[2].method,"DELETE");
   assert.deepEqual(errors,[]);
   console.log("Beta workspace PASS "+width+"px; all three mutations mocked");
  }finally{await context.close();}
 }
}finally{if(browser)await browser.close();server.kill("SIGTERM");}
