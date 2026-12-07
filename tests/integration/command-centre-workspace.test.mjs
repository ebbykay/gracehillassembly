import test from 'node:test';import assert from 'node:assert/strict';import {once} from 'node:events';import {createApp} from '../../apps/api/src/app.mjs';import {createCommandCentreWorkspace,operationalLinks} from '../../apps/api/src/command-centre-workspace.mjs';
test('existing command centre and assets are session protected',async t=>{const server=createApp({adminAuth:createCommandCentreWorkspace({resolvePrincipal:async req=>req.headers['x-fixture']==='allowed'?{roles:['membership']}:req.headers['x-fixture']==='empty'?{roles:[]}:null})});server.listen(0,'127.0.0.1');await once(server,'listening');t.after(()=>new Promise(r=>server.close(r)));const base='http://127.0.0.1:'+server.address().port;
for(const path of ['/admin/','/admin/js/administration.js','/admin/css/administration.css']){assert.equal((await fetch(base+path,{redirect:'manual'})).status,303);assert.equal((await fetch(base+path,{headers:{'x-fixture':'empty'}})).status,403);}
const page=await fetch(base+'/admin/',{headers:{'x-fixture':'allowed'}});assert.equal(page.status,200);const html=await page.text();assert.equal([...html.matchAll(/data-department=/g)].length,11);assert.match(html,/Authenticated design preview/);assert.match(html,/action="\/auth\/logout"/);assert.equal((await fetch(base+'/admin/js/administration.js',{headers:{'x-fixture':'allowed'}})).status,200);});

test('operational navigation is filtered by actual permissions',()=>{
 const member=operationalLinks({subject:'fixture',roles:['membership']});assert.match(member,/href="\/admin\/operations"/);assert.doesNotMatch(member,/href="\/admin\/programmes"/);
 const editor=operationalLinks({subject:'fixture',roles:['editor']});assert.match(editor,/href="\/admin\/programmes"/);assert.match(editor,/href="\/admin\/operations"/);
 const admin=operationalLinks({subject:'fixture',roles:['administrator']});assert.doesNotMatch(admin,/href="\/admin\/(operations|programmes)"/);assert.match(admin,/No operational workspace permissions/);
});
