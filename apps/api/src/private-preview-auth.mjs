import {randomBytes,scrypt,timingSafeEqual} from 'node:crypto';
import {promisify} from 'node:util';
import {createSessionSecret,digest} from './session-security.mjs';
import {cookie} from './admin-auth-http.mjs';
import {serveLeadersLogin} from './leaders-login.mjs';
import {createCommandCentreWorkspace} from './command-centre-workspace.mjs';
const derive=promisify(scrypt),name='__Host-gracehill_preview',origin='https://gracehill-api-staging.onrender.com';
export async function createPrivatePreviewAuth(password,{now=Date.now}={}){
 if(!password)return null;
 if(typeof password!=='string'||password.length<20||Buffer.byteLength(password)>256)throw Error('Preview access requires a strong password of at least 20 characters');
 const salt=randomBytes(32),expected=await derive(password,salt,64);const sessions=new Map();let attempts=0,windowStart=now();
 const principal={subject:'private-preview-reviewer',roles:['preview_reviewer']};
 const resolvePrincipal=async req=>{const token=cookie(req,name);if(!token)return null;const expires=sessions.get(digest(token));return expires&&expires>now()?principal:null;};
 const workspace=createCommandCentreWorkspace({resolvePrincipal});
 return async(req,res,url,send)=>{
  const path=url.pathname;
  if(serveLeadersLogin(req,res,path,'preview-password'))return true;
  if(await workspace(req,res,url,send))return true;
  if(path!=='/auth/preview-login'&&path!=='/auth/logout')return false;
  res.setHeader('Referrer-Policy','no-referrer');res.setHeader('X-Frame-Options','DENY');
  res.setHeader('Content-Security-Policy',"default-src 'none'; frame-ancestors 'none'");
  if(req.method!=='POST'){res.setHeader('Allow','POST');send(405,{error:'method_not_allowed'});return true;}
  if(req.headers.origin!==origin){send(403,{error:'origin_rejected'});return true;}
  if(path==='/auth/logout'){
    const token=cookie(req,name);if(token)sessions.delete(digest(token));
    res.setHeader('Set-Cookie',name+'=; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=0');
    res.setHeader('Location','/admin/login');send(303,{});return true;
  }
  if(now()-windowStart>=60000){windowStart=now();attempts=0;}
  if(++attempts>8){res.setHeader('Retry-After','60');send(429,{error:'rate_limited'});return true;}
  if(req.headers['content-type']?.split(';')[0].trim()!=='application/x-www-form-urlencoded'){send(415,{error:'invalid_content_type'});return true;}
  let size=0;const chunks=[];for await(const chunk of req){size+=chunk.length;if(size>2048){send(413,{error:'body_too_large'});return true;}chunks.push(chunk);}
  const fields=new URLSearchParams(Buffer.concat(chunks).toString('utf8')),candidate=fields.get('password')||'';
  if(fields.getAll('password').length!==1||Buffer.byteLength(candidate)>256){send(401,{error:'authentication_failed'});return true;}
  const actual=await derive(candidate,salt,64);
  if(!timingSafeEqual(actual,expected)){send(401,{error:'authentication_failed'});return true;}
  for(const [key,expiry] of sessions)if(expiry<=now())sessions.delete(key);
  const previous=cookie(req,name);if(previous)sessions.delete(digest(previous));
  if(sessions.size>=100){send(503,{error:'session_capacity'});return true;}
  const {token,hash}=createSessionSecret();sessions.set(hash,now()+900000);
  res.setHeader('Set-Cookie',name+'='+token+'; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=900');
  res.setHeader('Location','/admin/');send(303,{});return true;
 };
}
