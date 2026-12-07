import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {createRequire} from 'node:module';
import {createEnquiryStore} from '../../apps/api/src/enquiry-store.mjs';
const require=createRequire(new URL('../../apps/api/package.json',import.meta.url));
test('persistent queue and atomic history enforce assignment scope and revision',{skip:!process.env.DATABASE_URL},async t=>{
 const {Pool}=require('pg'),pool=new Pool({connectionString:process.env.DATABASE_URL});t.after(()=>pool.end());
 const manager=randomUUID(),officer=randomUUID(),other=randomUUID(),ref=randomUUID(),rid=randomUUID();
 for(const [id,role] of [[manager,'enquiry_manager'],[officer,'enquiry_officer'],[other,'enquiry_officer']]){
 await pool.query('INSERT INTO gracehill.identities(id,issuer,subject,enabled) VALUES ($1,$2,$3,true)',[id,'https://fixture.example',id]);
 await pool.query('INSERT INTO gracehill.identity_roles(identity_id,role) VALUES ($1,$2)',[id,role]);}
 const store=createEnquiryStore(pool);
 await store.receive({reference:ref,name:'Fixture',email:'visitor@example.com',message:'Synthetic enquiry'},rid);
 assert.ok((await store.list(manager,true)).some(r=>r.id===ref));
 assert.ok(!(await store.list(officer,false)).some(r=>r.id===ref));
 assert.equal((await store.change(ref,{action:'assigned',revision:1,officer},manager,true,rid)).status,'assigned');
 assert.ok((await store.list(officer,false)).some(r=>r.id===ref));
 assert.equal(await store.change(ref,{action:'response_recorded',revision:2,channel:'email',response:'Fixture'},other,false,rid),null);
 assert.equal((await store.change(ref,{action:'response_recorded',revision:2,channel:'email',response:'Fixture'},officer,false,rid)).status,'in_progress');
 assert.equal(await store.change(ref,{action:'resolved',revision:2},officer,false,rid),null);
 assert.equal((await store.change(ref,{action:'resolved',revision:3},officer,false,rid)).status,'resolved');
 assert.deepEqual((await store.history(ref,officer,false)).map(r=>r.action),['received','assigned','response_recorded','resolved']);
 assert.deepEqual(await store.history(ref,other,false),[]);
});
