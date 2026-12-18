import {createCalendarStore} from './service-calendar.mjs';
import {createCalendarHttp} from './calendar-http.mjs';
import {createEnquiryStore} from './enquiry-store.mjs';
import {createEnquiryHttp} from './enquiry-http.mjs';
import {createEnquiryWorkspace} from './enquiry-workspace.mjs';
import {createCommandCentreWorkspace} from './command-centre-workspace.mjs';
import {createOperationsWorkspace} from './operations-workspace.mjs';
import {createOperationsHttp} from './operations-http.mjs';
import {createOperationsStore} from './operations-store.mjs';
import {createMembershipHttp} from './membership-http.mjs';
import {createMembershipStore} from './membership-store.mjs';
import {readFileSync} from 'node:fs';
import {createProgrammeWorkspace} from './programme-workspace.mjs';
import {createProgrammeStore} from './programme-store.mjs';
import {createProgrammeHttp} from './programme-http.mjs';
import {cookie,createAdminAuthHttp} from './admin-auth-http.mjs';
import {createLoginAttemptStore} from './login-attempt-store.mjs';
import {createSessionStore} from './session-store.mjs';
import {createLoginService,createCodeExchange,createIdVerifier} from './login-callback.mjs';
export function readAdminConfig(env,identity){
 const keys=['ADMIN_ORIGIN','OIDC_CLIENT_ID','OIDC_AUTHORISATION_ENDPOINT','OIDC_TOKEN_ENDPOINT'];
 if(!keys.some(k=>env[k]))return null;
 if(!identity||keys.some(k=>!env[k]))throw Error('Incomplete administrative configuration');
 const origin=env.ADMIN_ORIGIN;
 const parsed=new URL(origin);
 if(parsed.protocol!=='https:'||parsed.origin!==origin)throw Error('Exact HTTPS admin origin required');
 for(const k of keys.slice(2)){
 const url=new URL(env[k]);
 if(url.protocol!=='https:'||url.username||url.password||url.hash||url.search)throw Error('Invalid provider endpoint');
 }
 const method=env.OIDC_TOKEN_AUTH_METHOD||'none';
 if(!['none','client_secret_basic','client_secret_post'].includes(method)||(method==='none'&&env.OIDC_CLIENT_SECRET)||(method!=='none'&&!env.OIDC_CLIENT_SECRET))throw Error('Invalid identity client authentication configuration');
 return {...identity,origin,clientId:env.OIDC_CLIENT_ID,tokenAuthMethod:method,clientSecret:env.OIDC_CLIENT_SECRET,authorisationEndpoint:env.OIDC_AUTHORISATION_ENDPOINT,tokenEndpoint:env.OIDC_TOKEN_ENDPOINT,redirectUri:origin+'/auth/callback'};
}
export function createAdminRuntime(config,db,identities){
 if(!config)return undefined;
 if(!db||!identities)throw Error('Administrative runtime requires database');
 const sessions=createSessionStore(db);
 const attempts=createLoginAttemptStore(db);
 const login=createLoginService({config,attempts,identities,sessions,exchange:createCodeExchange(config),verifyId:createIdVerifier(config)});
 const auth=createAdminAuthHttp({login,sessions,origin:config.origin,authorisationEndpoint:config.authorisationEndpoint,workspace:true});
 const store=createProgrammeStore(db);
 const resolvePrincipal=async req=>{
 const id=await sessions.resolve(cookie(req,'__Host-gracehill_session'));
 if(!id)return null;
 const {rows}=await db.query("SELECT i.id, COALESCE(array_agg(r.role) FILTER (WHERE r.role IS NOT NULL), ARRAY[]::text[]) AS roles FROM gracehill.identities i LEFT JOIN gracehill.identity_roles r ON r.identity_id=i.id WHERE i.id=$1 AND i.enabled=true GROUP BY i.id",[id]);
 return rows.length===1?{subject:rows[0].id,roles:rows[0].roles}:null;
 };
 const enquiries=createEnquiryHttp({store:createEnquiryStore(db),origin:config.origin,resolvePrincipal});
 const enquiryWorkspace=createEnquiryWorkspace({resolvePrincipal});
 const operations=createOperationsHttp({store:createOperationsStore(db),origin:config.origin,resolvePrincipal});
 const membership=createMembershipHttp({store:createMembershipStore(db),origin:config.origin,resolvePrincipal});
 const calendar=createCalendarHttp({store:createCalendarStore(db),origin:config.origin,resolvePrincipal});
 const programmes=createProgrammeHttp({store,origin:config.origin,resolvePrincipal});
 const assets=Object.fromEntries(['js','css'].map(ext=>['/admin/programmes.'+ext,{type:ext==='js'?'text/javascript; charset=utf-8':'text/css; charset=utf-8',body:readFileSync(new URL('../../administration/programmes.'+ext,import.meta.url),'utf8')}]));
 const operationAssets=Object.fromEntries(['js','css'].map(ext=>['/admin/operations.'+ext,{type:ext==='js'?'text/javascript; charset=utf-8':'text/css; charset=utf-8',body:readFileSync(new URL('../../administration/operations.'+ext,import.meta.url),'utf8')}]));
 const operationWorkspace=createOperationsWorkspace({resolvePrincipal,assets:operationAssets});
 const workspace=createProgrammeWorkspace({store,resolvePrincipal,assets});
 const commandCentre=createCommandCentreWorkspace({resolvePrincipal});
 return async(req,res,url,send)=>{if(req.method==='GET'&&url.pathname==='/admin'){res.setHeader('Location','/admin/');send(303,{});return true;}return await commandCentre(req,res,url,send)||await auth(req,res,url,send)||await enquiryWorkspace(req,res,url,send)||await enquiries(req,res,url,send)||await operationWorkspace(req,res,url,send)||await workspace(req,res,url,send)||await calendar(req,res,url,send)||await programmes(req,res,url,send)||await membership(req,res,url,send)||await operations(req,res,url,send);};
}
