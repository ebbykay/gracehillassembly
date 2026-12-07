'use strict';
const notice=document.querySelector('#notice');
async function request(path,method,body,button){
 button.disabled=true;
 try{
 const response=await fetch('/api/admin/programmes'+path,{method,headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
 if(response.status===401){location.assign('/admin/login');return;}
 if(response.status===409){notice.textContent='The record changed. Refresh before retrying.';return;}
 if(!response.ok){notice.textContent='Request rejected ('+response.status+'). Check your input and permissions.';return;}
 location.reload();
 }catch{notice.textContent='Network error. Please retry.';}finally{button.disabled=false;}
}
document.addEventListener('submit',event=>{
 const form=event.target;if(!form.dataset.operation)return;
 event.preventDefault();const values=Object.fromEntries(new FormData(form));
 for(const key of ['startsAt','endsAt'])values[key]=values[key]+':00Z';
 const edit=form.dataset.operation==='edit';
 if(edit)values.revision=Number(form.dataset.revision);
 request(edit?'/'+encodeURIComponent(form.dataset.id):'',edit?'PATCH':'POST',values,form.querySelector('button'));
});
document.addEventListener('click',event=>{
 const button=event.target.closest('button[data-to]');if(!button)return;
 if(!confirm('Change programme status to '+button.dataset.to+'?'))return;
 request('/'+encodeURIComponent(button.dataset.id)+'/transition','POST',{revision:Number(button.dataset.revision),from:button.dataset.from,to:button.dataset.to},button);
});
document.querySelector('#search').addEventListener('input',event=>{
 const query=event.target.value.toLowerCase();
 for(const article of document.querySelectorAll('#records article'))article.hidden=!article.textContent.toLowerCase().includes(query);
});

(() => {
 const month=document.getElementById('calendar-month'),entries=document.getElementById('calendar-entries'),override=document.getElementById('calendar-override'),status=document.getElementById('calendar-status');
 if(!month)return;
 month.value=new Date().toISOString().slice(0,7);let generation=0;
 const el=(tag,text)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;return n;};
 async function load(){const ticket=++generation,selected=month.value;if(!selected)return;status.textContent='Loading calendar…';entries.replaceChildren();override.replaceChildren();
 try{const response=await fetch('/api/admin/service-calendar?month='+encodeURIComponent(selected),{credentials:'same-origin'});if(response.status===401){location.assign('/admin/login');return;}if(!response.ok)throw Error('Calendar request failed');const data=await response.json();if(ticket!==generation)return;status.textContent='Approved recurring schedule';
 const list=el('ul');list.className='calendar-list';for(const event of data.entries){const li=el('li');li.append(el('strong',event.date),el('span',event.title),el('span',event.start+(event.end?' – '+event.end+(event.overnight?' next day':''):' (end time not specified)')));list.append(li);}entries.append(list);
 const row=data.override;
 override.append(el('h3','All-Night schedule override'),el('p',row?'Approved: '+(row.published?(row.published_cancelled?'Cancelled':row.published_date||'Default date'):'Not yet approved')+' · Proposed: '+(row.proposed_cancelled?'Cancelled':row.proposed_date||'Default date'):'Default monthly schedule; no override'));
 async function save(payload,button){button.disabled=true;try{const r=await fetch('/api/admin/service-calendar',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({month:selected,revision:row?.revision||0,...payload})});if(r.status===401){location.assign('/admin/login');return;}if(!r.ok)throw Error(r.status===409?'Schedule changed. Refresh before retrying.':'Change rejected ('+r.status+').');await load();}catch(e){status.textContent=e.message;}finally{button.disabled=false;}}
 if(data.editor){const form=el('form'),dateLabel=el('label','Proposed date (blank restores default)'),date=el('input');date.type='date';date.value=row?.proposed_date||'';dateLabel.append(date);const cancelLabel=el('label','Cancel this occurrence'),cancel=el('input');cancel.type='checkbox';cancel.checked=!!row?.proposed_cancelled;cancelLabel.append(cancel);const button=el('button','Save schedule proposal');button.type='submit';form.append(dateLabel,cancelLabel,button);form.addEventListener('submit',e=>{e.preventDefault();save({action:'draft',date:cancel.checked?null:date.value||null,cancelled:cancel.checked},button);});override.append(form);}
 if(data.publisher&&row){const publish=el('button','Approve proposed schedule');publish.type='button';publish.addEventListener('click',()=>{if(confirm('Approve this schedule change?'))save({action:'publish'},publish);});override.append(publish);}
 }catch(e){if(ticket===generation)status.textContent=e.message;}}
 document.getElementById('calendar-load').addEventListener('click',load);month.addEventListener('change',load);load();
})();
