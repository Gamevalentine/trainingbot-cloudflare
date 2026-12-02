const HEADERS={"content-type":"application/json; charset=UTF-8","cache-control":"no-store, max-age=0","x-content-type-options":"nosniff"};
const TABLE="tb_community_invite_settings_v1";
const DEFAULT_SETTINGS={enabled:true,days:[0,6],start_time:"18:00",end_time:"23:59",timezone:"Asia/Ho_Chi_Minh"};
const reply=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:HEADERS});
const validTime=value=>typeof value==="string"&&/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value);
function normalizeRow(row){
  if(!row)return {...DEFAULT_SETTINGS,days:[...DEFAULT_SETTINGS.days],updated_at:null};
  let days;
  try{days=JSON.parse(String(row.days_json||"[]"));}catch{days=null;}
  if(!Array.isArray(days)||days.some(day=>!Number.isInteger(day)||day<0||day>6))
    days=[...DEFAULT_SETTINGS.days];
  days=[...new Set(days)];
  const start=validTime(row.start_time)?row.start_time:DEFAULT_SETTINGS.start_time;
  const end=validTime(row.end_time)&&row.end_time>start?row.end_time:DEFAULT_SETTINGS.end_time;
  return {
    enabled:Number(row.enabled)===1,
    days,
    start_time:start,
    end_time:end,
    timezone:"Asia/Ho_Chi_Minh",
    updated_at:row.updated_at||null
  };
}
export async function onRequestGet({env}){
  if(!env.DB)return reply({ok:true,settings:{...DEFAULT_SETTINGS,days:[...DEFAULT_SETTINGS.days]},source:"default"});
  try{
    const exists=await env.DB.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name=?").bind(TABLE).all();
    if(!(exists.results||[]).length)
      return reply({ok:true,settings:{...DEFAULT_SETTINGS,days:[...DEFAULT_SETTINGS.days]},source:"default"});
    const row=await env.DB.prepare("SELECT enabled,days_json,start_time,end_time,updated_at FROM "+TABLE+" WHERE id=1").first();
    return reply({ok:true,settings:normalizeRow(row),source:row?"database":"default"});
  }catch(error){
    console.error("public community invite settings",error);
    return reply({ok:false,message:"Chưa tải được lịch hiển thị popup."},503);
  }
}
