import fs from 'node:fs';

const visit = JSON.parse(fs.readFileSync(new URL('../apps/website/data/visit.json', import.meta.url)));
const escape = value => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');

export function parseExceptions(input = '') {
  const exceptions = {};
  for (const line of input.split(/\r?\n/).map(s => s.trim()).filter(Boolean)) {
    const match = /^(\d{4}-(?:0[1-9]|1[0-2]))\s*=\s*(cancelled|\d{4}-\d{2}-\d{2})$/.exec(line);
    if (!match) throw Error('Use YYYY-MM = YYYY-MM-DD or YYYY-MM = cancelled for each all-night change.');
    const [, month, date] = match;
    if (month in exceptions) throw Error('Duplicate all-night change for ' + month);
    if (date !== 'cancelled') {
      const parsed = new Date(date + 'T00:00:00Z');
      if (!Number.isFinite(+parsed) || parsed.toISOString().slice(0, 10) !== date) throw Error('Invalid all-night date for ' + month);
    }
    exceptions[month] = date;
  }
  return exceptions;
}

export function visitContent(exceptions) {
  const sunday = 'Sunday service · ' + escape(visit.sunday);
  const address = escape(visit.address);
  const directions = 'https://www.google.com/maps/search/?api=1&amp;query=' + encodeURIComponent(visit.address);
  const changes = Object.entries(exceptions).sort().map(([month, date]) =>
    '<li>' + month + ' service: ' + (date === 'cancelled' ? date : 'moved to ' + date) + '</li>');
  return {
    SUNDAY: sunday, ADDRESS: address, DIRECTIONS: directions,
    GATHERINGS: '<div class="event-item"><h3>Sunday service</h3><p>' + escape(visit.sunday) + '</p></div>' +
      '<div class="event-item"><h3>School of Ministry</h3><p>' + escape(visit.school) + '</p></div>' +
      '<div class="event-item"><h3>All-Night Encounter</h3><p>' + escape(visit.allNight) + '</p>' +
      '<p data-next-all-night="' + escape(JSON.stringify(exceptions)) + '"></p>' +
      (changes.length ? '<details><summary>Schedule changes</summary><ul>' + changes.join('') + '</ul></details>' : '') + '</div>'
  };
}
