import {readFileSync} from 'node:fs';
import {can} from './access.mjs';
export function renderEnquiryWorkspace(manager){
 return '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Enquiry Inbox | Gracehill Assembly</title><link rel="stylesheet" href="/admin/enquiries.css"><link rel="icon" href="/admin/gracehill_logo.jpg"><script defer src="/admin/enquiries.js"></script></head><body><header><a class="workspace-brand" href="/admin/"><img src="/admin/gracehill_logo.jpg" alt="" width="44" height="44">Gracehill Assembly</a><form method="post" action="/auth/logout"><button>Sign out</button></form></header><main data-manager="'+manager+'"><section class="inbox-hero"><p>ADMINISTRATION / COMMUNICATIONS</p><h1>Enquiry inbox</h1><p>Manage assigned enquiries, record responses sent outside this system, and review the activity history. Authorised synthetic records only until production approval.</p></section><section class="inbox-list"><h2>Enquiries</h2><label>Filter status <select id="status-filter"><option value="">All statuses</option><option>new</option><option>assigned</option><option>in_progress</option><option>resolved</option></select></label><button id="reload" type="button">Refresh inbox</button><div id="queue"></div></section><section class="inbox-detail" id="detail"><h2>Select an enquiry</h2></section><p id="notice" role="status" aria-live="polite"></p></main></body></html>';
}
export function createEnquiryWorkspace({resolvePrincipal}){
 return async(req,res,url,send)=>{
  const path=url.pathname;if(!['/admin/enquiries','/admin/enquiries.js','/admin/enquiries.css'].includes(path))return false;
  if(req.method!=='GET'){res.setHeader('Allow','GET');send(405,{error:'method_not_allowed'});return true;}
  const p=await resolvePrincipal(req);if(!p){res.setHeader('Location','/admin/login');send(303,{});return true;}
  if(!can(p,'enquiry:read')){send(403,{error:'forbidden'});return true;}
  res.setHeader('Cache-Control','no-store');res.setHeader('Referrer-Policy',path==='/admin/enquiries'?'same-origin':'no-referrer');res.setHeader('X-Frame-Options','DENY');
  res.setHeader('Content-Security-Policy',"default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; connect-src 'self'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'");
  if(path==='/admin/enquiries'){res.setHeader('Content-Type','text/html; charset=utf-8');res.end(renderEnquiryWorkspace(can(p,'enquiry:assign')));}
  else{const ext=path.endsWith('.js')?'js':'css';res.setHeader('Content-Type',ext==='js'?'text/javascript; charset=utf-8':'text/css; charset=utf-8');res.end(readFileSync(new URL('../../administration/enquiries.'+ext,import.meta.url)));}
  return true;
 };
}
