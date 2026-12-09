import { test } from 'node:test';
import assert from 'node:assert/strict';
import { belongsToSociety, getEventRegistrations, googleCalendarUrl, toggleEventRegistration } from './events.js';

test('seat limits permit cancellation and prevent another registration when full', () => {
  const values = new Map();
  globalThis.localStorage = { getItem: key => values.get(key) || null, setItem: (key, value) => values.set(key, value) };
  globalThis.window = { dispatchEvent() {} };
  const event = { id: 'event-1', capacity: 1 };
  const first = { id: 'one', name: 'One' };
  const second = { id: 'two', name: 'Two' };
  assert.equal(toggleEventRegistration(event, first).success, true);
  assert.equal(getEventRegistrations().some(item => item.eventId === event.id && item.attendeeId === first.id), true);
  assert.equal(toggleEventRegistration(event, first, 'register').registrations.length, 1);
  assert.equal(toggleEventRegistration(event, second).success, false);
  assert.equal(getEventRegistrations().length, 1);
  assert.equal(toggleEventRegistration(event, first, 'cancel').success, true);
  assert.equal(toggleEventRegistration(event, first, 'cancel').registrations.length, 0);
  assert.equal(toggleEventRegistration(event, second).success, true);
  assert.equal(getEventRegistrations()[0].attendeeId, 'two');
});

test('Google Calendar link preserves event details and exact times', () => {
  const url = new URL(googleCalendarUrl({ title: 'Yoga & tea', content: 'Bring a mat', location: 'Central Park', date: '2027-01-01T10:00:00Z', endDate: '2027-01-01T11:30:00Z' }));
  assert.equal(url.hostname, 'calendar.google.com');
  assert.equal(url.searchParams.get('text'), 'Yoga & tea');
  assert.equal(url.searchParams.get('location'), 'Central Park');
  assert.equal(url.searchParams.get('dates'), '20270101T100000Z/20270101T113000Z');
  assert.equal(googleCalendarUrl({ date: 'invalid' }), null);
});

test('events belong only to their matching society', () => {
  assert.equal(belongsToSociety({ society: 'Gandhi Colony', societyCode: 'GC-101' }, 'Shayam Nagar', 'SN-202'), false);
  assert.equal(belongsToSociety({ society: 'Gandhi Colony', societyCode: 'GC-101' }, 'Gandhi Colony', 'GC-101'), true);
  assert.equal(belongsToSociety({ society: 'New Society' }, 'New Society', ''), true);
});
