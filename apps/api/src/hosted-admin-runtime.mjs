import {createPublicContent,createPublicContentStore} from './public-content.mjs';
import {createEnquiryStore} from './enquiry-store.mjs';
import {Pool} from 'pg';
import {readIdentityConfig,createTokenVerifier} from './token-verifier.mjs';
import {createIdentityStore} from './identity-store.mjs';
import {mappedVerifier} from './identity-runtime.mjs';
import {readAdminConfig,createAdminRuntime} from './admin-runtime.mjs';
import {createApp} from './app.mjs';
import {databaseAvailable} from './database.mjs';
import {createContactEnquiry,contactConfig} from './contact-enquiry.mjs';
import {verifyHostedAdminDatabase} from './hosted-admin-config.mjs';
export async function startHostedAdmin(settings,port,env=process.env){
 const identity=readIdentityConfig(env),config=readAdminConfig(env,identity);
 if(!config)throw Error('Administrative identity configuration required');
 const db=new Pool(settings);
 db.on('error',()=>console.error('Administrative database idle connection error'));
 try{
  await verifyHostedAdminDatabase(db,identity.issuer);
  const identities=createIdentityStore(db),admin=createAdminRuntime(config,db,identities),enquiry=createContactEnquiry(env.CONTACT_INBOX_ENABLED==='true'?contactConfig(env):null,{store:createEnquiryStore(db)});
  const publication=createPublicContent({store:env.PUBLIC_CONTENT_ENABLED==='true'?createPublicContentStore(db):null});
  const server=createApp({adminAuth:async(req,res,url,send)=>{res.setHeader('Strict-Transport-Security','max-age=31536000');return await publication(req,res,url.pathname,send)||await enquiry(req,res,url.pathname,send)||await admin(req,res,url,send);},verifyToken:mappedVerifier(createTokenVerifier(identity),identities),dbHealth:()=>databaseAvailable(db),audit:identities.recordAudit,logger:entry=>console.log(JSON.stringify(entry))});
  server.listen(port,'0.0.0.0',()=>console.log('Authenticated staging listening; synthetic records only'));
  for(const signal of ['SIGINT','SIGTERM'])process.once(signal,()=>server.close(async()=>{await db.end();process.exit(0)}));
 }catch(error){await db.end();throw error;}
}
