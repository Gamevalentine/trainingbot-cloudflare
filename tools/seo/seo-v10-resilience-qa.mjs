import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const load=async p=>import('data:text/javascript;base64,'+Buffer.from(readFileSync(p)).toString('base64'));
const {onRequestGet:sitemap}=await load('functions/sitemap-posts.xml.js');
const {onRequestGet:article}=await load('functions/bai-viet/[slug].js');
const denied=()=>{throw Error('DB unavailable')};
for(const env of [{},{DB:{prepare:denied}}]){
 const response=await sitemap({env});assert.equal(response.status,503);assert.equal(response.headers.get('cache-control'),'no-store');
}
const sample={slug:'seo-test',title:'Tin PUBG Mobile & thử nghiệm',summary:'Nội dung thử nghiệm.',content:'Bài viết kiểm thử.',rich_content:'',category:'Tin tức',cover_url:'',published_at:'2026-11-01',updated_at:null};
let reads=0;
const DB={prepare(sql){assert(!/\b(?:INSERT|UPDATE|DELETE|CREATE|ALTER|DROP)\b/i.test(sql));reads++;return {all:async()=>({results:[sample,sample,{slug:'invalid/path'},{slug:'valid-no-date',updated_at:null,published_at:null}]}),bind:()=>({first:async()=>sample,all:async()=>({results:[]})})}}};
const sr=await sitemap({env:{DB}});assert.equal(sr.status,200);const xml=await sr.text();assert.equal((xml.match(/\/bai-viet\/seo-test<\/loc>/g)||[]).length,1);assert(!xml.includes('invalid/path'));assert(!xml.includes('1970-01-01'));
const ar=await article({env:{DB},params:{slug:sample.slug}});assert.equal(ar.status,200);const html=await ar.text();assert(html.includes('tb-hub-demo tb-community-header-unified'));assert(html.includes('gaming-hub-preview-v1.css?v=11'));
const graph=JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1])['@graph'];const bc=graph.find(x=>x['@type']==='BreadcrumbList');assert.equal(bc.itemListElement[1].item,'https://trainingbot.io.vn/news');const news=graph.find(x=>x['@type']==='NewsArticle');assert.equal(news.image[0],'https://trainingbot.io.vn/editorial-original-trainingbot-share.png');assert.equal(news.dateModified,news.datePublished);assert.equal(reads,3);
assert.equal((await article({env:{DB:{prepare:denied}},params:{slug:'seo-test'}})).status,503);
assert.equal((await article({env:{DB:{prepare:()=>({bind:()=>({first:async()=>null})})}},params:{slug:'missing'}})).status,404);
console.log('PASS: published sitemap, duplicates, transient D1 failure, honest timestamps, structured breadcrumbs, fallback image, V10 preserved, read-only SQL.');
