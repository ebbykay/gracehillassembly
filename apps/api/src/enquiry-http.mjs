import {can} from './access.mjs';
const uuid=v=>typeof v==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
export function createEnquiryHttp({store,origin,resolvePrincipal}){
 return async(req,res,url,send)=>{
  const m=/^\/api\/admin\/enquiries(?:\/([^/]+)\/(history|change))?$/.exec(url.pathname);
  const officerPath=url.pathname==='/api/admin/enquiry-officers';
  if(!m&&!officerPath)return false;
  const principal=await resolvePrincipal(req);
  if(!principal){send(401,{error:'unauthenticated'});return true;}
  if(!can(principal,'enquiry:read')){send(403,{error:'forbidden'});return true;}
  const manager=can(principal,'enquiry:assign'),actor=principal.subject;
  const id=m?.[1],operation=m?.[2],method=operation==='change'?'POST':'GET';
  if(req.method!==method){res.setHeader('Allow',method);send(405,{error:'method_not_allowed'});return true;}
  if(id&&!uuid(id)){send(400,{error:'invalid_reference'});return true;}
  if(officerPath){if(!manager){send(403,{error:'forbidden'});return true;}send(200,{records:await store.officers()});return true;}
  if(method==='GET'){send(200,{records:id?await store.history(id,actor,manager):await store.list(actor,manager)});return true;}
  if(req.headers.origin!==origin){send(403,{error:'origin_rejected'});return true;}
  if(req.headers['content-type']?.split(';')[0].trim()!=='application/json'){send(415,{error:'invalid_content_type'});return true;}
  const chunks=[];let bytes=0;for await(const chunk of req){bytes+=chunk.length;if(bytes>16384){send(413,{error:'body_too_large'});return true;}chunks.push(chunk);}
  let d;try{d=JSON.parse(Buffer.concat(chunks));}catch{send(400,{error:'invalid_body'});return true;}
  if(!d||!Number.isSafeInteger(d.revision)||d.revision<1||d.revision>=2147483647||!['assigned','response_recorded','resolved','reopened'].includes(d.action)){send(400,{error:'invalid_change'});return true;}
  if(['assigned','reopened'].includes(d.action)&&!manager){send(403,{error:'forbidden'});return true;}
  if(d.action==='assigned'&&!uuid(d.officer)||d.action==='response_recorded'&&(!['email','phone','in_person'].includes(d.channel)||typeof d.response!=='string'||!d.response.trim()||d.response.trim().length>3000)){send(400,{error:'invalid_fields'});return true;}
  const row=await store.change(id,d,actor,manager,res.getHeader('X-Request-Id'));send(row?200:409,row?{record:row}:{error:'revision_or_policy_conflict'});return true;
 };
}
