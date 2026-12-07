import {createPrivatePreviewAuth} from './private-preview-auth.mjs';
import {readHostedAdminSettings} from './hosted-admin-config.mjs';
import {readHostedDatabaseConfig,openHostedHealthPool,checkHostedDatabase} from './hosted-db-health.mjs';
import {createHostedPreview} from './hosted-preview.mjs';
const adminSettings=readHostedAdminSettings();
for(const name of Object.keys(process.env)){
 if((name==='DATABASE_URL'||(!adminSettings&&(name.startsWith('OIDC_')||name==='ADMIN_ORIGIN')))&&process.env[name])throw Error('Operational configuration prohibited in hosted preview');
}
const port=Number(process.env.PORT||10000);
if(!Number.isInteger(port)||port<1||port>65535)throw Error('Invalid port');
if(adminSettings&&process.env.PREVIEW_ACCESS_PASSWORD)throw Error('Remove preview access password before enabling operational authentication');
if(adminSettings){
 const {startHostedAdmin}=await import('./hosted-admin-runtime.mjs');
 await startHostedAdmin(adminSettings,port);
}else{
const pool=await openHostedHealthPool(readHostedDatabaseConfig());
const privateAuth=await createPrivatePreviewAuth(process.env.PREVIEW_ACCESS_PASSWORD);
delete process.env.PREVIEW_ACCESS_PASSWORD;
const server=createHostedPreview({privateAuth,contact:null,dbHealth:()=>checkHostedDatabase(pool)});
server.listen(port,'0.0.0.0',()=>console.log('Hosted preview listening'));
for(const signal of ['SIGINT','SIGTERM'])process.once(signal,()=>server.close(async()=>{if(pool)await pool.end();process.exit(0)}));

}
