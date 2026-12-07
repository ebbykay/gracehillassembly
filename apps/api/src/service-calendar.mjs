// Accra civil dates are UTC year-round. Unknown Wednesday duration is not invented.
const dateKey=d=>d.toISOString().slice(0,10);
export function lastFriday(month){
 const d=new Date(month+'-01T00:00:00Z');d.setUTCMonth(d.getUTCMonth()+1);d.setUTCDate(0);d.setUTCDate(d.getUTCDate()-(d.getUTCDay()+2)%7);return dateKey(d);
}
export function calendarMonth(month,overrides=[]){
 const first=new Date(month+'-01T00:00:00Z'),end=new Date(first);end.setUTCMonth(end.getUTCMonth()+1);
 const entries=[];
 for(const d=new Date(first);d<end;d.setUTCDate(d.getUTCDate()+1)){
  const day=dateKey(d);
  if(d.getUTCDay()===0){entries.push({title:'Sunday service',date:day,start:'08:30',end:'11:00'},{title:'School of Ministry (in person)',date:day,start:'11:00',end:'12:00'});}
  if(d.getUTCDay()===3)entries.push({title:'School of Ministry (online)',date:day,start:'21:00',end:null});
 }
 for(const r of overrides){
  if(!r.published||r.published_cancelled)continue;
  const day=r.published_date?String(r.published_date).slice(0,10):lastFriday(String(r.service_month).slice(0,7));
  if(day.startsWith(month+'-')&&String(r.service_month).slice(0,7)!==month)entries.push({title:'All-Night Encounter',date:day,start:'21:00',end:'04:00',overnight:true});
 }
 const row=overrides.find(r=>String(r.service_month).slice(0,7)===month&&r.published);
 if(!row?.published_cancelled){const day=row?.published_date?String(row.published_date).slice(0,10):lastFriday(month);if(day.startsWith(month+'-'))entries.push({title:'All-Night Encounter',date:day,start:'21:00',end:'04:00',overnight:true});}
 return entries.sort((a,b)=>(a.date+a.start).localeCompare(b.date+b.start));
}
export function createCalendarStore(db){
 const cols="service_month::text,proposed_date::text,proposed_cancelled,published_date::text,published_cancelled,published,revision,draft_by,published_by";
 async function tx(actor,rid,permission,fn){const c=await db.connect();try{await c.query('BEGIN');const {rows:[row]}=await fn(c);if(!row){await c.query('ROLLBACK');return null;}await c.query("INSERT INTO gracehill.audit_events(actor_id,request_id,action,outcome) VALUES ($1,$2,$3,'allowed')",[actor,rid,permission]);await c.query('COMMIT');return row;}catch(e){await c.query('ROLLBACK');throw e;}finally{c.release();}}
 return {
  async list(){return (await db.query('SELECT '+cols+' FROM gracehill.all_night_overrides ORDER BY service_month')).rows;},
  draft(month,d,actor,rid){return tx(actor,rid,'programme:draft',c=>d.revision===0?c.query('INSERT INTO gracehill.all_night_overrides(service_month,proposed_date,proposed_cancelled,draft_by) VALUES ($1,$2,$3,$4) ON CONFLICT DO NOTHING RETURNING '+cols,[month,d.date,d.cancelled,actor]):c.query('UPDATE gracehill.all_night_overrides SET proposed_date=$1,proposed_cancelled=$2,draft_by=$3,revision=revision+1,updated_at=now() WHERE service_month=$4 AND revision=$5 RETURNING '+cols,[d.date,d.cancelled,actor,month,d.revision]));},
  publish(month,revision,actor,rid){return tx(actor,rid,'programme:publish',c=>c.query('UPDATE gracehill.all_night_overrides SET published_date=proposed_date,published_cancelled=proposed_cancelled,published=true,published_by=$1,revision=revision+1,updated_at=now() WHERE service_month=$2 AND revision=$3 RETURNING '+cols,[actor,month,revision]));}
 };
}
