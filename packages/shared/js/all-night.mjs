// Accra uses UTC year-round. Keep dates as calendar days, including the day of service.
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
  update();setInterval(update,60000);
}

// Before 04:00 GMT the previous night's service may still be underway.
export function serviceCalendarDay(now) {
 return new Date(now.getTime()-4*3600000).toISOString().slice(0,10);
}
if (typeof document !== 'undefined') {
  const format = new Intl.DateTimeFormat('en-GB', {dateStyle: 'full', timeZone: 'Africa/Accra'});
  function update(){
  for (const el of document.querySelectorAll('[data-next-all-night]')) {
    const today = serviceCalendarDay(new Date());
    const date = nextAllNight(today, JSON.parse(el.dataset.nextAllNight));
    el.textContent = 'Next service · ' + format.format(new Date(date + 'T00:00:00Z'));
  }
}
