// Targeted topic SEO. Public HTML only; no layout, database, or runtime changes.
import fs from 'node:fs';
import assert from 'node:assert/strict';
const origin='https://trainingbot.io.vn';
const flash='/news-pubg-mobile-flash-phat-hanh-13-11-2026';
const targets={
 'index.html':{route:'/',title:'TrainingBot – PUBG Mobile Beta, Wiki & Tin tức',description:'TrainingBot là website PUBG Mobile tiếng Việt: theo dõi tin tức, tải bản Beta hiện có, tra cứu thông số súng, phụ kiện, phương tiện và bản đồ.',type:'WebPage'},
 'news.html':{route:'/news',title:'Tin tức PUBG Mobile – Cập nhật, Beta, Esports | TrainingBot',description:'Theo dõi tin tức PUBG Mobile, thông tin bản cập nhật, Beta, PUBG Mobile Flash, sự kiện và Esports bằng tiếng Việt tại TrainingBot.',type:'CollectionPage'},
 'wiki.html':{route:'/wiki',title:'Wiki PUBG Mobile: Thông số súng, phụ kiện, bản đồ | TrainingBot',description:'Tra cứu Wiki PUBG Mobile bằng tiếng Việt: thông số súng, đạn, phụ kiện, phương tiện, bản đồ và hướng dẫn; có nhãn nguồn và giới hạn xác minh.',type:'CollectionPage'},
 'ban-cap-nhat.html':{route:'/ban-cap-nhat',type:'CollectionPage'},
 'updates.html':{route:'/ban-cap-nhat',type:'CollectionPage',alias:true},
 'news-pubg-mobile-flash-phat-hanh-13-11-2026.html':{route:flash,title:'PUBG Mobile Flash là gì? Lịch ra mắt 13/11/2026 | TrainingBot',description:'Tìm hiểu PUBG Mobile Flash, khác biệt với PUBG Mobile 4.7 và Lite, lịch ra mắt được công bố và thông tin đăng ký trước tại thời điểm bài viết.',type:'WebPage'}
};
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;');
const read=p=>fs.readFileSync('public/'+p,'utf8');
const write=(p,h)=>fs.writeFileSync('public/'+p,h);
const once=(h,a,b)=>{assert(h.includes(a),'Missing expected SEO content: '+a.slice(0,100));return h.replace(a,b);};
const meta=(h,key,val,attr='name')=>{
 const re=new RegExp('<meta\\b[^>]*\\b'+attr+'=["\\x27]'+key+'["\\x27][^>]*>','gi');
 h=h.replace(re,'');
 return h.replace(/<\/head>/i,'<meta '+attr+'="'+key+'" content="'+esc(val)+'">\n</head>');
};
for(const [p,t] of Object.entries(targets)){
 let h=read(p);
 const canonical=origin+t.route;
 assert(h.includes('rel="canonical" href="'+canonical+'"'),p+' canonical');
 if(t.title){
  h=h.replace(/<title[^>]*>[\s\S]*?<\/title>/i,'<title>'+esc(t.title)+'</title>');
  for(const [k,v,a] of [['description',t.description,'name'],['og:title',t.title,'property'],['og:description',t.description,'property'],['twitter:title',t.title,'name'],['twitter:description',t.description,'name'],['og:image:alt',t.title,'property']])h=meta(h,k,v,a);
 }
 // Existing content slots only; preserve the exact V10 containers and controls.
 if(p==='wiki.html'){
  h=once(h,'Tra cứu súng trường tấn công (AR), SMG, DMR, súng bắn tỉa, shotgun, LMG và các loại vũ khí khác.','Tra cứu thông số súng PUBG Mobile theo nhóm AR, SMG, DMR, súng bắn tỉa, shotgun và LMG.');
 }
 if(p==='ban-cap-nhat.html'||p==='updates.html'){
  h=once(h,'Thông tin tệp Flash Beta được đặt riêng để tránh nhầm với các bản PUBG MOBILE Beta trong danh sách tải.','Thông tin tệp Flash Beta được đặt riêng để tránh nhầm với các bản PUBG MOBILE Beta. Xem thêm <a href="'+flash+'">PUBG Mobile Flash là gì?</a>');
 }
 if(p==='news.html'){
  // The existing topic card for updates is already a crawlable route.
  h=once(h,'<h1 id="news-title">TIN TỨC</h1>','<h1 id="news-title">TIN TỨC PUBG MOBILE</h1>');
 }
 if(t.route===flash){
  h=once(h,'<h2>6. Khi nào TrainingBot cập nhật thêm?</h2>','<h2>6. Theo dõi thông tin PUBG Mobile Flash ở đâu?</h2>');
  h=once(h,'TrainingBot sẽ bổ sung thông tin khi có xác nhận đáng tin cậy về giờ mở tải, dung lượng bản chính thức, hỗ trợ theo từng khu vực và hướng dẫn chuyển đổi giữa các phiên bản. Những nội dung chưa được nhà phát hành xác minh sẽ không được ghi thành thông số chắc chắn.','Bài viết ghi nhận thông báo và thông tin đăng ký trước tại thời điểm đăng, không xác nhận tình trạng tải hoặc hỗ trợ khu vực hiện nay. Xem <a href="/ban-cap-nhat">trang PUBG Mobile Beta và Flash Beta</a> để kiểm tra các bản thử nghiệm đang được TrainingBot liệt kê. Không coi thông tin bản thử nghiệm là thông số bản chính thức.');
 }
 const re=/<script\b[^>]*id=["']tb-seo-jsonld["'][^>]*>[\s\S]*?<\/script>/i;
 const tag=h.match(re)?.[0];assert(tag,p+' missing SEO graph');
 const data=JSON.parse(tag.slice(tag.indexOf('>')+1,tag.lastIndexOf('</script>')));
 const page=data['@graph'].find(n=>n['@id']===canonical+'#webpage');assert(page,p+' missing WebPage');
 page['@type']=t.type;
 if(t.title){page.name=t.title;page.description=t.description}
 page.about={'@type':'Thing',name:t.route===flash?'PUBG Mobile Flash':'PUBG Mobile'};
 if(t.route===flash){
  // Reuse the original publisher-supplied editorial dates; never invent new ones.
  const raw=/<script\b(?![^>]*\bid=)[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  const originals=[...h.matchAll(raw)].map(m=>({tag:m[0],node:JSON.parse(m[1])}));
  const old=originals.find(x=>x.node['@type']==='NewsArticle');
  assert(old,'Original Flash article schema missing');
  const article={...old.node,'@id':canonical+'#article',mainEntityOfPage:{'@id':canonical+'#webpage'},description:t.description,author:{'@id':origin+'/#organization'},publisher:{'@id':origin+'/#organization'},inLanguage:'vi-VN'};
  delete article['@context'];
  data['@graph']=data['@graph'].filter(n=>n['@type']!=='NewsArticle');
  data['@graph'].push(article);
  h=h.replace(old.tag,'');
  h=meta(h,'og:type','article','property');
  if(article.datePublished)h=meta(h,'article:published_time',article.datePublished,'property');
  if(article.dateModified)h=meta(h,'article:modified_time',article.dateModified,'property');
 }
 h=h.replace(re,()=>'<script id="tb-seo-jsonld" type="application/ld+json">'+JSON.stringify(data).replace(/</g,'\\u003c')+'</script>');
 assert(/noindex/i.test(h.match(/<meta[^>]*name=["']robots["'][^>]*>/i)?.[0]||'')===Boolean(t.alias),p+' robots changed');
 write(p,h);
}
console.log('SEO TOPICS: six public files optimized; canonical routes, archive dates and V10 layout preserved.');
