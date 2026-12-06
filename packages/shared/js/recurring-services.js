(() => {
 function nextAllNight(now,overrides={}){
  const today=new Intl.DateTimeFormat('en-CA',{timeZone:'Africa/Accra',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(now);
  const get=k=>Number(today.find(p=>p.type===k).value);
  const day=Date.UTC(get('year'),get('month')-1,get('day'));
  const candidates=[];
  for(let offset=-1;offset<24;offset++){
   const last=new Date(Date.UTC(get('year'),get('month')+offset,0));
   const month=last.toISOString().slice(0,7);
   last.setUTCDate(last.getUTCDate()-(last.getUTCDay()+2)%7);
   const override=overrides[month];
   if(override===null)continue;
   const date=override??last.toISOString().slice(0,10);
   const value=Date.parse(date+'T00:00:00Z');
   if(Number.isFinite(value)&&value>=day)candidates.push(value);
  }
  return candidates.length?new Date(Math.min(...candidates)):null;
 }
 if(typeof module==='object'&&module.exports){module.exports={nextAllNight};return;}
 const slots=document.querySelectorAll('[data-next-all-night]');
 if(!slots.length)return;
 fetch('data/services.json').then(r=>{if(!r.ok)throw Error('load');return r.json()}).then(data=>{
 const update=()=>{const date=nextAllNight(new Date(),data.allNight.overrides);for(const slot of slots)slot.textContent=date?'Next: '+new Intl.DateTimeFormat('en-GH',{dateStyle:'full',timeZone:'Africa/Accra'}).format(date):'Check with the church for the next date.';};
 update();setInterval(update,60000);
 }).catch(()=>{});
})();
