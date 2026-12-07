import test from 'node:test';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {createHostedPreview} from '../../apps/api/src/hosted-preview.mjs';
test('hosted preview exposes only health information',async t=>{
 const server=createHostedPreview();server.listen(0,'127.0.0.1');await once(server,'listening');t.after(()=>new Promise(r=>server.close(r)));
 const base='http://127.0.0.1:'+server.address().port;
 assert.equal((await fetch(base+'/health/live')).status,200);
 assert.equal((await fetch(base+'/health/ready')).status,503);
 for(const path of ['/admin/','/auth/login','/api/admin/programmes','/internal/access/programme-publish'])assert.equal((await fetch(base+path)).status,404);
 const portal=await fetch(base+'/admin/login');assert.equal(portal.status,200);const html=await portal.text();assert.match(html,/Admin Portal/);assert.match(html,/not activated yet/);assert.doesNotMatch(html,/action="\/auth\/login"/);assert.equal((await fetch(base+'/admin/login.css')).status,200);assert.match(html,/src="\/admin\/gracehill_logo.jpg"/);const logo=await fetch(base+'/admin/gracehill_logo.jpg');assert.equal(logo.status,200);assert.equal(logo.headers.get('content-type'),'image/jpeg');assert.equal(new Uint8Array(await logo.arrayBuffer())[0],255);
 assert.equal((await fetch(base+'/health/live',{method:'POST'})).status,405);
});
