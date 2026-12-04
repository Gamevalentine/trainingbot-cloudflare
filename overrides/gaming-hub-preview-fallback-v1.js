/* Preview-only real article fallback if the Pages preview cannot read the post API. */
(()=>{
 const root=document.getElementById("tbHomeArticleGrid");
 if(!root||!document.body.classList.contains("tb-hub-demo"))return;
 const articles=[
 ["/news-pubg-mobile-flash-phat-hanh-13-11-2026","/pubg-mobile-flash-poster.webp","PUBG MOBILE FLASH ra mắt ngày 13/11/2026: Lịch phát hành và cách đăng ký trước"],
 ["/news-pubg-mobile-4-6","/news-pubg-mobile-4-6-bloodline-cover.svg?v=165","PUBG Mobile 4.6: Bloodline Awakening có gì mới?"],
 ["/news-pubg-mobile-4-6-skins-events","/news-pubg-mobile-4-6-skins-events.jpg?v=166","PUBG MOBILE 4.6: Lịch trang phục và sự kiện"]
 ];
 const el=(tag,cls,content)=>{const n=document.createElement(tag);n.className=cls;if(content)n.textContent=content;return n;};
 const restore=()=>{
  if(!root.querySelector(".tb202-error"))return;
  root.replaceChildren(...articles.map(([href,src,title])=>{
   const a=el("a","article-card tb-home-article-link");a.href=href;
   const cover=el("div","article-cover tb-home-cover"),img=el("img","");img.src=src;img.alt=title;img.loading="lazy";cover.append(img);
   const body=el("div","article-body");body.append(el("span","article-meta","Bài viết TrainingBot"),el("h3","",title));a.append(cover,body);return a;
  }));
 };
 const observer=new MutationObserver(restore);observer.observe(root,{childList:true});restore();
})();
