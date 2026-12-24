'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),vm=require('node:vm');
const paused=fs.existsSync(path.join(__dirname,'../content/locale-paused.json')); // foreign pages noindexed
const koOnly=new Set(JSON.parse(fs.readFileSync(path.join(__dirname,'../content/ko-only.json'),'utf8')));
const root=path.resolve(__dirname,'..'),prefixes=['en/','ja/','zh-cn/'];
const urls=[...fs.readFileSync(path.join(root,'sitemap.xml'),'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>m[1]);
let anchors=0,scripts=0;
for(const url of urls){
 const route=new URL(url).pathname.slice(1),prefix=prefixes.find(p=>route.startsWith(p))||'',base=route.slice(prefix.length);
 const html=fs.readFileSync(path.join(root,route+'index.html'),'utf8');
 if(base){
  const services=html.match(/<nav class="jp-global-services"[^>]*>([\s\S]*?)<\/nav>/);
  assert.ok(services,url+' missing cross-service navigation');
  for(const section of ['live','now','run-eat','local-food','season','onsen','move'])assert.ok(services[1].includes('/'+prefix+section+'/'),url+' unreachable service '+section);
 }
 const langs=[...html.matchAll(/<link\b[^>]*hreflang="([^"]+)"/g)].map(m=>m[1]);
 assert.deepEqual(new Set(langs),new Set((paused||koOnly.has(url))?['ko','x-default']:['ko','en','ja','zh-CN','x-default']),url+' must expose reciprocal language metadata');
 let body=html;
 const languageNav=/<nav\b(?=[^>]*(?:class="(?:jp-lang|langs)"|aria-label="Language[^\"]*"|id="jp-language-route-switch"))[^>]*>[\s\S]*?<\/nav>/g;
 if(base)assert.equal((body.match(languageNav)||[]).length,0,url+' internal language picker');
 else {assert.equal((body.match(languageNav)||[]).length,1,url+' homepage language picker');body=body.replace(languageNav,'');}
 if(prefix)for(const m of body.matchAll(/<a\b[^>]*href="([^"]+)"/g)){
  const u=new URL(m[1].replaceAll('&amp;','&'),url);
  if(u.origin!=='https://japulse.com'||!u.pathname.endsWith('/'))continue;
  anchors++;assert.ok(u.pathname.startsWith('/'+prefix),url+' escapes language: '+u.href);
 }
 for(const m of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)){
  if(/src=|application\/ld\+json/.test(m[1])||!m[2].trim())continue;
  new vm.Script(m[2],{filename:route+'index.html'});scripts++;
 }
}
const homeIds=[];
for(const p of ['',...prefixes]){
 const html=fs.readFileSync(path.join(root,p+'index.html'),'utf8');
 homeIds.push(html.match(/data-video-id="([^"]+)"/)[1]);
 const intro=html.match(/<section class="jp-intro">([\s\S]*?)<\/section>/)[1];
 const featured=html.match(/<section class="jp-section" id="featured">([\s\S]*?)<\/section>/)[1];
 assert.ok(intro.includes('/'+p+'move/narita-shinjuku/')||(paused&&!p&&intro.includes('/guides/parents-narita-shinjuku-cost/')),p+' homepage airport guide'); // review mode: Korean home links the cost guide
 assert.ok(intro.includes('/'+p+'onsen/hakone/'),p+' homepage onsen guide');
 assert.ok(!intro.includes('data-jp-home-live'),p+' camera must follow travel guides');
 assert.ok(featured.includes('data-play-on-demand'),p+' camera should start on request');
 const menu=html.match(/<nav class="jp-menu"[^>]*>([\s\S]*?)<\/nav>/)[1];
 for(const section of ['live','now','run-eat','local-food','season','onsen','move'])assert.ok(menu.includes('/'+p+section+'/'),p+' missing menu '+section);
}
assert.equal(new Set(homeIds).size,1,'All homepages must start with the same camera');
console.log(`PASS locale navigation: ${urls.length} pages; ${anchors} localized anchors; ${scripts} inline scripts; homepage-only language pickers and camera/menu parity.`);
