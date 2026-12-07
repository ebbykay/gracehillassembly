import test from 'node:test';
import assert from 'node:assert/strict';
import {readHostedAdminSettings,verifyHostedAdminDatabase} from '../../apps/api/src/hosted-admin-config.mjs';
const env={GRACEHILL_ADMIN_MODE:'authenticated-staging',ADMIN_ORIGIN:'https://gracehill-api-staging.onrender.com',ADMIN_DATABASE_URL:'postgresql://restricted:fixture@db.example.test/gracehill',OIDC_ISSUER:'https://id.example.test',OIDC_AUDIENCE:'fixture',OIDC_JWKS_URL:'https://id.example.test/keys',OIDC_CLIENT_ID:'fixture',OIDC_AUTHORISATION_ENDPOINT:'https://id.example.test/auth',OIDC_TOKEN_ENDPOINT:'https://id.example.test/token'};
test('hosted admin requires explicit complete configuration and verified TLS',()=>{
 assert.equal(readHostedAdminSettings({}),null);
 assert.throws(()=>readHostedAdminSettings({ADMIN_DATABASE_URL:env.ADMIN_DATABASE_URL}));
 assert.throws(()=>readHostedAdminSettings({...env,OIDC_CLIENT_ID:''}));
 assert.throws(()=>readHostedAdminSettings({...env,ADMIN_ORIGIN:'https://other.example'}));
 assert.throws(()=>readHostedAdminSettings({...env,ADMIN_DATABASE_URL:env.ADMIN_DATABASE_URL+'?sslmode=disable'}));
 assert.equal(readHostedAdminSettings(env).ssl.rejectUnauthorized,true);
});
test('database preflight fails closed on elevated role, missing migration and unapproved identity',async()=>{
 const db=(answers)=>({query:async()=>({rows:[answers.shift()]})});
 await assert.rejects(()=>verifyHostedAdminDatabase(db([{runtime:true,elevated:true}]),env.OIDC_ISSUER));
 await assert.rejects(()=>verifyHostedAdminDatabase(db([{runtime:true,elevated:false},{complete:false}]),env.OIDC_ISSUER));
 await assert.rejects(()=>verifyHostedAdminDatabase(db([{runtime:true,elevated:false},{complete:true},{approved:false}]),env.OIDC_ISSUER));
 await verifyHostedAdminDatabase(db([{runtime:true,elevated:false},{complete:true},{approved:true}]),env.OIDC_ISSUER);
});
