import test from 'node:test';
import assert from 'node:assert/strict';
import { formatDuration, parseTimerMinutes } from '../src/utils/clock.ts';

test('formats durations as zero-padded hours, minutes and seconds', () => {
  assert.equal(formatDuration(0), '00:00:00');
  assert.equal(formatDuration(65), '00:01:05');
  assert.equal(formatDuration(3661), '01:01:01');
});

test('normalizes invalid or negative durations safely', () => {
  assert.equal(formatDuration(-5), '00:00:00');
  assert.equal(formatDuration(1.9), '00:00:01');
});

test('accepts timer minutes from 1 to 1440 only', () => {
  assert.equal(parseTimerMinutes('5'), 300);
  assert.equal(parseTimerMinutes('1.5'), 90);
  assert.equal(parseTimerMinutes('1440'), 86400);
  assert.equal(parseTimerMinutes('0'), null);
  assert.equal(parseTimerMinutes('1441'), null);
  assert.equal(parseTimerMinutes('abc'), null);
});
