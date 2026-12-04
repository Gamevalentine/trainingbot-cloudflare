import fs from 'node:fs';
import assert from 'node:assert/strict';
const read=p=>fs.readFileSync('public/'+p+'.html','utf8');
for(const [p,term] of [['index','TrainingBot'],['ban-cap-nhat','PUBG Mobile Beta'],['wiki','Thông số súng'],['news','Tin tức PUBG Mobile'],['news-pubg-mobile-flash-phat-hanh-13-11-2026','PUBG Mobile Flash']]){
 const h=read(p);assert(h.match(/<title[^>]*>([\s\S]*?)<\/title>/i)[1].includes(term),p+' topic title');
 assert.equal((h.match(/<meta\b[^>]*name=["']description["'][^>]*>/gi)||[]).length,1,p+' duplicate descriptions');
 assert.equal((h.match(/<link\b[^>]*rel=["']canonical["'][^>]*>/gi)||[]).length,1,p+' canonical');
 const graph=JSON.parse(h.match(/<script id="tb-seo-jsonld" type="application\/ld\+json">([\s\S]*?)<\/script>/)[1])['@graph'];
 assert(graph.some(n=>['WebPage','CollectionPage'].includes(n['@type'])),p+' page schema');
 assert(!/<meta[^>]*name=["']robots["'][^>]*content=["'][^"']*noindex/i.test(h),p+' noindex');
}
const flash=read('news-pubg-mobile-flash-phat-hanh-13-11-2026');
const article=JSON.parse(flash.match(/<script id="tb-seo-jsonld" type="application\/ld\+json">([\s\S]*?)<\/script>/)[1])['@graph'].filter(n=>n['@type']==='NewsArticle');
assert.equal(article.length,1);assert.equal(article[0].datePublished,'2026-11-06T00:00:00+07:00');
assert(flash.includes('property="og:type" content="article"'));
assert(read('wiki').includes('Tra cứu thông số súng PUBG Mobile'));
assert(read('ban-cap-nhat').includes('href="/news-pubg-mobile-flash-phat-hanh-13-11-2026"'));
assert(/noindex/.test(read('updates').match(/<meta[^>]*name=["']robots["'][^>]*>/i)[0]));
console.log('PASS: five keyword landing pages, metadata uniqueness, JSON-LD, historic Flash dates, internal links, aliases.');
