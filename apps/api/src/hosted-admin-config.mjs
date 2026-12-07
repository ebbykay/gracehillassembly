// Explicit, fail-closed hosted authentication activation. No credentials in source.
export function readHostedAdminSettings(env=process.env){
 const mode=env.GRACEHILL_ADMIN_MODE||'preview';
 if(mode==='preview'){
  if(env.ADMIN_DATABASE_URL||env.ADMIN_ORIGIN||Object.keys(env).some(k=>k.startsWith('OIDC_')&&env[k]))throw Error('Authentication settings require explicit authenticated-staging mode');
  return null;
 }
 if(mode!=='authenticated-staging')throw Error('Unsupported admin mode');
 const required=['ADMIN_DATABASE_URL','ADMIN_ORIGIN','OIDC_ISSUER','OIDC_AUDIENCE','OIDC_JWKS_URL','OIDC_CLIENT_ID','OIDC_AUTHORISATION_ENDPOINT','OIDC_TOKEN_ENDPOINT'];
 if(required.some(k=>!env[k]))throw Error('Incomplete hosted administrative configuration');
 if(env.ADMIN_ORIGIN!=='https://gracehill-api-staging.onrender.com')throw Error('Unexpected hosted admin origin');
 const u=new URL(env.ADMIN_DATABASE_URL);
 if(!['postgres:','postgresql:'].includes(u.protocol)||!u.hostname.includes('.')||!u.username||!u.password||!u.pathname.slice(1)||u.search||u.hash)throw Error('Use a dedicated TLS database URL without connection options');
 return {connectionString:env.ADMIN_DATABASE_URL,ssl:{rejectUnauthorized:true,...(env.ADMIN_DATABASE_CA?{ca:env.ADMIN_DATABASE_CA}:{})},max:5,connectionTimeoutMillis:5000,idleTimeoutMillis:10000,statement_timeout:5000,query_timeout:6000,application_name:'gracehill-authenticated-staging'};
}
export async function verifyHostedAdminDatabase(db,issuer){
 const {rows:[role]}=await db.query("SELECT pg_has_role(current_user,'gracehill_runtime','member') AS runtime, rolsuper OR rolcreaterole OR rolcreatedb OR rolbypassrls AS elevated FROM pg_roles WHERE rolname=current_user");
 if(!role?.runtime||role.elevated)throw Error('Restricted database role required');
 const tables=['identities','identity_roles','admin_sessions','login_attempts','audit_events','programmes','members','households','attendance_services','attendance_entries','ministries','ministry_assignments','finance_entries','finance_budgets','media_resources','care_followups','announcements','enquiries','enquiry_history','all_night_overrides'];
 const {rows:[check]}=await db.query("SELECT bool_and(to_regclass('gracehill.'||name) IS NOT NULL) AS complete FROM unnest($1::text[]) AS t(name)",[tables]);
 if(!check?.complete)throw Error('Administrative database migrations incomplete');
 const {rows:[approved]}=await db.query("SELECT EXISTS(SELECT 1 FROM gracehill.identities i JOIN gracehill.identity_roles r ON r.identity_id=i.id WHERE i.issuer=$1 AND i.enabled=true) AS approved",[issuer]);
 if(!approved?.approved)throw Error('No approved administrator identities');
}
