// Optional public enquiry delivery. No private records are written to GitHub.
import {randomUUID} from 'node:crypto';
const origin='https://ebbykay.github.io';
const emailPattern=/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/;
export function contactConfig(env=process.env){
 const keys=['CONTACT_MAIL_KEY','CONTACT_FROM','CONTACT_ADMIN_EMAIL'];
 if(!keys.every(k=>env[k]))return null;
 if(!emailPattern.test(env.CONTACT_FROM)||!emailPattern.test(env.CONTACT_ADMIN_EMAIL))throw Error('Invalid contact email configuration');
 return {key:env.CONTACT_MAIL_KEY,from:env.CONTACT_FROM,admin:env.CONTACT_ADMIN_EMAIL};
}
export function createContactEnquiry(config,{fetcher=fetch,now=Date.now,store=null}={}){
 let started=now(),count=0;const recipients=new Set();
 async function mail(to,subject,text,replyTo){
  const response=await fetcher('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+config.key,'Content-Type':'application/json'},body:JSON.stringify({from:config.from,to:[to],subject,text,...(replyTo?{reply_to:replyTo}:{})}),signal:AbortSignal.timeout(10000)});
  return response.ok;
 }
 return async(req,res,path,send)=>{
  if(path!=='/public/enquiries')return false;
  const trusted=req.headers.origin===origin;
  if(trusted){res.setHeader('Access-Control-Allow-Origin',origin);res.setHeader('Vary','Origin');}
  if(req.method==='OPTIONS'&&trusted){res.setHeader('Access-Control-Allow-Methods','GET, POST, OPTIONS');res.setHeader('Access-Control-Allow-Headers','Content-Type');res.statusCode=204;res.end();return true;}
  if(req.method==='GET'){send(200,{available:!!config});return true;}
  if(req.method!=='POST'){send(405,{error:'method_not_allowed'});return true;}
  if(!trusted){send(403,{error:'origin_rejected'});return true;}
  if(!config){send(503,{error:'not_available'});return true;}
  if(!/^application\/json(?:;|$)/i.test(req.headers['content-type']||'')){send(415,{error:'invalid_content_type'});return true;}
  if(now()-started>=3600000){started=now();count=0;recipients.clear();}
  if(count>=30){send(429,{error:'try_later'});return true;}
  count++;
  let body='';try{for await(const chunk of req){body+=chunk.toString();if(Buffer.byteLength(body)>8192){send(413,{error:'too_large'});return true;}}}catch{send(400,{error:'invalid_request'});return true;}
  let data;try{data=JSON.parse(body);}catch{send(400,{error:'invalid_request'});return true;}
  const {name,email,message,website,consent}=data||{};
  if(website||consent!==true||typeof name!=='string'||!name.trim()||name.length>100||typeof email!=='string'||email.length>254||!emailPattern.test(email)||typeof message!=='string'||!message.trim()||message.length>1500){send(400,{error:'invalid_fields'});return true;}
  const recipient=email.toLowerCase();if(recipients.has(recipient)){send(429,{error:'try_later'});return true;}recipients.add(recipient);
  const reference=randomUUID();
  let stored=false;
  try{
   if(store){await store.receive({reference,name:name.trim(),email,message:message.trim()},res.getHeader('X-Request-Id'));stored=true;}
   const accepted=await mail(config.admin,'Gracehill website enquiry '+reference,'Reference: '+reference+'\nName: '+name.trim()+'\nEmail: '+email+'\n\n'+message.trim(),email);
   if(!accepted){if(store){send(202,{reference,receiptAccepted:false,notificationAccepted:false,stored:true});return true;}recipients.delete(recipient);send(502,{error:'delivery_failed'});return true;}
   let receipt=false;try{receipt=await mail(email,'Gracehill enquiry acknowledgement','Your enquiry was accepted for delivery to Gracehill Assembly. Reference: '+reference+'. The church can reply to your email directly. If you did not submit this enquiry, ignore this message.');}catch{}
   send(202,{reference,receiptAccepted:receipt,notificationAccepted:true,stored});return true;
  }catch{if(stored){send(202,{reference,receiptAccepted:false,notificationAccepted:false,stored:true});return true;}recipients.delete(recipient);send(502,{error:'delivery_failed'});return true;}
 };
}
