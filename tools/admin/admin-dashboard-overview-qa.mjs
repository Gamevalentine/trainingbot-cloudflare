// Dashboard V1 browser acceptance using a synthetic Admin token and mocked read-only APIs.
// External network is blocked; no Cloudflare/D1/R2 or production credentials are used.
import assert from "node:assert/strict";
import fs from "node:fs";
import {spawn} from "node:child_process";
import {chromium} from "playwright";

const ROOT="http://127.0.0.1:18996";
const TOKEN="DASHBOARD_V1_SYNTHETIC_ONLY";
const server=spawn("python3",["-m","http.server","18996","--bind","127.0.0.1","--directory","public"],{stdio:"ignore"});
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
let browser;
try{
 await wait(700);
 browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_BIN||"/usr/bin/google-chrome",args:["--no-sandbox"]});
 for(const width of [390,768,1440]){
  const context=await browser.newContext({viewport:{width,height:980},reducedMotion:"reduce"});
  const writes=[],outside=[],pageErrors=[],consoleErrors=[],trafficAuth=[];
  let visitorCalls=0,failVisitorNext=false;
  await context.route("**/*",async route=>{
   const req=route.request(),url=new URL(req.url()),path=url.pathname;
   const json=(body,status=200)=>route.fulfill({status,contentType:"application/json",body:JSON.stringify(body)});
   if(path.startsWith("/api/")){
    if(!["GET","HEAD"].includes(req.method()))writes.push(req.method()+" "+path);
    if(path==="/api/v49/admin/users"){
     return json({ok:true,users:[
      {id:"u-1",username:"minh",display_name:"Nguyễn Minh",email:"minh@example.invalid",created_at:"2026-12-02T01:30:00Z",status:"active"}
     ],stats:{total:1240,active_24h:86,active_7d:312,new_today:9}});
    }
    if(path==="/api/v34/admin-contacts"){
     return json({ok:true,messages:[
      {id:"m-1",name:"Linh",email:"linh@example.invalid",message:"Xin hỗ trợ",created_at:"2026-12-02T01:40:00Z",status:"new"}
     ],counts:{total:37,unread:3,read:20,replied:14}});
    }
    if(path==="/api/v72/admin/visitor-summary"){
     visitorCalls++;
     trafficAuth.push(req.headers()["authorization"]||"");
     if(failVisitorNext){failVisitorNext=false;return json({ok:false,message:"Synthetic read failure"},503);}
     return json({ok:true,tracked_since_deployment:true,generated_at:"2026-12-02T02:40:00.000Z",
      summary:{total_visitors:18940,today_new:248,today_active:621,online_visitors:37},visitors:[]});
    }
    return json({ok:true,ready:true,services:[],page:"/index.html",changes:[]});
   }
   if(url.hostname==="fonts.googleapis.com"){
    return route.fulfill({status:200,contentType:"text/css",body:"/* Existing Admin webfont request stubbed in isolated QA. */"});
   }
   if(url.hostname==="fonts.gstatic.com"){
    return route.fulfill({status:200,contentType:"font/woff2",body:Buffer.alloc(0)});
   }
   if(url.origin===ROOT)return route.continue();
   outside.push(req.url());return route.abort();
  });
  const page=await context.newPage();
  page.on("pageerror",error=>pageErrors.push(error.message));
  page.on("console",message=>{if(message.type()==="error")consoleErrors.push(message.text().slice(0,400));});
  try{
   await page.goto(ROOT+"/admin.html",{waitUntil:"domcontentloaded",timeout:25000});
   await page.waitForSelector("#tb3Hero",{state:"attached",timeout:12000});
   await page.waitForSelector("#tbAdminCommandTrigger",{state:"attached",timeout:12000});
   await page.waitForSelector("#tbDashboardTraffic",{state:"attached",timeout:12000});
   assert.equal(await page.locator("#adminApp.hidden").count(),1,"Admin must remain protected before login");
   await page.locator("#adminToken").fill(TOKEN);
   await page.locator('#loginForm button[type="submit"]').click();
   await page.waitForFunction(()=>!!document.getElementById("adminApp")&&!document.getElementById("adminApp").classList.contains("hidden"),undefined,{timeout:15000});
   await page.waitForFunction(()=>document.querySelectorAll("#sidebar .nav-item").length===13,undefined,{timeout:12000});
   await page.waitForFunction(()=>document.getElementById("tbDashboardVisitorsOnline")?.textContent.trim()!=="—",undefined,{timeout:12000});
   await page.waitForFunction(()=>document.getElementById("kpiUnread")?.textContent.trim()==="3",undefined,{timeout:12000});
   await page.waitForFunction(()=>document.getElementById("actionCenter")?.innerText.includes("3 liên hệ chưa đọc")&&document.getElementById("actionCenter")?.innerText.includes("9 tài khoản mới hôm nay"),undefined,{timeout:5000});

   assert.equal(await page.locator("#tbDashboardVisitorsTotal").innerText(),"18.940");
   assert.equal(await page.locator("#tbDashboardVisitorsNew").innerText(),"248");
   assert.equal(await page.locator("#tbDashboardVisitorsToday").innerText(),"621");
   assert.equal(await page.locator("#tbDashboardVisitorsOnline").innerText(),"37");
   assert((await page.locator("#tbDashboardTrafficNote").innerText()).includes("mã trình duyệt ẩn danh"));
   assert((await page.locator("#actionCenter").innerText()).includes("3 liên hệ chưa đọc"));
   assert((await page.locator("#actionCenter").innerText()).includes("9 tài khoản mới hôm nay"));
   assert.equal(await page.locator("#actionCenter .tb-dashboard-task").count(),2,"Unread contacts and new users should become grounded actions");
   assert.equal(await page.locator("#tbDashboardTrafficReload").isVisible(),true);
   assert.equal(await page.locator("#tbAdminCommandTrigger").count(),1,"Existing command palette must remain available");
   assert(trafficAuth.length>=1&&trafficAuth.every(value=>value==="Bearer "+TOKEN),"Visitor summary must use the existing Admin session token");

   const layout=await page.evaluate(()=>{
    const selectors=["#tb3Hero","#tbDashboardTraffic",".tb-dashboard-traffic-card",".tb-dashboard-task"];
    const items=[];
    for(const selector of selectors){
     for(const el of document.querySelectorAll(selector)){
      const r=el.getBoundingClientRect();
      items.push({selector,x:r.x,right:r.right,width:r.width});
     }
    }
    const recentGrid=document.querySelector(".dash-grid.lower");
    const recentPanel=recentGrid?.querySelector(".panel");
    return {
     viewport:innerWidth,scrollWidth:document.documentElement.scrollWidth,items,
     recentGridWidth:recentGrid?.getBoundingClientRect().width||0,
     recentPanelWidth:recentPanel?.getBoundingClientRect().width||0
    };
   });
   assert(layout.scrollWidth<=width+2,"Dashboard introduces horizontal overflow: "+JSON.stringify(layout));
   assert(layout.recentPanelWidth>=layout.recentGridWidth*.95,"Recent activity panel should use the available dashboard width: "+JSON.stringify(layout));
   for(const item of layout.items)assert(item.x>=-1&&item.right<=width+2,"Dashboard element exceeds viewport: "+JSON.stringify(item));
   if(width===390||width===1440){
    fs.mkdirSync("admin-qa-screenshots",{recursive:true});
    await page.screenshot({path:"admin-qa-screenshots/admin-dashboard-v1-"+width+".png",fullPage:true,animations:"disabled"});
   }

   if(width===1440){
    failVisitorNext=true;
    await page.locator("#tbDashboardTrafficReload").click();
    await page.waitForFunction(()=>document.getElementById("tbDashboardTrafficStatus")?.dataset.state==="error",undefined,{timeout:6000});
    for(const id of ["tbDashboardVisitorsTotal","tbDashboardVisitorsNew","tbDashboardVisitorsToday","tbDashboardVisitorsOnline"])
     assert.equal(await page.locator("#"+id).innerText(),"—","Failed analytics reads must not be displayed as zero");
    assert((await page.locator("#tbDashboardTrafficNote").innerText()).includes("Không thay lỗi đọc dữ liệu bằng số 0"));
    await page.locator("#tbDashboardTrafficReload").click();
    await page.waitForFunction(()=>document.getElementById("tbDashboardTrafficStatus")?.dataset.state==="success",undefined,{timeout:6000});
    assert.equal(await page.locator("#tbDashboardVisitorsOnline").innerText(),"37");
    await page.keyboard.press("Control+k");
    await page.waitForFunction(()=>!document.getElementById("tbAdminCommandOverlay")?.hidden,undefined,{timeout:4000});
    await page.locator("#tbAdminCommandInput").fill("phien ban beta");
    assert.equal(await page.locator("#tbAdminCommandResults [role=option]").count(),1);
   }

   assert.deepEqual(writes,[],"Dashboard must perform no API writes");
   const unexpectedExternal=outside.filter(value=>!["fonts.googleapis.com","fonts.gstatic.com"].includes(new URL(value).hostname));
   assert.deepEqual(unexpectedExternal,[],"Dashboard introduced an unexpected external request");
   assert.deepEqual(pageErrors,[],"Dashboard produced browser exceptions: "+JSON.stringify(pageErrors));
   const unexpectedConsoleErrors=consoleErrors.filter(message=>!message.includes("status of 503 (Service Unavailable)"));
   assert.deepEqual(unexpectedConsoleErrors,[],"Dashboard produced unexpected console errors: "+JSON.stringify(unexpectedConsoleErrors));
   console.log("PASS dashboard overview",JSON.stringify({width,trafficCalls:visitorCalls,layout,taskCount:2}));
  }finally{
   await context.close();
  }
 }
}finally{
 if(browser)await browser.close();
 server.kill("SIGTERM");
}
