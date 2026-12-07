import test from 'node:test';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {createApp} from '../../apps/api/src/app.mjs';
import {createPublicContent,createPublicContentStore} from '../../apps/api/src/public-content.mjs';
test('public read model queries only published data and allowlists output',async()=>{
 const queries=[];const store=createPublicContentStore({query:async sql=>{queries.push(sql);if(sql.includes('programmes'))return {rows:[{title:'Public fixture',description:'Text',start:'2026-12-07',end:'2026-12-08',id:'private',actor_id:'private'}]};if(sql.includes('media_resources'))return {rows:[{title:'Public media',description:'',format:'video',url:'https://example.test/watch',id:'private'},{url:'javascript:alert(1)'},{url:'https://user:secret@example.test'}]};return {rows:[{month:'2026-12',date:'2026-12-18',cancelled:false},{month:'2027-01',date:null,cancelled:true},{month:'2027-02',date:null,cancelled:false}]};}});
 assert.deepEqual(Object.keys((await store.programmes())[0]).sort(),['description','end','published','start','title']);assert.equal((await store.media()).length,1);assert.deepEqual(await store.schedule(),{'2026-12':'2026-12-18','2027-01':'cancelled'});assert.ok(queries.slice(0,2).every(q=>q.includes("status='published'")));assert.match(queries[2],/WHERE published=true/);
});
test('public endpoints are read-only, scoped and disabled by default',async t=>{
 const handler=createPublicContent({store:{programmes:async()=>[]}});const disabled=createPublicContent();
 const s=createApp({adminAuth:async(req,res,url,send)=>req.headers['x-fixture']==='enabled'?handler(req,res,url.pathname,send):disabled(req,res,url.pathname,send)});
 s.listen(0,'127.0.0.1');await once(s,'listening');t.after(()=>new Promise(r=>s.close(r)));const url='http://127.0.0.1:'+s.address().port+'/public/content/programmes';
 assert.equal((await fetch(url)).status,503);
 const ok=await fetch(url,{headers:{'x-fixture':'enabled',Origin:'https://ebbykay.github.io'}});assert.equal(ok.status,200);assert.equal(ok.headers.get('access-control-allow-origin'),'https://ebbykay.github.io');assert.deepEqual(await ok.json(),{version:1,data:[]});
 assert.equal((await fetch(url,{method:'POST',headers:{'x-fixture':'enabled'}})).status,405);
 assert.equal((await fetch(url.replace('programmes','enquiries'),{headers:{'x-fixture':'enabled'}})).status,404);
});
