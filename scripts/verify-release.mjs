import assert from 'node:assert/strict';
import {readFile,readdir} from 'node:fs/promises';
import {join} from 'node:path';
async function walk(dir){
 const entries=await readdir(dir,{withFileTypes:true});
 const result=[];
 for(const entry of entries){
 const path=join(dir,entry.name);
 if(entry.isSymbolicLink())throw Error('Unexpected symlink: '+path);
 if(entry.isDirectory())result.push(...await walk(path));else result.push(path);
 }
 return result;
}
const publicFiles=await walk('dist');
const adminFiles=await walk('dist-admin-preview');
for(const path of publicFiles){
 assert.doesNotMatch(path,/(?:^|\/)(?:admin(?:istration)?[^/]*|operations[^/]*|service-planning-demo[^/]*|membership-demo[^/]*|\.env[^/]*|node_modules|database|migrations)(?:\/|$)/i,'Private asset in public build: '+path);
 assert.doesNotMatch(path,/\.(?:sql|psd|zip|map)$/i);
}
for(const path of [...publicFiles,...adminFiles]){
 if(!/\.(?:html|js|css|json)$/i.test(path))continue;
 const text=await readFile(path,'utf8');
 assert.doesNotMatch(text,/-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/,'Private key marker in '+path);
 assert.doesNotMatch(text,/postgres(?:ql)?:\/\/[^\s"'<>]+:[^\s"'<>]+@/i,'Database credential URL in '+path);
}
const preview=await readFile('dist-admin-preview/index.html','utf8');
assert.match(preview,/fictional/i);
assert.match(preview,/Do not enter real church information/i);
console.log(JSON.stringify({publicFiles:publicFiles.length,adminPreviewFiles:adminFiles.length,releaseIsolation:'passed'}));
