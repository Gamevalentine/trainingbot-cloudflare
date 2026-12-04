const IMAGE_PATH=/\.(?:png|jpe?g|webp|gif|svg|avif)$/i;
// LIC-06.3: five exact unverified legacy media URLs are retired from public
// delivery WITHOUT deleting R2/site-overrides files or editing D1/backup.
// A temporary, no-store redirect keeps external image embeds from breaking.
// Undo is one code revert; all other image paths keep existing behavior.
const LIC063_RETIRED_MEDIA=new Set([
  "/news-pubg-mobile-4-6-cover.webp",
  "/user-posts/pubg-mobile-4-7-beta-1-chinh-thuc-khoi-dong-hang-loat-thay-doi-gameplay--1790303973793.jpg",
  "/user-posts/pubg-mobile-xac-nhan-m416-glacier-switch-effect-gan-hoan-thien-viet-nam--1790048495762.jpg",
  "/user-posts/pubg-mobile-4-6-chinh-thuc-cap-nhat-hom-nay-midnight-hunters-da-den-tay--1788837512881.png",
  "/user-posts/pubg-mobile-one-punch-man-chinh-thuc-duoc-cong-bo-saitama-do-bo-erangel--1788593701812.jpg"
]);
const LIC063_SAFE_ART="https://trainingbot.io.vn/editorial-original-trainingbot-share.png";
function retiredPublicImage(request,url){
  if(!["GET","HEAD"].includes(request.method))return null;
  let path=url.pathname;
  try{path=decodeURIComponent(path);}catch{return null;}
  if(!LIC063_RETIRED_MEDIA.has(path))return null;
  return new Response(null,{status:302,headers:{
    location:LIC063_SAFE_ART,
    "cache-control":"no-store",
    "x-robots-tag":"noindex, nofollow",
    "x-content-type-options":"nosniff"
  }});
}

function keyFor(path){return `site-overrides/${encodeURIComponent(path)}`;}

/*
 * Pages Preview has no production D1 binding. Only read-only PUBLIC content is
 * mirrored from the live public website, with no cookies, authorization or
 * mutable operations. Production and the canonical pages.dev host are excluded.
 * Admin, uploads, POST/PATCH/DELETE and download counters remain isolated.
 */
const PUBLIC_READ_PATHS = new Set([
  "/api/beta-versions",
  "/api/beta-download-counts",
  "/api/flash-download-counts",
  "/api/home-videos",
  "/api/home-video-preview",
  "/api/posts",
  "/api/team-finder"
]);
const ARTICLE_PATH = new RegExp("^/bai-viet/[a-zA-Z0-9][a-zA-Z0-9-]{0,180}$");
const PUBLIC_POST_IMAGE = new RegExp("^/user-posts/[a-zA-Z0-9._-]+[.](?:png|jpe?g|webp|gif|avif)$","i");
function isTrainingBotPreview(hostname){
  return hostname.endsWith(".trainingbot-cloudflare.pages.dev");
}
async function previewPublicReadOnly({request},url){
  if(request.method!=="GET" || !isTrainingBotPreview(url.hostname))return null;
  const path=url.pathname;
  const isApi=PUBLIC_READ_PATHS.has(path);
  const isArticle=ARTICLE_PATH.test(path);
  const isImage=PUBLIC_POST_IMAGE.test(path);
  if(!isApi && !isArticle && !isImage)return null;

  const target=new URL(path, "https://trainingbot.io.vn");
  // Public TikTok metadata only; never forward credentials or arbitrary URLs.
  if(path==="/api/home-video-preview"){
    const user=url.searchParams.get("user")||"",kind=url.searchParams.get("kind")||"",id=url.searchParams.get("id")||"";
    if(!/^[\w.]{2,32}$/.test(user)||! /^(video|photo)$/.test(kind)||! /^\d{10,25}$/.test(id))
      return new Response(JSON.stringify({ok:false,message:"Link TikTok không hợp lệ."}),{status:400,headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store"}});
    for(const [key,value] of Object.entries({user,kind,id}))target.searchParams.set(key,value);
  }
  if(path==="/api/team-finder"){
    for(const key of ["server","rank","mode","play_time","language","needed","mic","q","sort"]){
      const value=url.searchParams.get(key);
      if(value!==null)target.searchParams.set(key,value.slice(0,100));
    }
  }
  if(path==="/api/posts"){
    // Only the public query parameters already supported by this endpoint.
    for(const key of ["limit","search"]){
      const value=url.searchParams.get(key);
      if(value!==null)target.searchParams.set(key,value);
    }
  }
  try{
    const response=await fetch(target.toString(),{
      method:"GET",
      headers:{Accept:isApi?"application/json":isArticle?"text/html":"image/*"},
      redirect:"follow"
    });
    if(!response.ok)throw new Error("Public origin returned "+response.status);
    const headers=new Headers();
    headers.set("content-type",response.headers.get("content-type") ||
      (isApi?"application/json; charset=utf-8":isArticle?"text/html; charset=utf-8":"application/octet-stream"));
    headers.set("cache-control","no-store");
    headers.set("x-content-type-options","nosniff");
    headers.set("x-robots-tag","noindex, nofollow");
    const mirrored=new Response(response.body,{status:200,headers});
    if(isArticle&&headers.get("content-type").includes("text/html")){
      return new HTMLRewriter()
        .on("head",{element(el){el.append('<link rel="stylesheet" href="/tb-community-header-v205.css?v=205"><link rel="stylesheet" href="/gaming-hub-preview-v1.css?v=10">',{html:true});}})
        .on("body",{element(el){const classes=el.getAttribute("class")||"";el.setAttribute("class",[...new Set((classes+" tb-hub-demo tb-community-header-unified").trim().split(/\s+/))].join(" "));}})
        .on('script[src*="footer_v135.js"]',{element(el){el.setAttribute("src","/footer_v135.js?v=209");}})
        .on("article.tb-user-wrap",{element(el){el.prepend('<nav class="hub-article-breadcrumb" aria-label="Đường dẫn"><a href="/">Trang chủ</a><span aria-hidden="true">/</span><a href="/news">Tin tức</a><span aria-hidden="true">/</span><span>Bài viết</span></nav>',{html:true});}})
        .transform(mirrored);
    }
    return mirrored;
  }catch(error){
    console.error("TrainingBot preview public GET unavailable",path,error);
    return new Response(isApi?JSON.stringify({ok:false,message:"Không thể đọc dữ liệu công khai. Vui lòng thử lại."}):"Dữ liệu công khai tạm thời không khả dụng.",{
      status:503,headers:{
        "content-type":isApi?"application/json; charset=utf-8":"text/plain; charset=utf-8",
        "cache-control":"no-store","x-content-type-options":"nosniff"
      }
    });
  }
}

async function handleRequest(context){
  const {request,env}=context;
  const url=new URL(request.url);
  // Retire only five audited media addresses on both Production and Preview.
  // Must run BEFORE Preview read-through and R2 bucket lookup.
  const retired=retiredPublicImage(request,url);
  if(retired)return retired;

  /*
   * P3.1 hard isolation: a Preview must never send mutations to D1, R2 or
   * legacy upstream routes, even if someone later attaches production bindings
   * or enables API secrets for this Pages environment by mistake.
   *
   * GET /api/* is allowlisted for public read-through only. All other API
   * routes (including versioned admin/legacy fallbacks) are denied. Pages
   * Production/custom domain and the canonical pages.dev host are unaffected.
   */
  // Only this named design preview may use the bounded anonymous AI bridge.
  // It does not use Preview D1/R2 bindings or pass Admin credentials.
  if(url.origin==="https://demo-gaming-hub-redesign-202.trainingbot-cloudflare.pages.dev"&&!url.search&&(
    (url.pathname==="/api/ai-preview/status"&&request.method==="GET")||
    (["/api/ai-preview/session","/api/ai-preview/chat"].includes(url.pathname)&&request.method==="POST")
  ))return context.next();
  if(isTrainingBotPreview(url.hostname)){
    const apiPath=url.pathname.startsWith("/api/");
    if(!["GET","HEAD"].includes(request.method) ||
       (apiPath&&(request.method!=="GET"||!PUBLIC_READ_PATHS.has(url.pathname)))){
      return new Response(JSON.stringify({
        ok:false,message:"Bản Preview chỉ cho phép đọc dữ liệu công khai."
      }),{
        status:403,headers:{
          "content-type":"application/json; charset=utf-8",
          "cache-control":"no-store",
          "x-content-type-options":"nosniff",
          "x-robots-tag":"noindex, nofollow"
        }
      });
    }
  }
  // Preview has no D1: an explicit download opens the canonical public endpoint.
  // No credentials are forwarded, and no background count is created.
  if(isTrainingBotPreview(url.hostname)&&["GET","HEAD"].includes(request.method)&&
    (/^\/download\/beta\/V\d+\.\d+\.\d+$/i.test(url.pathname)||
     /^\/download\/flash-v4-(?:6-1|7-0)$/.test(url.pathname))){
    return Response.redirect("https://trainingbot.io.vn"+url.pathname,307);
  }
  // When Admin publishes an editable D1 copy of the older static FLASH article,
  // preserve the established URL while serving the current D1 version. No write.
  if(url.pathname==="/news-pubg-mobile-flash-phat-hanh-13-11-2026" &&
     ["GET","HEAD"].includes(request.method) && !isTrainingBotPreview(url.hostname) && env.DB){
    try{
      const post=await env.DB.prepare("SELECT status FROM tb_manual_posts_v1 WHERE slug=? LIMIT 1")
        .bind("news-pubg-mobile-flash-phat-hanh-13-11-2026").first();
      if(post?.status==="published")
        return Response.redirect(url.origin+"/bai-viet/news-pubg-mobile-flash-phat-hanh-13-11-2026",302);
      if(post?.status==="draft")
        return new Response("Bài viết đang là bản nháp.",{status:404,headers:{"cache-control":"no-store","x-robots-tag":"noindex"}});
    }catch(error){console.error("FLASH article read-through fallback",error);}
  }

  const publicPreview=await previewPublicReadOnly(context,url);
  if(publicPreview)return publicPreview;

  // Never alter the Admin V2 loader document. It reconstructs the Admin UI
  // with document.open/write/close and must be served byte-for-byte unchanged.
  if(url.pathname==="/admin" || url.pathname==="/admin.html"){
    return context.next();
  }

  if(!env.VIDEO_BUCKET || !["GET","HEAD"].includes(request.method))return context.next();
  if(!IMAGE_PATH.test(url.pathname))return context.next();
  try{
    const key=keyFor(url.pathname);
    if(request.method==="HEAD"){
      const head=await env.VIDEO_BUCKET.head(key);
      if(!head)return context.next();
      const headers=new Headers();
      head.writeHttpMetadata(headers);
      headers.set("etag",head.httpEtag);
      headers.set("cache-control","public, max-age=0, must-revalidate");
      headers.set("content-length",String(head.size));
      return new Response(null,{status:200,headers});
    }
    const object=await env.VIDEO_BUCKET.get(key);
    if(!object)return context.next();
    const headers=new Headers();
    object.writeHttpMetadata(headers);
    headers.set("etag",object.httpEtag);
    headers.set("cache-control","public, max-age=0, must-revalidate");
    return new Response(object.body,{status:200,headers});
  }catch(error){
    console.error("site image override",error);
    return context.next();
  }
}

/* SEO-R: all branch previews must be non-indexable, including static HTML.
 * This wrapper does not modify Production responses or change the Preview
 * read-only API policy. Page HTML canonical remains the branded domain.
 */
export async function onRequest(context){
  const response=await handleRequest(context);
  const host=new URL(context.request.url).hostname;
  if(!isTrainingBotPreview(host))return response;
  const headers=new Headers(response.headers);
  headers.set("x-robots-tag","noindex, nofollow");
  return new Response(response.body,{status:response.status,statusText:response.statusText,headers});
}
