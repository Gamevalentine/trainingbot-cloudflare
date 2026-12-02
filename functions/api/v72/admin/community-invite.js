const HEADERS={"content-type":"application/json; charset=UTF-8","cache-control":"no-store, max-age=0","x-content-type-options":"nosniff"};
const TABLE="tb_community_invite_settings_v1";
const DEFAULT_SETTINGS={enabled:true,days:[0,6],start_time:"18:00",end_time:"23:59",timezone:"Asia/Ho_Chi_Minh"};
const reply=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:HEADERS});
const validTime=value=>typeof value==="string"&&/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value);
function allowed(request,env){
  const expected=String(env.ADMIN_TOKEN||"");
  return !!expected&&String(request.headers.get("Authorization")||"")===("Bearer "+expected);
}
async function ensureTable(db){
  await db.prepare("CREATE TABLE IF NOT EXISTS "+TABLE+" (id INTEGER PRIMARY KEY CHECK(id=1),enabled INTEGER NOT NULL DEFAULT 1,days_json TEXT NOT NULL DEFAULT '[0,6]',start_time TEXT NOT NULL DEFAULT '18:00',end_time TEXT NOT NULL DEFAULT '23:59',updated_at TEXT NOT NULL)").run();
  const now=new Date().toISOString();
  await db.prepare("INSERT OR IGNORE INTO "+TABLE+" (id,enabled,days_json,start_time,end_time,updated_at) VALUES (1,1,'[0,6]','18:00','23:59',?)").bind(now).run();
}
function normalizeRow(row){
  if(!row)return {...DEFAULT_SETTINGS,days:[...DEFAULT_SETTINGS.days],updated_at:null};
  let days;
  try{days=JSON.parse(String(row.days_json||"[]"));}catch{days=null;}
  if(!Array.isArray(days)||days.some(day=>!Number.isInteger(day)||day<0||day>6))
    days=[...DEFAULT_SETTINGS.days];
  days=[...new Set(days)];
  const start=validTime(row.start_time)?row.start_time:DEFAULT_SETTINGS.start_time;
  const end=validTime(row.end_time)&&row.end_time>start?row.end_time:DEFAULT_SETTINGS.end_time;
  return {enabled:Number(row.enabled)===1,days,start_time:start,end_time:end,timezone:"Asia/Ho_Chi_Minh",updated_at:row.updated_at||null};
}
async function current(db){
  const row=await db.prepare("SELECT enabled,days_json,start_time,end_time,updated_at FROM "+TABLE+" WHERE id=1").first();
  return normalizeRow(row);
}
export async function onRequestGet({request,env}){
  if(!allowed(request,env))return reply({ok:false,message:"Phiên quản trị không hợp lệ hoặc đã hết hạn."},401);
  if(!env.DB)return reply({ok:false,message:"Cloudflare D1 chưa được liên kết."},503);
  try{
    await ensureTable(env.DB);
    return reply({ok:true,settings:await current(env.DB)});
  }catch(error){
    console.error("admin community invite read",error);
    return reply({ok:false,message:"Không đọc được cấu hình popup cộng đồng."},500);
  }
}
export async function onRequestPost({request,env}){
  if(!allowed(request,env))return reply({ok:false,message:"Phiên quản trị không hợp lệ hoặc đã hết hạn."},401);
  if(!env.DB)return reply({ok:false,message:"Cloudflare D1 chưa được liên kết."},503);
  let body;
  try{body=await request.json();}catch{return reply({ok:false,message:"Dữ liệu gửi lên không hợp lệ."},400);}
  if(typeof body?.enabled!=="boolean")
    return reply({ok:false,message:"Trạng thái bật/tắt popup không hợp lệ."},400);
  if(!Array.isArray(body.days)||body.days.some(day=>!Number.isInteger(day)||day<0||day>6))
    return reply({ok:false,message:"Danh sách ngày hiển thị không hợp lệ."},400);
  const days=[...new Set(body.days)].sort((a,b)=>a-b);
  if(body.enabled&&days.length===0)
    return reply({ok:false,message:"Hãy chọn ít nhất một ngày hoặc tắt popup."},400);
  const start=String(body.start_time||"");
  const end=String(body.end_time||"");
  if(!validTime(start)||!validTime(end)||start>=end)
    return reply({ok:false,message:"Giờ kết thúc phải sau giờ bắt đầu trong cùng một ngày."},400);
  try{
    await ensureTable(env.DB);
    const updated=new Date().toISOString();
    await env.DB.prepare("UPDATE "+TABLE+" SET enabled=?,days_json=?,start_time=?,end_time=?,updated_at=? WHERE id=1")
      .bind(body.enabled?1:0,JSON.stringify(days),start,end,updated).run();
    return reply({ok:true,settings:await current(env.DB),message:"Đã lưu lịch hiển thị popup cộng đồng."});
  }catch(error){
    console.error("admin community invite save",error);
    return reply({ok:false,message:"Không lưu được cấu hình popup cộng đồng."},500);
  }
}
