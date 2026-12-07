import {can} from './access.mjs';
import {calendarMonth} from './service-calendar.mjs';
const month=v=>typeof v==='string'&&/^[2-9][0-9]{3}-(0[1-9]|1[0-2])$/.test(v);
const validDate=v=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v;
export function createCalendarHttp({store,origin,resolvePrincipal}){
 return async(req,res,url,send)=>{
  if(url.pathname!=='/api/admin/service-calendar')return false;
  const p=await resolvePrincipal(req);if(!p){send(401,{error:'unauthenticated'});return true;}
  const editor=can(p,'programme:draft'),publisher=can(p,'programme:publish');
  if(!editor&&!publisher){send(403,{error:'forbidden'});return true;}
  if(req.method==='GET'){const m=url.searchParams.get('month');if(!month(m)){send(400,{error:'invalid_month'});return true;}const rows=await store.list();send(200,{entries:calendarMonth(m,rows),override:rows.find(r=>r.service_month===m+'-01')||null,editor,publisher});return true;}
  if(req.method!=='POST'){res.setHeader('Allow','GET, POST');send(405,{error:'method_not_allowed'});return true;}
  if(req.headers.origin!==origin){send(403,{error:'origin_rejected'});return true;}
  if(req.headers['content-type']?.split(';')[0].trim()!=='application/json'){send(415,{error:'invalid_content_type'});return true;}
  let size=0,chunks=[];for await(const chunk of req){size+=chunk.length;if(size>4096){send(413,{error:'body_too_large'});return true;}chunks.push(chunk);}
  let d;try{d=JSON.parse(Buffer.concat(chunks));}catch{send(400,{error:'invalid_body'});return true;}
  if(!d||!month(d.month)||!Number.isSafeInteger(d.revision)||d.revision<0||d.revision>=2147483647||!['draft','publish'].includes(d.action)){send(400,{error:'invalid_change'});return true;}
  if(d.action==='draft'&&!editor||d.action==='publish'&&!publisher){send(403,{error:'forbidden'});return true;}
  if(d.action==='draft'&&(typeof d.cancelled!=='boolean'||!(d.date===null||validDate(d.date))||d.cancelled&&d.date!==null)){send(400,{error:'invalid_override'});return true;}
  if(d.action==='draft'&&d.date!==null&&Math.abs(Date.parse(d.date)-Date.parse(d.month+'-01'))>62*86400000){send(400,{error:'date_outside_planning_window'});return true;}
  const row=d.action==='draft'?await store.draft(d.month+'-01',d,p.subject,res.getHeader('X-Request-Id')):await store.publish(d.month+'-01',d.revision,p.subject,res.getHeader('X-Request-Id'));
  send(row?200:409,row?{override:row}:{error:'revision_conflict'});return true;
 };
}
