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
console.log("\n=== DASHBOARD-RELATED RUNTIME REFERENCES ===");
const needles=[
 "tbCDashboardActions","kpi-grid","visitor-summary","traffic-health",
 "traffic-anomalies","api/v","function load","async function","fetch("
];
for(const needle of needles){
 let from=0,count=0;
 while((from=html.indexOf(needle,from))>=0&&count<5){
  const a=Math.max(0,from-450),b=Math.min(html.length,from+1100);
  console.log("\n--- "+needle+" @ "+from+" ---\n"+html.slice(a,b));
  from+=needle.length;count++;
 }
}
