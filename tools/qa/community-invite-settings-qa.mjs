// Admin-managed community invite schedule: API auth, persistence, validation and UI wiring.
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const publicSource=fs.readFileSync("functions/api/v72/community-invite.js","utf8");
const adminSource=fs.readFileSync("functions/api/v72/admin/community-invite.js","utf8");
const ui=fs.readFileSync("overrides/admin-community-invite-settings-v1.js","utf8");
const popup=fs.readFileSync("overrides/community-invite-v1.js","utf8");
const postbuild=fs.readFileSync("postbuild.sh","utf8");

function loadExports(source,names){
  const code=source.replaceAll("export async function","async function")+
    "\nglobalThis.__exports={"+names.join(",")+"};";
  const context={Response,Date,JSON,console,globalThis:{}};
  vm.runInNewContext(code,context,{timeout:1000});
  return context.globalThis.__exports;
}
class FakeDB{
  constructor(){this.exists=false;this.row=null;}
  prepare(sql){
    const db=this;
    return {
      args:[],
      bind(...args){this.args=args;return this;},
      async run(){
        if(sql.startsWith("CREATE TABLE IF NOT EXISTS"))db.exists=true;
        else if(sql.startsWith("INSERT OR IGNORE")){
          if(!db.row)db.row={enabled:1,days_json:"[0,6]",start_time:"18:00",end_time:"23:59",updated_at:this.args[0]||"2026-12-01T00:00:00.000Z"};
        }else if(sql.startsWith("UPDATE")){
          const [enabled,days_json,start_time,end_time,updated_at]=this.args;
          db.row={enabled,days_json,start_time,end_time,updated_at};
        }
        return {meta:{changes:1}};
      },
      async all(){
        if(sql.includes("sqlite_master"))
          return {results:db.exists?[{name:"tb_community_invite_settings_v1"}]:[]};
        return {results:[]};
      },
      async first(){
        if(sql.includes("SELECT enabled,days_json,start_time,end_time,updated_at"))
          return db.row?{...db.row}:null;
        return null;
      }
    };
  }
}
const publicFns=loadExports(publicSource,["onRequestGet"]);
const adminFns=loadExports(adminSource,["onRequestGet","onRequestPost"]);
const publicEnv={DB:new FakeDB()};
const publicDefault=await publicFns.onRequestGet({env:publicEnv});
assert.equal(publicDefault.status,200);
assert.deepEqual((await publicDefault.json()).settings,{enabled:true,days:[0,6],start_time:"18:00",end_time:"23:59",timezone:"Asia/Ho_Chi_Minh"});
const noDb=await publicFns.onRequestGet({env:{}});
assert.equal(noDb.status,200,"Public popup can use safe defaults before D1 settings are initialized");

const env={ADMIN_TOKEN:"FAKE_ADMIN_TOKEN_ONLY_FOR_LOCAL_QA",DB:publicEnv.DB};
const request=(method,body,token=env.ADMIN_TOKEN)=>new Request("https://trainingbot.invalid/api/v72/admin/community-invite",{
  method,
  headers:{"Authorization":token?"Bearer "+token:"","Content-Type":"application/json"},
  ...(body===undefined?{}:{body:JSON.stringify(body)})
});
const unauthorized=await adminFns.onRequestGet({request:request("GET",undefined,""),env});
assert.equal(unauthorized.status,401,"Admin settings require the existing Admin token");
const loaded=await adminFns.onRequestGet({request:request("GET"),env});
assert.equal(loaded.status,200);
assert.deepEqual((await loaded.json()).settings.days,[0,6],"First Admin read initializes the existing weekend defaults");
const saved=await adminFns.onRequestPost({request:request("POST",{
  enabled:true,days:[1,3,5,3],start_time:"07:30",end_time:"08:45"
}),env});
assert.equal(saved.status,200);
const savedData=await saved.json();
assert.equal(savedData.settings.enabled,true);
assert.deepEqual(savedData.settings.days,[1,3,5],"Days are deduplicated and normalized");
assert.equal(savedData.settings.start_time,"07:30");
assert.equal(savedData.settings.end_time,"08:45");
assert.equal(savedData.settings.timezone,"Asia/Ho_Chi_Minh");
const publicUpdated=await publicFns.onRequestGet({env});
assert.deepEqual((await publicUpdated.json()).settings.days,[1,3,5],
  "Public visitors receive the exact schedule saved in Admin");
const noDays=await adminFns.onRequestPost({request:request("POST",{
  enabled:true,days:[],start_time:"07:30",end_time:"08:45"
}),env});
assert.equal(noDays.status,400,"Enabled popup must have at least one selected day");
const badRange=await adminFns.onRequestPost({request:request("POST",{
  enabled:true,days:[6],start_time:"18:00",end_time:"18:00"
}),env});
assert.equal(badRange.status,400,"End time must be later than start time");
const invalidDay=await adminFns.onRequestPost({request:request("POST",{
  enabled:true,days:[7],start_time:"18:00",end_time:"23:59"
}),env});
assert.equal(invalidDay.status,400,"Weekday values outside Sunday=0 through Saturday=6 are rejected");
const disabled=await adminFns.onRequestPost({request:request("POST",{
  enabled:false,days:[],start_time:"00:00",end_time:"23:59"
}),env});
assert.equal(disabled.status,200,"Popup can be disabled without choosing days");
assert.equal((await disabled.json()).settings.enabled,false);
const unauthorizedSave=await adminFns.onRequestPost({request:request("POST",{
  enabled:true,days:[6],start_time:"18:00",end_time:"23:59"
},""),env});
assert.equal(unauthorizedSave.status,401,"Unauthenticated writes are rejected");

for(const [label,needle] of [
  ["Admin session token","tb-admin-center-token-v2"],
  ["Protected Admin endpoint","/api/v72/admin/community-invite"],
  ["Popup enabled toggle","tbCiInviteEnabled"],
  ["Weekday controls","tbCiInviteDay"],
  ["Start time","tbCiInviteStart"],
  ["End time","tbCiInviteEnd"],
  ["Save action","tbCiInviteSave"],
  ["System panel placement",'data-view-panel="system"'],
  ["Default weekend schedule","days:[0,6]"]
])assert(ui.includes(needle),"Admin UI missing "+label);
assert(ui.includes('Authorization:"Bearer "+auth'));
assert(ui.includes('fetch("/api/v72/admin/community-invite"'));
assert(ui.includes("Khôi phục mặc định"));
assert(ui.includes("Asia/Ho_Chi_Minh"));
assert(!ui.includes("innerHTML"),"Admin settings UI must build controls safely with DOM methods");
assert(popup.includes('fetch("/api/v72/community-invite"'));
assert(postbuild.includes("admin-community-invite-settings-v1.js"));
assert(postbuild.includes("community-invite-settings-qa.mjs"));
console.log("PASS: Admin token protection, D1 persistence, public settings, day/time validation, disable switch and Admin UI wiring");
