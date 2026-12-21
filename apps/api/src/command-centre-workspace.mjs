import {can} from './access.mjs';
import {readFileSync} from 'node:fs';
const read=path=>readFileSync(new URL('../../../'+path,import.meta.url),'utf8');
export function commandCentreAssets(){
 const assets={};
 for(const name of ['style','refinement','administration'])assets['/admin/css/'+name+'.css']={type:'text/css; charset=utf-8',body:read('packages/ui/css/'+name+'.css')};
 for(const name of ['service-planning-demo','membership-demo','operations-demo','administration'])assets['/admin/js/'+name+'.js']={type:'text/javascript; charset=utf-8',body:read('packages/shared/js/'+name+'.js')};
 assets['/admin/']={type:'text/html; charset=utf-8',body:read('apps/administration/admin.html').replace('Demo workspace','Signed-in preview').replace('id="adminMenuToggle"','id="adminMenuToggle"').replace('</header>','<form method="post" action="/auth/logout"><button type="submit">Sign out</button></form></header>').replace('Demonstration only. All sample records are fictional. Changes reset on reload; no data is sent to a server. Do not enter real church information.','Authenticated design preview. All records on these pages are fictional; changes are temporary. Do not enter real church information.')};
 return assets;
}
export function operationalLinks(principal){
 const operations=['membership:read','attendance:read','ministry:read','finance:read','media:draft','media:publish','pastoral:read','communications:read'].some(p=>can(principal,p));
 const programmes=['programme:draft','programme:publish'].some(p=>can(principal,p));
 const links=[can(principal,'enquiry:read')?'<a class="admin-live-link" href="/admin/enquiries">Open enquiry inbox</a>':'',operations?'<a class="admin-live-link" href="/admin/operations">Open persistent operations</a>':'',programmes?'<a class="admin-live-link" href="/admin/programmes">Open programme management</a>':''].join('');
 return '<section class="admin-live-entry" aria-label="Protected operational workspaces"><h2>Operational workspaces</h2><p>These workspaces use the configured database. Use authorised synthetic records until production approval.</p>'+(links||'<p>No operational workspace permissions are assigned to this account.</p>')+'</section>';
}
export function createCommandCentreWorkspace({resolvePrincipal,assets=commandCentreAssets()}){
 return async(req,res,url,send)=>{
 const path=url.pathname;
 if(!Object.hasOwn(assets,path))return false;
 if(req.method!=='GET'){res.setHeader('Allow','GET');send(405,{error:'method_not_allowed'});return true;}
 const principal=await resolvePrincipal(req);
 if(!principal){res.setHeader('Location','/admin/login');send(303,{});return true;}
 if(!principal.roles?.length){send(403,{error:'forbidden'});return true;}
 res.setHeader('Cache-Control','no-store');res.setHeader('Referrer-Policy',path==='/admin/'?'same-origin':'no-referrer');res.setHeader('X-Frame-Options','DENY');
 res.setHeader('Content-Security-Policy',"default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; connect-src 'self'; img-src 'self' data:; form-action 'self'; frame-ancestors 'none'; base-uri 'none'");
 const asset=assets[path];res.setHeader('Content-Type',asset.type);res.end(path==='/admin/'?asset.body.replace('<p id="departmentEyebrow"',operationalLinks(principal)+'<p id="departmentEyebrow"'):asset.body);return true;
 };
}
