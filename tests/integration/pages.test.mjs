import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
const pages=['index','about','ministries','events','media','contact'];
test('public artifact contains only approved root entries',()=>{
 assert.deepEqual(fs.readdirSync('dist').sort(),[...pages.map(x=>x+'.html'),'.nojekyll','css','js','data','gracehill-logo.png'].sort());
});
test('public navigation and shared resources resolve',()=>{
 for(const p of pages){
 const html=fs.readFileSync('dist/'+p+'.html','utf8');
 for(const match of html.matchAll(/(?:href|src)=["']([^"']+)["']/g)){
 const ref=match[1];
 if(/^(?:css\/|js\/|[a-z]+\.html$)/.test(ref)) assert.ok(fs.existsSync(path.join('dist',ref)),p+': '+ref);
 }
 assert.doesNotMatch(html,/href=["'][^"']*admin\.html/i);
 }
});
test('logo is not empty',()=>assert.ok(fs.statSync('dist/gracehill-logo.png').size>0));

test('shared layout renders exactly once and marks current page',()=>{
 for(const name of pages){
 const html=fs.readFileSync('dist/'+name+'.html','utf8');
 assert.equal([...html.matchAll(/<header\b/g)].length,1);
 assert.equal([...html.matchAll(/<footer\b/g)].length,1);
 assert.match(html,new RegExp('href="'+name+'\\.html" class="active" aria-current="page"'));
 assert.doesNotMatch(html,/<!-- SITE_(HEADER|FOOTER) -->/);
 }
});

test('programme data exposes published records only',()=>{const records=JSON.parse(fs.readFileSync('dist/data/programmes.json','utf8'));assert.ok(Array.isArray(records));for(const r of records){assert.equal(r.published,true);assert.deepEqual(Object.keys(r).sort(),['description','end','published','start','title']);}});

test('media data exports published allowlisted records',()=>{const records=JSON.parse(fs.readFileSync('dist/data/media-resources.json','utf8'));assert.ok(Array.isArray(records));for(const r of records){assert.equal(r.published,true);assert.deepEqual(Object.keys(r).sort(),['description','format','published','title','url']);}});

test('public artifact excludes administration code',()=>{assert.equal(fs.existsSync('dist/js/administration.js'),false);assert.equal(fs.existsSync('dist/css/administration.css'),false);});

test('approved schedules and ministry updates reach built pages',()=>{
 for(const page of ['index','events','contact'])assert.match(fs.readFileSync('dist/'+page+'.html','utf8'),/Every Sunday, 8:30 am – 11:00 am/);
 const ministries=fs.readFileSync('dist/ministries.html','utf8');
 assert.match(ministries,/<h3>Campus Ministries<\/h3>/);
 assert.doesNotMatch(ministries,/<h3>(Youth Ministry|Senior Saints|Men's Ministry|Women's Ministry)<\/h3>/);
 assert.doesNotMatch(fs.readFileSync('dist/index.html','utf8'),/Youth Explosion|Mid-Week Prayer/);
});
test('last Friday recurrence handles rollover, leap year, cancellation and reschedule',async()=>{
 const {createRequire}=await import('node:module');
 const {nextAllNight}=createRequire(import.meta.url)('../../packages/shared/js/recurring-services.js');
 const date=(now,overrides)=>nextAllNight(new Date(now),overrides).toISOString().slice(0,10);
 assert.equal(date('2026-12-06T12:00:00Z'),'2026-12-25');
 assert.equal(date('2026-12-25T23:59:00Z'),'2026-12-25');
 assert.equal(date('2026-12-26T04:00:00Z'),'2027-01-29');
 assert.equal(date('2026-12-26T03:59:00Z'),'2026-12-25');
 assert.equal(date('2028-02-01T00:00:00Z'),'2028-02-25');
 assert.equal(date('2026-12-06T00:00:00Z',{'2026-12':null}),'2027-01-29');
 assert.equal(date('2026-12-06T00:00:00Z',{'2026-12':'2026-12-18'}),'2026-12-18');
});

test('confirmed evening schedules and founding date are rendered',()=>{
 for(const page of ['index','events']){const html=fs.readFileSync('dist/'+page+'.html','utf8');assert.match(html,/Last Friday of every month, 9:00 pm/);assert.match(html,/Wednesday, 9:00 pm \(online\)/);assert.match(html,/Sunday after service \(in person\)/);}
 assert.match(fs.readFileSync('dist/about.html','utf8'),/founded on 1 January 2022/);
});
