import test from 'node:test';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {createServer} from 'node:http';
import {createContactEnquiry} from '../../apps/api/src/contact-enquiry.mjs';
test('contact delivery rejects invalid requests and acknowledges accepted enquiries',async t=>{
 const sent=[];
 const handler=createContactEnquiry({key:'fixture',from:'sender@example.com',admin:'admin@example.com'},{fetcher:async(url,opts)=>{sent.push(JSON.parse(opts.body));return {ok:true}}});
 const server=createServer(async(req,res)=>{await handler(req,res,'/public/enquiries',(status,data)=>{res.statusCode=status;res.setHeader('Content-Type','application/json');res.end(JSON.stringify(data));})});
 server.listen(0,'127.0.0.1');await once(server,'listening');t.after(()=>new Promise(r=>server.close(r)));
 const base='http://127.0.0.1:'+server.address().port;
 const data={name:'Synthetic visitor',email:'visitor@example.com',message:'Fixture enquiry',consent:true};
 const post=(body,origin='https://ebbykay.github.io')=>fetch(base,{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify(body)});
 assert.equal((await post(data,'https://example.com')).status,403);
 assert.equal((await post({...data,consent:false})).status,400);
 const accepted=await post(data);assert.equal(accepted.status,202);
 assert.equal((await accepted.json()).receiptAccepted,true);
 assert.equal(sent.length,2);assert.deepEqual(sent[0].to,['admin@example.com']);assert.equal(sent[0].reply_to,data.email);
 assert.deepEqual(sent[1].to,[data.email]);assert.doesNotMatch(sent[1].text,/Fixture enquiry/);
 assert.equal((await post(data)).status,429);
});

test('persisted enquiry remains accepted when mail provider fails',async t=>{
 const saved=[];
 const handler=createContactEnquiry({key:'fixture',from:'sender@example.com',admin:'admin@example.com'},{store:{receive:async d=>{saved.push(d);return {id:d.reference}}},fetcher:async()=>{throw Error('provider unavailable')}});
 const server=createServer(async(req,res)=>{res.setHeader('X-Request-Id','a0000000-0000-4000-8000-000000000001');await handler(req,res,'/public/enquiries',(status,data)=>{res.statusCode=status;res.setHeader('Content-Type','application/json');res.end(JSON.stringify(data));})});
 server.listen(0,'127.0.0.1');await once(server,'listening');t.after(()=>new Promise(r=>server.close(r)));
 const response=await fetch('http://127.0.0.1:'+server.address().port,{method:'POST',headers:{Origin:'https://ebbykay.github.io','Content-Type':'application/json'},body:JSON.stringify({name:'Fixture',email:'visitor@example.com',message:'Synthetic enquiry',consent:true})});
 assert.equal(response.status,202);const result=await response.json();assert.equal(result.stored,true);assert.equal(result.notificationAccepted,false);assert.equal(result.reference,saved[0].reference);
});
