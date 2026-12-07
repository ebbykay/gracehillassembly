// Public read model: explicit fields only, no private administrative records.
export function createPublicContentStore(db){
 return {
 async programmes(){return (await db.query("SELECT title,description,starts_at AS start,ends_at AS end FROM gracehill.programmes WHERE status='published' ORDER BY starts_at DESC,id LIMIT 200")).rows.map(({title,description,start,end})=>({title,description,start,end,published:true}));},
 async media(){return (await db.query("SELECT title,description,format,resource_url AS url FROM gracehill.media_resources WHERE status='published' ORDER BY updated_at DESC,id LIMIT 200")).rows.filter(r=>{try{const u=new URL(r.url);return u.protocol==='https:'&&!u.username&&!u.password;}catch{return false;}}).map(({title,description,format,url})=>({title,description,format,url,published:true}));},
 async schedule(){const {rows}=await db.query("SELECT to_char(service_month,'YYYY-MM') AS month,published_date::text AS date,published_cancelled AS cancelled FROM gracehill.all_night_overrides WHERE published=true ORDER BY service_month");return Object.fromEntries(rows.filter(r=>r.cancelled||r.date).map(r=>[r.month,r.cancelled?'cancelled':r.date]));}
 };
}
export function createPublicContent({store=null}={}){
 const routes={'/public/content/programmes':'programmes','/public/content/media':'media','/public/content/schedule':'schedule'};
 return async(req,res,path,send)=>{
 if(!Object.hasOwn(routes,path))return false;
 if(req.headers.origin==='https://ebbykay.github.io'){res.setHeader('Access-Control-Allow-Origin','https://ebbykay.github.io');res.setHeader('Vary','Origin');}
 if(req.method!=='GET'){res.setHeader('Allow','GET');send(405,{error:'method_not_allowed'});return true;}
 if(!store){send(503,{error:'publication_not_enabled'});return true;}
 try{send(200,{version:1,data:await store[routes[path]]()});}catch{send(503,{error:'publication_unavailable'});}return true;
 };
}
