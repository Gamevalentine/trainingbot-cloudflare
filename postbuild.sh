#!/usr/bin/env bash
set -euo pipefail

test -f public/admin.html
test -f public/index.html
test -f public/news.html
test -f public/admin_posts_manual_v171.js
test -f public/admin_posts_feature_v173.js
test -f public/admin_posts_editor_v183.js
test -f public/site_posts_v171.js
test -f public/site_featured_posts_v173.js
node --check public/admin_posts_manual_v171.js >/dev/null
node --check public/admin_posts_feature_v173.js >/dev/null
node --check public/admin_posts_editor_v183.js >/dev/null
node --check public/site_posts_v171.js >/dev/null
node --check public/site_featured_posts_v173.js >/dev/null

node <<'NODE'
const fs=require('fs');
const file='public/admin.html';
let source=fs.readFileSync(file,'utf8');
const manual='admin_posts_manual_v171.js';
const feature='admin_posts_feature_v173.js';
const editor='admin_posts_editor_v183.js';
if(!source.includes(manual)||!source.includes(feature)||!source.includes(editor)){
  const marker='document.open();document.write(h);document.close()';
  if(!source.includes(marker))throw new Error('Admin V2 loader marker not found');
  const scripts=`<script defer src="/${manual}?v=186"><\\/script><script defer src="/${feature}?v=173"><\\/script><script defer src="/${editor}?v=186"><\\/script>`;
  source=source.replace(marker,`h=h.replace('</body>','${scripts}</body>');${marker}`);
}
// Force-update already inserted URLs too; caching must not keep the faulty upload UI.
source=source.replace(/admin_posts_manual_v171\.js\?v=\d+/g,"admin_posts_manual_v171.js?v=186");
source=source.replace(/admin_posts_editor_v183\.js\?v=\d+/g,"admin_posts_editor_v183.js?v=186");
fs.writeFileSync(file,source);
NODE

for page in public/index.html public/news.html; do
  if ! grep -q 'site_posts_v171\.js' "$page"; then
    sed -i 's#</body>#  <script defer src="/site_posts_v171.js?v=173"></script>\n</body>#' "$page"
  fi
done

if ! grep -q 'site_featured_posts_v173\.js' public/news.html; then
  sed -i 's#</body>#  <script defer src="/site_featured_posts_v173.js?v=174"></script>\n</body>#' public/news.html
fi

# ADM-01: guarded readable state corrections to generated Admin HTML only.
node tools/admin/adm01-runtime-transform.mjs

# ADM-02/03 only: append readable presentation logic after all legacy Admin
# scripts (includes Bài viết and Theo dõi truy cập dynamic navigation).
test -f public/admin-stage-b-ui.js
node --check public/admin-stage-b-ui.js
node <<'NODE'
const fs=require('fs'),p='public/admin.html';
let source=fs.readFileSync(p,'utf8');
const marker='document.open();document.write(h);document.close()';
if(!source.includes(marker))throw new Error('Stage B Admin loader marker changed');
if(source.includes('admin-stage-b-ui.js'))throw new Error('Stage B UI accidentally injected twice');
const statement="h=h.replace('</body>','<script defer src=\"/admin-stage-b-ui.js?v=1\"><\\/script></body>');";
source=source.replace(marker,statement+marker);
fs.writeFileSync(p,source);
NODE
grep -q 'admin-stage-b-ui.js' public/admin.html


# ADM-04/05/06: install the readable Stage C UI only AFTER Stage B is loaded.
# All Admin functions keep their original authentication and DB binding.
test -f public/admin-stage-c-ui.js
node --check public/admin-stage-c-ui.js
node --check public/admin_posts_manual_v171.js
node --check public/admin_posts_editor_v183.js
node --check public/admin_posts_feature_v173.js
node <<'NODE'
const fs=require('fs'),path='public/admin.html';
let html=fs.readFileSync(path,'utf8');
const marker='document.open();document.write(h);document.close()';
if(!html.includes(marker)||!html.includes('admin-stage-b-ui.js'))throw Error('Stage C requires intact Stage B loader');
if(html.includes('admin-stage-c-ui.js'))throw Error('Stage C duplicate injection');
html=html.replace(marker,"h=h.replace('</body>','<script defer src=\"/admin-stage-c-ui.js?v=2\"><\\/script></body>');"+marker);
fs.writeFileSync(path,html);
NODE
grep -q 'admin-stage-c-ui.js' public/admin.html


# ADM-07: apply audited state fixes to *generated* Admin only, leaving packed source untouched.
node --check tools/admin/adm07-runtime-state-transform.mjs
node tools/admin/adm07-runtime-state-transform.mjs
test -f public/admin-stage-d-ui.js
node --check public/admin-stage-d-ui.js
node <<'NODE'
const fs=require('fs'),file='public/admin.html';let html=fs.readFileSync(file,'utf8');
const marker='document.open();document.write(h);document.close()';
if(!html.includes(marker)||!html.includes('admin-stage-c-ui.js'))throw Error('Stage D depends on completed Stage C loader');
if(html.includes('admin-stage-d-ui.js'))throw Error('Stage D script unexpectedly duplicated');
html=html.replace(marker,"h=h.replace('</body>','<script defer src=\"/admin-stage-d-ui.js?v=1\"><\\/script></body>');"+marker);
fs.writeFileSync(file,html);
NODE
grep -q 'admin-stage-d-ui.js' public/admin.html


# VISUAL V3: a dedicated presentation layer after the fully initialized
# Admin A–E runtime. Does not affect the public website or API handlers.
test -f public/admin-visual-v3.js
test -f public/admin-visual-v3.css
node --check public/admin-visual-v3.js
node <<'NODE'
const fs=require('fs'),file='public/admin.html';
let html=fs.readFileSync(file,'utf8');
const marker='document.open();document.write(h);document.close()';
if(!html.includes(marker)||!html.includes('admin-stage-d-ui.js'))throw Error('Visual V3 requires completed Admin A-E');
if(html.includes('admin-visual-v3.js'))throw Error('Visual V3 script duplicated');
const inject="h=h.replace('</body>','<script defer src=\"/admin-visual-v3.js?v=3\"><\\/script></body>');";
html=html.replace(marker,inject+marker);
fs.writeFileSync(file,html);
NODE
grep -q 'admin-visual-v3.js' public/admin.html


# Header 205: clone the approved Community header into the 6 main pages
# after all Page transformations. No Admin, API, D1 or R2 modifications.
node --check tools/public/unify-main-header.mjs
node tools/public/unify-main-header.mjs
test -f public/tb-community-header-v205.css
for page in index ban-cap-nhat news wiki community contact; do
  grep -q 'tb-community-header-v205.css' "public/$page.html"
  grep -q 'tb-community-header-unified' "public/$page.html"
done


# Admin V5: six categories in sidebar, all function cards on the main screen.
# The original 13 legacy links and their handlers remain intact but hidden.
test -f public/admin-six-groups-v5.js
test -f public/admin-six-groups-v5.css
node --check public/admin-six-groups-v5.js
test -f public/admin-command-center-v1.js
test -f public/admin-dashboard-overview-v1.js
test -f public/admin-dashboard-overview-v1.css
node --check public/admin-dashboard-overview-v1.js
test -f public/admin-command-center-v1.css
node --check public/admin-command-center-v1.js
node <<'NODE'
const fs=require("node:fs"),file="public/admin.html";
let html=fs.readFileSync(file,"utf8");
const marker="document.open();document.write(h);document.close()";
if(!html.includes(marker)||!html.includes("admin-visual-v3.js"))throw Error("V5 requires completed Admin V3");
if(html.includes("admin-six-groups-v5.js"))throw Error("V5 duplicated");
// The reconstructed Admin HTML uses document.open/write/close; deferring the
// final script inside that HTML can prevent execution in Chrome. Attach it to
// the finished document explicitly after document.close().
const attach=';setTimeout(()=>{const s=document.createElement("script");s.src="/admin-six-groups-v5.js?v=2";s.onload=()=>{const loadDashboard=()=>{if(document.getElementById("tbAdminDashboardScript"))return;const d=document.createElement("script");d.id="tbAdminDashboardScript";d.src="/admin-dashboard-overview-v1.js?v=1";document.body?.append(d)};let c=document.getElementById("tbAdminCommandScript");if(c){if(c.dataset.loaded==="true")loadDashboard();else c.addEventListener("load",loadDashboard,{once:true});return}c=document.createElement("script");c.id="tbAdminCommandScript";c.src="/admin-command-center-v1.js?v=1";c.onload=()=>{c.dataset.loaded="true";loadDashboard()};document.body?.append(c)};document.body?.append(s)},0)';
html=html.replace(marker,marker+attach);
fs.writeFileSync(file,html);
NODE
grep -q 'admin-six-groups-v5.js' public/admin.html
grep -q 'admin-command-center-v1.js' public/admin.html
grep -q 'admin-dashboard-overview-v1.js' public/admin.html

# ADMIN-COMMUNITY-INVITE-01: add protected popup schedule controls to the existing System panel.
test -f public/admin-community-invite-settings-v1.js
node --check public/admin-community-invite-settings-v1.js
node tools/qa/community-invite-settings-qa.mjs
node <<'NODE'
const fs=require("node:fs"),file="public/admin.html";
let html=fs.readFileSync(file,"utf8");
const marker="document.open();document.write(h);document.close()";
if(!html.includes(marker)||!html.includes("admin-six-groups-v5.js"))throw Error("Community invite Admin controls require Admin V5 loader");
if(html.includes("admin-community-invite-settings-v1.js"))throw Error("Community invite Admin controls already injected");
const attach=';setTimeout(()=>{const s=document.createElement("script");s.id="tbAdminCommunityInviteSettingsScript";s.src="/admin-community-invite-settings-v1.js?v=1";document.body?.append(s)},0)';
html=html.replace(marker,marker+attach);
fs.writeFileSync(file,html);
NODE
grep -q 'admin-community-invite-settings-v1.js' public/admin.html
# Admin V5 isolated fake-data Preview; NEVER emit Demo from main/Production.
if [[ "${CF_PAGES_BRANCH:-}" == "aion-trainingbot-admin-six-groups-20261029" || "${TRAININGBOT_LOCAL_DEMO:-}" == "1" ]]; then
  test -f public/admin-demo-runtime.js
  node --check public/admin-demo-runtime.js
  node tools/admin/build-demo.mjs
  test -f public/admin-demo.html
  if grep -q 'admin-demo-runtime.js' public/admin.html; then
    echo "Demo runtime leaked into real Admin" >&2; exit 1
  fi
else
  rm -f public/admin-demo-runtime.js public/admin-demo.html
fi


# Wiki V2 Stage B: additional public presentation only, after existing v149
# data patches and preserved weapon/vehicle/map detail handlers.
test -f public/wiki.html
test -f public/wiki-stage-b-v2.css
test -f public/wiki-stage-b-v2.js
node --check public/wiki-stage-b-v2.js
node <<'NODE'
const fs=require("node:fs");
const file="public/wiki.html";
let html=fs.readFileSync(file,"utf8");
if(!html.includes('wiki_audit_v149.js'))throw Error("Wiki B requires existing audited runtime");
if(html.includes("wiki-stage-b-v2.js")||html.includes("wiki-stage-b-v2.css"))throw Error("Wiki B duplicate");
html=html.replace("</head>",'<link rel="stylesheet" href="/wiki-stage-b-v2.css?v=1">\n</head>');
html=html.replace("</body>",'<script defer src="/wiki-stage-b-v2.js?v=1"></script>\n</body>');
fs.writeFileSync(file,html);
NODE
grep -q wiki-stage-b-v2.css public/wiki.html
grep -q wiki-stage-b-v2.js public/wiki.html

# Wiki V2 Stage C — source-backed historical weapon profiles, Preview only.
# No API/Worker/D1/R2 changes. Builds on A (PR21) and B (PR22).
test -f public/wiki-stage-b-v2.js
test -f public/wiki-stage-c-weapon.js
test -f public/wiki-stage-c-weapon.css
test -f public/wiki-stage-c-evidence.json
node --check public/wiki-stage-c-weapon.js
node -e "const e=require('./public/wiki-stage-c-evidence.json');if(e.schemaVersion!=='wiki-c1'||!Object.keys(e.weapons).length)process.exit(2)"
node <<'NODE'
const fs=require('node:fs'),file='public/wiki.html';
let html=fs.readFileSync(file,'utf8');
for(const required of ['wiki-stage-b-v2.js','wiki_verified_data_v145.js','wiki_audit_v149.js']){
 if(!html.includes(required))throw Error('Wiki C requires prior loader '+required);
}
if(html.includes('wiki-stage-c-weapon.js'))throw Error('Wiki C duplicated');
const script='<script defer src="/wiki-stage-c-weapon.js?v=1"></script>';
html=html.replace('</body>',script+'\n</body>');
fs.writeFileSync(file,html);
NODE
grep -q wiki-stage-c-weapon.js public/wiki.html
if grep -q wiki-stage-c-weapon.js public/admin.html; then
 echo 'Wiki C leaked into Admin' >&2; exit 2
fi

# Wiki V2 Stage D: read-only source panels for attachments, vehicles and maps.
test -f public/wiki-stage-d-v2.js
test -f public/wiki-stage-d-v2.css
test -f public/wiki-stage-d-evidence.json
node --check public/wiki-stage-d-v2.js
node -e "const e=require('./public/wiki-stage-d-evidence.json');if(e.schemaVersion!=='wiki-d1'||e.coverage.attachments.total!==51||e.coverage.vehicles.total!==26||e.coverage.maps.total!==8)process.exit(2)"
node <<'NODE'
const fs=require('node:fs'),p='public/wiki.html';
let h=fs.readFileSync(p,'utf8');
if(!h.includes("wiki-stage-c-weapon.js")||!h.includes("wiki-stage-b-v2.js"))throw Error('Wiki D requires B and C');
if(h.includes("wiki-stage-d-v2.js"))throw Error('Wiki D script duplicated');
h=h.replace('</body>','<script defer src="/wiki-stage-d-v2.js?v=1"></script>\n</body>');
fs.writeFileSync(p,h);
NODE
grep -q wiki-stage-d-v2.js public/wiki.html
if grep -q wiki-stage-d-v2.js public/admin.html; then echo 'Wiki D leaked into Admin' >&2; exit 2; fi

# Wiki V2 Stage E — source-safe comparison, 2 to 3 weapons, Preview only.
test -f public/wiki-stage-e-compare.js
test -f public/wiki-stage-e-compare.css
test -f public/wiki-stage-c-evidence.json
node --check public/wiki-stage-e-compare.js
node <<'NODE'
const fs=require('node:fs'),p='public/wiki.html';
let h=fs.readFileSync(p,'utf8');
for(const file of ['wiki-stage-b-v2.js','wiki-stage-c-weapon.js','wiki-stage-d-v2.js','wiki_verified_data_v145.js']){
 if(!h.includes(file))throw Error('Wiki E requires prior loader '+file);
}
if(h.includes("wiki-stage-e-compare.js"))throw Error('Wiki E script duplicated');
h=h.replace('</body>','<script defer src="/wiki-stage-e-compare.js?v=1"></script>\n</body>');
fs.writeFileSync(p,h);
const v145=fs.readFileSync('public/wiki_verified_data_v145.js','utf8');
if(!v145.includes('window.__TB_WIKI_E__?.selecting'))throw Error('Wiki E compare capture guard missing');
if(fs.readFileSync('public/admin.html','utf8').includes('wiki-stage-e-compare.js'))throw Error('E leaked into Admin');
NODE


# Wiki V2 Stage F — searchable editorial practice guides with read-only C/D sources.
# Stage F is an isolated presentation layer installed *after* Wiki E.
for asset in wiki-stage-f-guides.js wiki-stage-f-guides.css wiki-stage-f-guides.json; do
  test -f "public/$asset"
done
node --check public/wiki-stage-f-guides.js
node -e "const d=require('./public/wiki-stage-f-guides.json'); if(d.schemaVersion!=='wiki-f1'||d.guides.length!==16||new Set(d.guides.map(x=>x.id)).size!==16)process.exit(2)"
node <<'NODE'
const fs=require('node:fs'),p='public/wiki.html';
let h=fs.readFileSync(p,'utf8');
for(const prior of ['wiki-stage-b-v2.js','wiki-stage-c-weapon.js','wiki-stage-d-v2.js','wiki-stage-e-compare.js']){
 if(!h.includes(prior))throw Error('Wiki F requires '+prior);
}
if(h.includes('wiki-stage-f-guides.js')||h.includes('wiki-stage-f-guides.css'))throw Error('Wiki F duplicate');
h=h.replace('</head>','<link rel="stylesheet" href="/wiki-stage-f-guides.css?v=1">\n</head>');
h=h.replace('</body>','<script defer src="/wiki-stage-f-guides.js?v=1"></script>\n</body>');
fs.writeFileSync(p,h);
if(fs.readFileSync('public/admin.html','utf8').includes('wiki-stage-f-guides.js'))throw Error('Wiki F must not load in Admin');
NODE

# Wiki V2 G — isolated Admin review workbench, gated to G Preview or local QA.
# No release path: Production/Admin remain unchanged until separate approval.
if [[ "${CF_PAGES_BRANCH:-}" == "main" || "${CF_PAGES_BRANCH:-}" == "release/gaming-hub-v10-20261204" || "${CF_PAGES_BRANCH:-}" == "aion-trainingbot-wiki-v2-public-release-20261029" || "${CF_PAGES_BRANCH:-}" == "aion-trainingbot-wiki-stage-g-20261029" || "${CF_PAGES_BRANCH:-}" == "aion-trainingbot-wiki-stage-h-20261029" || "${CF_PAGES_BRANCH:-}" == "aion-trainingbot-wiki-stage-i-20261029" || "${CF_PAGES_BRANCH:-}" == "aion-trainingbot-seo-recovery-20261029" || "${TRAININGBOT_LOCAL_G_QA:-}" == "1" || "${TRAININGBOT_LOCAL_H_QA:-}" == "1" || "${TRAININGBOT_LOCAL_I_QA:-}" == "1" ]]; then
  for asset in wiki-stage-g-snapshot.js admin-wiki-stage-g.js admin-wiki-stage-g.css wiki-stage-f-guides.json; do
    test -f "public/$asset"
  done
  node --check public/wiki-stage-g-snapshot.js
  node --check public/admin-wiki-stage-g.js
  node <<'NODE'
const fs=require('node:fs');
const wiki='public/wiki.html',admin='public/admin.html';
let w=fs.readFileSync(wiki,'utf8');
if(!w.includes('wiki-stage-f-guides.js')||w.includes('wiki-stage-g-snapshot.js'))throw Error('G requires F and no duplicate');
w=w.replace('</body>','<script defer src="/wiki-stage-g-snapshot.js?v=1"></script>\n</body>');
fs.writeFileSync(wiki,w);
let h=fs.readFileSync(admin,'utf8');
const marker='document.open();document.write(h);document.close()';
if(!h.includes(marker)||!h.includes('admin-six-groups-v5.js'))throw Error('G requires genuine protected Admin V5');
if(h.includes('admin-wiki-stage-g.js'))throw Error('G duplicated');
const attach=';setTimeout(()=>{const l=document.createElement("link");l.rel="stylesheet";l.href="/admin-wiki-stage-g.css?v=1";document.head.append(l);const s=document.createElement("script");s.src="/admin-wiki-stage-g.js?v=1";document.body?.append(s)},150)';
h=h.replace(marker,marker+attach);
fs.writeFileSync(admin,h);
if(w.includes('admin-wiki-stage-g.js')||h.includes('wiki-stage-g-snapshot.js'))throw Error('Wiki/Admin boundaries violated');
NODE
else
  rm -f public/admin-wiki-stage-g.js public/admin-wiki-stage-g.css public/wiki-stage-g-snapshot.js
fi

# Wiki V2 H — only H branch or explicit QA flag; no Worker/D1/R2 writes.
if [[ "${CF_PAGES_BRANCH:-}" == "main" || "${CF_PAGES_BRANCH:-}" == "release/gaming-hub-v10-20261204" || "${CF_PAGES_BRANCH:-}" == "aion-trainingbot-wiki-v2-public-release-20261029" || "${CF_PAGES_BRANCH:-}" == "aion-trainingbot-wiki-stage-h-20261029" || "${CF_PAGES_BRANCH:-}" == "aion-trainingbot-wiki-stage-i-20261029" || "${CF_PAGES_BRANCH:-}" == "aion-trainingbot-seo-recovery-20261029" || "${TRAININGBOT_LOCAL_H_QA:-}" == "1" || "${TRAININGBOT_LOCAL_I_QA:-}" == "1" ]]; then
  test -f public/wiki-stage-h-perf.js
  node --check public/wiki-stage-h-perf.js
  node --check tools/wiki/stage-h-build.mjs
  node tools/wiki/stage-h-build.mjs
  node <<'NODE'
const fs=require('node:fs'),p='public/wiki.html';
let h=fs.readFileSync(p,'utf8');
if(!h.includes('wiki-stage-f-guides.js')||!h.includes('wiki-stage-g-snapshot.js'))throw Error('Wiki H requires F and G Preview');
if(h.includes('wiki-stage-h-perf.js'))throw Error('H loader duplicated');
h=h.replace('</body>','<script defer src="/wiki-stage-h-perf.js?v=1"></script>\n</body>');
fs.writeFileSync(p,h);
if(fs.readFileSync('public/admin.html','utf8').includes('wiki-stage-h-perf.js'))throw Error('H leaked into Admin');
NODE
else
  rm -f public/wiki-stage-h-perf.js
fi

# SEO-08 — enrich three original thin editorial category pages after Wiki V2 build.
# Preserve original route, canonical metadata, site header/footer and JS.
node --check tools/seo/seo-category-enhance.mjs
node tools/seo/seo-category-enhance.mjs

# SEO content hygiene — internal navigation must not point at the noindex /updates alias.
node tools/seo/seo-legacy-links.mjs

# UI-NAV-01: show "Beta" for the existing /ban-cap-nhat destination.
# Run after unified header and SEO rewrites; do not change routes, canonical or Admin.
node <<'NODE'
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve('public');
const required = ['index.html','ban-cap-nhat.html','news.html','wiki.html','community.html','contact.html'];
let replaced = 0;
function walk(folder) {
  return fs.readdirSync(folder,{withFileTypes:true}).flatMap(entry => {
    const full=path.join(folder,entry.name);
    return entry.isDirectory() ? walk(full) : [full];
  });
}
const anchor=/(<a\b[^>]*\bhref=(["'])\/ban-cap-nhat\2[^>]*>)\s*Bản cập nhật\s*(<\/a>)/gi;
for(const file of walk(root)) {
  if(!file.endsWith('.html'))continue;
  const rel=path.relative(root,file).split(path.sep).join('/');
  if(/^(admin(?:-|\/|\.html)|contact-inbox\.html$)/i.test(rel))continue;
  const html=fs.readFileSync(file,'utf8');
  const revised=html.replace(/<header\b[^>]*>[\s\S]*?<\/header>/gi,header=>
    header.replace(anchor,(_all,open,_quote,close)=>{replaced++;return open+'Beta'+close;})
  );
  if(revised!==html)fs.writeFileSync(file,revised);
}
for(const name of ['navigation_v124.js','mobile_menu_v5.js']) {
  const file=path.join(root,name);
  if(!fs.existsSync(file))continue;
  const js=fs.readFileSync(file,'utf8');
  const revised=js.replace(/Bản cập nhật/g,'Beta');
  if(revised!==js)fs.writeFileSync(file,revised);
}
for(const page of required) {
  const html=fs.readFileSync(path.join(root,page),'utf8');
  const header=(html.match(/<header\b[^>]*>[\s\S]*?<\/header>/i)||[])[0]||'';
  const matches=header.match(/<a\b[^>]*\bhref=(["'])\/ban-cap-nhat\1[^>]*>\s*Beta\s*<\/a>/gi)||[];
  if(matches.length!==1)throw Error('UI-NAV-01: exactly one desktop Beta link expected on '+page);
  if(!/<nav\b[^>]*class="mobile-nav"/i.test(header))throw Error('UI-NAV-01: mobile navigation mount missing on '+page);
}
const homePage = fs.readFileSync(path.join(root,'index.html'),'utf8');
const betaPage = fs.readFileSync(path.join(root,'ban-cap-nhat.html'),'utf8');
if(homePage.includes('id="tbLatestBeta"') || homePage.includes('id="tbFlashMount"')) {
  throw Error('UI-NAV-01: Beta download cards must not appear on homepage');
}
if(!homePage.includes('href="/ban-cap-nhat#tb-beta-versions"')) {
  throw Error('UI-NAV-01: homepage CTA must open the Beta section');
}
if(!betaPage.includes('id="tbFlashMount"') || !betaPage.includes('id="tb-beta-versions"')) {
  throw Error('UI-NAV-01: both regular Beta and Flash Beta must appear on Beta page');
}
console.log('UI-NAV-01: Beta navigation verified on six main pages; '+replaced+' labels updated');
NODE

# LIC-04: generate social PNG images only from the in-repo original vector/art source.
# No external media download, font, API, D1 or R2 request.
node --check tools/seo/lic04-build-png.mjs
node tools/seo/lic04-build-png.mjs

# TrainingBot TikTok channel profile-link normalization
# Only profile hyperlinks change; original /video/ links and IDs remain untouched.
node <<'NODE'
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve('public');
const newChannel = 'https://www.tiktok.com/@training.bott';
let count = 0;
function visit(folder) {
  for (const entry of fs.readdirSync(folder, {withFileTypes:true})) {
    const file = path.join(folder, entry.name);
    if (entry.isDirectory()) visit(file);
    else if (entry.isFile() && /\.(html|js)$/.test(entry.name)) {
      const original = fs.readFileSync(file, 'utf8');
      const updated = original
        .replace(/https:\/\/www\.tiktok\.com\/@(?:trainingbot\.ai2|trainingbbot)(?=["'\s<>?]|$)/g, newChannel)
        .replace(/(>♪\s*&nbsp;\s*)@(?:trainingbot\.ai2|trainingbbot)(?=<\/a>)/g, '$1@training.bott');
      if (updated !== original) {
        fs.writeFileSync(file, updated);
        count++;
      }
    }
  }
}
visit(root);
console.log('TikTok channel profile links normalized in ' + count + ' generated files.');
NODE

# AI-ENTRY-01: make the existing, quota-limited Visitor AI reachable from all
# six main public pages, without adding Preview credentials to Production.
# This runs after the header unification and existing Beta navigation checks.
# Admin, staging API bindings, D1/R2 and all other public pages are unchanged.
test -f public/visitor-ai-widget-v2.css
test -f public/visitor-ai-widget-v2.js
test -f functions/ai.js
node --check tools/public/visitor-ai-entry.mjs
node --check public/visitor-ai-widget-v2.js
node --check functions/ai.js
node tools/public/visitor-ai-entry.mjs
node --check tools/qa/public-ai-entry-qa.mjs
node tools/qa/public-ai-entry-qa.mjs
# First-party iOS Safari chat backend: no third-party iframe/cookies on mobile.
test -f public/ai-widget.js
test -f public/ai-widget.css
test -f functions/ai-widget.js
test -f functions/_lib/ai_widget_public_proxy.js
node --check public/ai-widget.js
node --check functions/ai-widget.js
node --check functions/_lib/ai_widget_public_proxy.js
node --check tools/qa/public-ai-bridge-qa.mjs
node tools/qa/public-ai-bridge-qa.mjs
# iPhone Safari: focus must not zoom the page or hide Send behind keyboard.
node --check tools/qa/ai-widget-ios-keyboard-qa.mjs
node tools/qa/ai-widget-ios-keyboard-qa.mjs

# COMMUNITY-INVITE-01: welcome first-time visitors with Telegram/Discord choices.
# Run after public navigation, chat widget and article asset checks, to avoid
# altering Admin pages, D1, or the existing AI chat controls.
test -f public/community-invite-v1.css
test -f public/community-invite-v1.js
node --check public/community-invite-v1.js
node --check tools/public/community-invite.mjs
node tools/public/community-invite.mjs
node --check tools/qa/community-invite-qa.mjs
node tools/qa/community-invite-qa.mjs

# DISCORD-LINK-01: no stale invite on rendered public pages or scripts.
# Ensure the branded modal, footer and contact/community entry points all
# point at the single updated community invite, including cache-busted pages.
if grep -RIl --include='*.html' --include='*.js' --include='*.json' '5u5PbZMqx' public | grep -q .; then
  echo 'DISCORD-LINK-01: expired Discord invitation still exists in public build' >&2
  exit 1
fi
grep -Fq 'https://discord.com/invite/5BVF9YeFCM' public/community-invite-v1.js
grep -Fq 'https://discord.com/invite/5BVF9YeFCM' public/footer_v135.js
grep -Fq 'https://discord.com/invite/5BVF9YeFCM' public/community.html
grep -Fq 'https://discord.com/invite/5BVF9YeFCM' public/contact.html
grep -Fq 'community-invite-v1.js?v=5' public/index.html
grep -Fq 'footer_v135.js?v=207' public/index.html


# Gaming Hub V10 public release. Preserve production SEO and Admin.
if [[ "${CF_PAGES_BRANCH:-}" == "main" || "${CF_PAGES_BRANCH:-}" == "release/gaming-hub-v10-20261204" ]]; then
  node <<'NODE'
const fs=require("node:fs");
const assert=require("node:assert/strict");
const pages=["index.html","news.html","updates.html","ban-cap-nhat.html","wiki.html","community.html","contact.html","news-versions.html","news-esports.html","news-community.html"];
const icon=(path)=>'<svg viewBox="0 0 24 24" aria-hidden="true">'+path+'</svg>';
const quick='<nav class="hub-quick" aria-label="Truy cập nhanh">'+[
 ["/news",icon('<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/>'),"Tin tức"],
 ["/community",icon('<circle cx="9" cy="8" r="3"/><path d="M3 20v-2a6 6 0 0 1 12 0v2M17 5a3 3 0 0 1 0 6M18 14a5 5 0 0 1 3 4v2"/>'),"Cộng đồng"],
 ["#tbFeaturedVideos",icon('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m10 9 5 3-5 3z"/>'),"Video nổi bật"],
 ["/contact",icon('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 6 9 7 9-7"/>'),"Liên hệ"]
].map(([href,svg,title])=>'<a href="'+href+'">'+svg+'<span>'+title+'</span></a>').join('')+'</nav>';
// Include the existing static news detail pages, not Admin or legal pages.
for(const name of fs.readdirSync("public")){
 if(/^news-[a-z0-9-]+\.html$/.test(name)&&!pages.includes(name))pages.push(name);
}
for(const page of pages){
 const path="public/"+page;
 if(!fs.existsSync(path))continue;
 let html=fs.readFileSync(path,"utf8");
 assert(/<body\b/i.test(html)&&/<\/head>/i.test(html),page+" body/head");
 html=html.replace(/<body\b([^>]*)>/i,(_,attrs)=>{
  if(/\bclass\s*=\s*["']/i.test(attrs))return '<body'+attrs.replace(/\bclass\s*=\s*(["'])(.*?)\1/i,(_,q,cls)=>'class='+q+cls+' tb-hub-demo'+q)+'>';
  return '<body'+attrs+' class="tb-hub-demo">';
 });
 html=html.replace(/<\/head>/i,'<link rel="stylesheet" href="/gaming-hub-preview-v1.css?v=11">\n</head>');
 if(/^news-/.test(page)&&!["news-versions.html","news-esports.html","news-community.html"].includes(page)){
  if(!html.includes("tb-community-header-v205.css"))html=html.replace(/<\/head>/i,'<link rel="stylesheet" href="/tb-community-header-v205.css?v=205">\n</head>');
  html=html.replace(/<body\b([^>]*)>/i,(_,attrs)=>'<body'+attrs.replace(/class="([^"]*)"/,(_,cls)=>'class="'+cls+(cls.includes("tb-community-header-unified")?'':' tb-community-header-unified')+'"')+'>');
  html=html.replace(/(<article\b[^>]*class="[^"]*(?:tb-article-wrap|tb-flash-wrap|tb-user-wrap)[^"]*"[^>]*>)/i,'$1<nav class="hub-article-breadcrumb" aria-label="Đường dẫn"><a href="/">Trang chủ</a><span aria-hidden="true">/</span><a href="/news">Tin tức</a><span aria-hidden="true">/</span><span>Bài viết</span></nav>');
 }
 if(page==="index.html"){
  html=html.replace(/<h1>TrainingBot: <span class="gradient-text">Tin PUBG Mobile, Beta và Wiki\.<\/span><\/h1>/,'<h1><span class="hub-brand-heading">TrainingBot:</span> Cập nhật PUBG.<br><span class="gradient-text">Chơi hiểu hơn.</span></h1>');
  html=html.replace(/<span class="tb203-hero-intro-desktop">[\s\S]*?<\/span>/,'<span class="tb203-hero-intro-desktop">TrainingBot là trang thông tin và cẩm nang PUBG Mobile bằng tiếng Việt — cập nhật tin tức, tải Beta và tra cứu Wiki.</span>');
  html=html.replace(/(<button id="tbHomeSearch" type="button">Tìm kiếm<\/button><\/div>)(<\/div><aside class="tb203-spotlight")/,'$1'+quick+'$2');
  assert(html.includes('class="hub-quick"'),"homepage quick links");
  assert(html.includes('Cập nhật PUBG.'),"homepage headline");
 }
 // V2: restructure the existing public page DOM, retaining all operational mounts.
 if(page==="wiki.html"){
  const start=html.indexOf('<div class="toolbar" id="catalog">');
  const main=html.indexOf('<section class="wiki-main">',start);
  const end=html.indexOf('</section>',main);
  assert(start>=0&&main>start&&end>main,"Wiki catalog structure");
  html=html.slice(0,start)+'<div class="hub-wiki-workspace">'+html.slice(start,end+10)+'</div>'+html.slice(end+10);
  html=html.replace('<div class="wrap toolbar-row">','<div class="wrap"><p class="hub-wiki-navtitle">DANH MỤC WIKI</p></div><div class="wrap toolbar-row">');
  html=html.replace(/(<div class="toolbar" id="catalog">[\s\S]*?)(<\/div>)(\s*<section class="wiki-main">)/, '$1<div class="wrap hub-wiki-extra"><a href="#tbP1Compare">So sánh hai vũ khí →</a><a href="#tb-wiki-nguon-kiem-chung">Nguồn kiểm chứng →</a></div>$2$3');
  assert(html.includes('class="wrap hub-wiki-extra"'),"Wiki quick navigation");
  assert(html.includes('id="tbP1Compare"')&&html.includes('id="tb-wiki-nguon-kiem-chung"'),"Wiki quick navigation targets");
 }
 if(page==="updates.html"||page==="ban-cap-nhat.html"){
  const anchor='<section class="release-hero">';
  assert(html.includes(anchor),"Beta release hero");
  html=html.replace(anchor,'<div class="hub-beta-heading"><span class="kicker">PUBG MOBILE</span><h2>Trung tâm tải Beta</h2><nav class="hub-beta-nav" aria-label="Điều hướng Beta"><a href="#tb-beta-versions">Các phiên bản Beta</a><a href="#tbFlashMount">Flash Beta</a><a href="#tb-game-release-help">Hướng dẫn cài đặt</a><a href="#pubg-mobile-47-beta">Tin bản thử nghiệm</a></nav></div>'+anchor);
 }
 if(page==="updates.html"||page==="ban-cap-nhat.html"){
  const start=html.indexOf('<section class="release-hero">');
  const flash=html.search(/<section\b[^>]*\bid="tbFlashMount"/);
  const end=html.indexOf('</section>',flash);
  assert(start>=0&&flash>start&&end>flash,"Beta panels structure");
  const regular=html.slice(start,flash);
  const flashHtml=html.slice(flash,end+10).replace("Các bản PUBG MOBILE FLASH BETA được đặt riêng bên dưới danh sách PUBG MOBILE Beta.","Chọn phiên bản Flash Beta để tải xuống.");
  html=html.slice(0,start)+'<div class="hub-beta-layout"><section class="hub-beta-regular" aria-label="PUBG Mobile Beta"><div class="hub-beta-panel-head"><h3>PUBG Mobile Beta</h3><p>Chọn phiên bản để xem các bản tải hiện có.</p></div>'+regular+'</section>'+flashHtml+'</div>'+html.slice(end+10);
  html=html.replace(/<\/body>/i,'<script defer src="/gaming-hub-preview-beta-v3.js?v=1"></script>\n</body>');
 }
 if(page==="news.html"){
  const anchor='<div class="tb-portal-grid">';
  assert(html.includes(anchor),"News portal structure");
  html=html.replace(anchor,'<nav class="hub-news-topics" aria-label="Chủ đề tin tức"><a href="/news" aria-current="page">Tất cả</a><a href="/news-versions">Bản cập nhật</a><a href="/news-esports">Esports</a><a href="/news-community">Cộng đồng</a><a class="hub-news-jump" href="#latest-title">Tin mới nhất ↓</a></nav>'+anchor);
 }
 if(["news-versions.html","news-esports.html","news-community.html"].includes(page)){
  assert(html.includes("tb-category-hero")&&html.includes("tb-category-content"),page+" topic layout");
 }
 html=html.replaceAll("footer_v135.js?v=207","footer_v135.js?v=209");
 assert(html.includes('tb-hub-demo')&&html.includes('/gaming-hub-preview-v1.css?v=11'),page+" preview injection");
 fs.writeFileSync(path,html);
}
assert(!fs.readFileSync("public/admin.html","utf8").includes('gaming-hub-preview-v1.css'),"Admin must stay unchanged");
console.log("GAMING HUB: public V10 theme; Admin and SEO preserved");
NODE
fi

# SEO topic targeting; metadata and existing public content only.
node tools/seo/seo-topic-targets.mjs
