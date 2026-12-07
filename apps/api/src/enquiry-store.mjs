const cols='id,visitor_name,visitor_email,message,assigned_to,status,revision,created_at,updated_at';
export function createEnquiryStore(db){
 async function tx(fn){const c=await db.connect();try{await c.query('BEGIN');const result=await fn(c);if(!result){await c.query('ROLLBACK');return null;}await c.query('COMMIT');return result;}catch(e){await c.query('ROLLBACK');throw e;}finally{c.release();}}
 const history=(c,id,actor,action,detail,rid)=>c.query('INSERT INTO gracehill.enquiry_history(enquiry_id,actor_id,action,detail,request_id) VALUES ($1,$2,$3,$4,$5)',[id,actor,action,detail,rid]);
 return {
  receive(d,rid){return tx(async c=>{const {rows:[row]}=await c.query('INSERT INTO gracehill.enquiries(id,visitor_name,visitor_email,message) VALUES ($1,$2,$3,$4) RETURNING id',[d.reference,d.name,d.email,d.message]);await history(c,row.id,null,'received','',rid);return row;});},
  async list(actor,manager){return (await db.query('SELECT '+cols+' FROM gracehill.enquiries WHERE ($2::boolean OR assigned_to=$1) ORDER BY created_at DESC,id LIMIT 100',[actor,manager])).rows;},
  async officers(){return (await db.query("SELECT DISTINCT i.id FROM gracehill.identities i JOIN gracehill.identity_roles r ON r.identity_id=i.id WHERE i.enabled AND r.role IN ('enquiry_officer','enquiry_manager') ORDER BY i.id")).rows;},
  async history(id,actor,manager){return (await db.query('SELECT h.id,h.actor_id,h.action,h.detail,h.occurred_at FROM gracehill.enquiry_history h JOIN gracehill.enquiries e ON e.id=h.enquiry_id WHERE e.id=$1 AND ($3::boolean OR e.assigned_to=$2) ORDER BY h.occurred_at,h.id LIMIT 100',[id,actor,manager])).rows;},
  change(id,d,actor,manager,rid){return tx(async c=>{
    const {rows:[current]}=await c.query('SELECT '+cols+' FROM gracehill.enquiries WHERE id=$1 AND revision=$2 AND ($4::boolean OR assigned_to=$3) FOR UPDATE',[id,d.revision,actor,manager]);
    if(!current)return null;
    let assigned=current.assigned_to,status=current.status,detail='';
    if(d.action==='assigned'){
      if(!manager||current.status==='resolved')return null;
      const {rows:[officer]}=await c.query("SELECT i.id FROM gracehill.identities i JOIN gracehill.identity_roles r ON r.identity_id=i.id WHERE i.id=$1 AND i.enabled AND r.role IN ('enquiry_officer','enquiry_manager') LIMIT 1",[d.officer]);
      if(!officer)return null;assigned=officer.id;status='assigned';detail='Assigned to '+assigned;
    }else if(d.action==='response_recorded'){
      if(!assigned||!['assigned','in_progress'].includes(status))return null;
      status='in_progress';detail=d.channel+': '+d.response;
    }else if(d.action==='resolved'){
      if(!assigned||status!=='in_progress')return null;status='resolved';
    }else if(d.action==='reopened'){
      if(!manager||status!=='resolved')return null;status='assigned';
    }else return null;
    const {rows:[row]}=await c.query('UPDATE gracehill.enquiries SET assigned_to=$1,status=$2,revision=revision+1,updated_at=now() WHERE id=$3 AND revision=$4 RETURNING '+cols,[assigned,status,id,d.revision]);
    if(!row)return null;await history(c,id,actor,d.action,detail,rid);return row;
  });}
 };
}
