// Accra uses UTC year-round. Calendar dates identify the start of each occurrence.
export function nextAllNight(today, exceptions = {}) {
 const month = new Date(today + 'T00:00:00Z');
 month.setUTCDate(1);
 const moved = Object.values(exceptions).filter(date => date !== 'cancelled' && date >= today);
 for (;;) {
  const key = month.toISOString().slice(0, 7);
  month.setUTCMonth(month.getUTCMonth() + 1);
  if (Object.hasOwn(exceptions, key)) continue;
  const last = new Date(month.getTime() - 86400000);
  last.setUTCDate(last.getUTCDate() - (last.getUTCDay() + 2) % 7);
  const friday = last.toISOString().slice(0, 10);
  if (friday >= today) return [friday, ...moved].sort()[0];
 }
}
// Until 04:00 GMT retain the preceding night's occurrence.
export function serviceCalendarDay(now) {
 return new Date(now.getTime()-4*3600000).toISOString().slice(0,10);
}
if (typeof document !== 'undefined') {
 const format = new Intl.DateTimeFormat('en-GB', {dateStyle:'full',timeZone:'Africa/Accra'});
 let approved=null;
 const update=()=>{
  for(const el of document.querySelectorAll('[data-next-all-night]')){
   const date=nextAllNight(serviceCalendarDay(new Date()),approved??JSON.parse(el.dataset.nextAllNight));
   el.textContent='Next service · '+format.format(new Date(date+'T00:00:00Z'));
  }
 };
 update();
 if(window.gracehillPublicContent)window.gracehillPublicContent('schedule',async()=>null).then(data=>{
  if(data&&Object.entries(data).every(([month,date])=>/^\d{4}-(0[1-9]|1[0-2])$/.test(month)&&(date==='cancelled'||typeof date==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(date)&&Number.isFinite(Date.parse(date))&&new Date(date).toISOString().slice(0,10)===date))){approved=data;update();}
 }).catch(()=>{});
 setInterval(update,60000);
}
