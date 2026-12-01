import fs from "node:fs";
import zlib from "node:zlib";

const parts=[
 "admin.part00","admin.part01","admin.part02",
 "admin.tail00","admin.tail01","admin.tail02","admin.tail03","admin.tail04",
 "admin.tail05","admin.tail06","admin.tail07a","admin.tail07b",
 "admin.tail08","admin.tail09","admin.tail10","admin.tail11"
];
const base64=parts.map(name=>fs.readFileSync("public/admin-v2-runtime/"+name,"utf8").trim()).join("");
const html=zlib.gunzipSync(Buffer.from(base64,"base64")).toString("utf8");
const start=html.indexOf('data-view-panel="dashboard"');
if(start<0)throw new Error("Dashboard panel not found in protected runtime");
const end=html.indexOf('<section class="view',start+1);
const dashboard=html.slice(Math.max(0,html.lastIndexOf("<section",start)),end<0?start+24000:end);
console.log("=== DASHBOARD MARKUP ===");
console.log(dashboard.slice(0,26000));
console.log("\\n=== DASHBOARD DATA FLOW ===");
const functions=[
 "async function refreshGlobalData",
 "function applyUserStats",
 "function applyInboxCounts",
 "function renderDashboardUsers",
 "function renderDashboardMessages",
 "function renderActionCenter",
 "async function checkServices",
 "async function loadSystem",
 "async function refreshHealth",
 "function renderHealth"
];
for(const name of functions){
 const pos=html.indexOf(name);
 if(pos>=0)console.log("\\n--- "+name+" @ "+pos+" ---\\n"+html.slice(pos,Math.min(html.length,pos+5200)));
}
console.log("\\n=== HEALTH/BOOT REFERENCES ===");
for(const needle of ["healthScore","serviceMiniList","globalStatus","Promise.allSettled","renderActionCenter()","refreshGlobalData()","checkServices()"]){
 let from=0,count=0;
 while((from=html.indexOf(needle,from))>=0&&count<3){
  console.log("\\n--- "+needle+" @ "+from+" ---\\n"+html.slice(Math.max(0,from-350),Math.min(html.length,from+950)));
  from+=needle.length;count++;
 }
}
