import assert from "node:assert/strict";
import {spawn} from "node:child_process";
import {chromium,webkit,devices} from "playwright";
const base="http://127.0.0.1:18766";
const server=spawn("python3",["-m","http.server","18766","--bind","127.0.0.1","--directory","public"],{stdio:"ignore"});
const pages=["/","/ban-cap-nhat.html","/news.html","/wiki.html","/community.html","/contact.html","/news-pubg-mobile-4-6.html"];
const profiles=[
 ["iPhone SE",webkit,devices["iPhone SE"]],
 ["iPhone 14 Pro Max",webkit,devices["iPhone 14 Pro Max"]],
 ["iPad portrait",webkit,{...devices["iPad Mini"],viewport:{width:768,height:1024}}],
 ["iPad landscape",webkit,{...devices["iPad Mini"],viewport:{width:1024,height:768}}],
 ["Android Pixel 7",chromium,devices["Pixel 7"]],
 ["Small Android 320",chromium,{...devices["Pixel 7"],viewport:{width:320,height:640}}],
 ["Desktop",chromium,{viewport:{width:1440,height:900}}]
];
const issues=[];
try{
 await new Promise(r=>setTimeout(r,800));
 for(const [label,engine,profile] of profiles){
  const browser=await engine.launch({headless:true});
  try{
   const context=await browser.newContext({...profile,reducedMotion:"no-preference"});
   await context.route("**/*",route=>{
    const url=new URL(route.request().url());
    if(url.origin!==base)return route.abort();
    if(url.pathname.startsWith("/api/")){
     let body={ok:true};
     if(url.pathname==="/api/posts")body.posts=[{slug:"qa-article",title:"Tin kiểm thử với tiêu đề dài để kiểm tra cách xuống dòng",published_at:"2026-12-04T00:00:00Z",cover_url:"/pubg-game-avatar.webp"}];
     if(url.pathname==="/api/beta-versions")body.versions=[{version:"V4.8.1",status:"released",download_url:"https://example.invalid/test.apk",arch:"x64"}];
     if(url.pathname==="/api/community-invite")body.settings={enabled:false,days:[],start_time:"18:00",end_time:"23:59",timezone:"Asia/Ho_Chi_Minh"};
     if(url.pathname==="/api/home-videos")body.videos=[];
     return route.fulfill({status:200,contentType:"application/json",body:JSON.stringify(body)});
    }
    return route.continue();
   });
   for(const path of pages){
    const page=await context.newPage();
    try{
     await page.goto(base+path,{waitUntil:"domcontentloaded",timeout:15000});
     await page.waitForTimeout(350);
     const data=await page.evaluate(()=>{
      const width=document.documentElement.clientWidth;
      const selectors=["header.site-header .header-inner",".header-actions","#tb203Spotlight",".hub-beta-layout","#tbFlashMount",".tb-news-portal .tb-hero-grid",".hub-wiki-workspace","#tbContactForm",".tb-community-grid",".tb-article-wrap",".tb-global-footer-inner"];
      const bad=selectors.flatMap(s=>[...document.querySelectorAll(s)]).filter(el=>{
       const r=el.getBoundingClientRect(),s=getComputedStyle(el);
       return r.width>0&&s.visibility!=="hidden"&&(r.left< -4||r.right>width+4);
      }).map(el=>String(el.className).slice(0,90));
      return {width,scrollWidth:document.documentElement.scrollWidth,bad,theme:document.body.classList.contains("tb-hub-demo")};
     });
     if(!data.theme||data.scrollWidth>data.width+4||data.bad.length)issues.push({label,path,...data});
     if(path==="/"&&label==="Desktop"){
      const card=page.locator(".hub-quick a").first();
      await card.hover();
      await page.waitForTimeout(250);
      const color=await card.evaluate(el=>getComputedStyle(el).borderTopColor);
      if(color!=="rgb(163, 109, 72)")issues.push({label,path,hoverBorder:color});
      await page.emulateMedia({reducedMotion:"reduce"});
      const duration=await card.evaluate(el=>getComputedStyle(el).transitionDuration);
      if(duration!=="0s")issues.push({label,path,reducedMotion:duration});
     }
     console.log(label,path,JSON.stringify(data));
    }catch(error){issues.push({label,path,error:String(error)});}
    finally{await page.close();}
   }
   await context.close();
  }finally{await browser.close();}
 }
 assert.deepEqual(issues,[],"Responsive or interaction issues: "+JSON.stringify(issues));
 console.log("PASS: 49 page/device combinations; Chromium and WebKit emulation, hover and reduced motion.");
}finally{server.kill("SIGTERM");}
