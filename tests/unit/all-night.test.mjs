import test from 'node:test';
import assert from 'node:assert/strict';
import { parseExceptions } from '../../scripts/visit-content.mjs';
import { nextAllNight, serviceCalendarDay } from '../../packages/shared/js/all-night.mjs';

test('last Friday includes today, leap February and year rollover', () => {
  assert.equal(nextAllNight('2024-02-01'), '2024-02-23');
  assert.equal(nextAllNight('2026-12-25'), '2026-12-25');
  assert.equal(nextAllNight('2026-12-26'), '2027-01-29');
});

test('single occurrence can move across months or be cancelled', () => {
  const changes = parseExceptions('2026-12 = 2027-01-02\n2027-01 = cancelled');
  assert.equal(nextAllNight('2026-12-01', changes), '2027-01-02');
  assert.equal(nextAllNight('2027-01-01', changes), '2027-01-02');
  assert.equal(nextAllNight('2027-01-03', changes), '2027-02-26');
});

test('duplicate and invalid edits fail before publication', () => {
  for (const input of ['2027-02 = 2027-02-29', '2027-00 = cancelled', '2026-12 = cancelled\n2026-12 = cancelled']) {
    assert.throws(() => parseExceptions(input));
  }
});

test('overnight occurrence rolls over at 04:00 GMT',()=>{assert.equal(nextAllNight(serviceCalendarDay(new Date('2026-12-26T03:59:00Z'))),'2026-12-25');assert.equal(nextAllNight(serviceCalendarDay(new Date('2026-12-26T04:00:00Z'))),'2027-01-29');});
