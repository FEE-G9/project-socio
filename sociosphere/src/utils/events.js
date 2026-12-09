export const EVENT_REGISTRATION_KEY = 'sociosphere_event_registrations';

export function getEventRegistrations() {
  try {
    const registrations = JSON.parse(localStorage.getItem(EVENT_REGISTRATION_KEY) || '[]');
    return Array.isArray(registrations) ? registrations : [];
  } catch {
    return [];
  }
}

export function toggleEventRegistration(event, user, action = 'toggle') {
  const attendeeId = user?.id || user?.email;
  if (!attendeeId) return { success: false, error: 'Please sign in to register.' };
  const registrations = getEventRegistrations();
  const registered = registrations.some(item => item.eventId === event.id && item.attendeeId === attendeeId);
  if ((action === 'register' && registered) || (action === 'cancel' && !registered)) {
    return { success: true, registrations };
  }
  let next;
  if (registered) {
    next = registrations.filter(item => !(item.eventId === event.id && item.attendeeId === attendeeId));
  } else {
    const count = registrations.filter(item => item.eventId === event.id).length;
    if (Number.isInteger(event.capacity) && event.capacity > 0 && count >= event.capacity) {
      return { success: false, error: 'This event is full.' };
    }
    next = [...registrations, { eventId: event.id, attendeeId, attendeeName: user.name || 'Community resident', registeredAt: new Date().toISOString() }];
  }
  try {
    localStorage.setItem(EVENT_REGISTRATION_KEY, JSON.stringify(next));
    window.dispatchEvent(new Event('sociosphere_data_updated'));
    return { success: true, registrations: next };
  } catch {
    return { success: false, error: 'Could not save your registration. Please try again.' };
  }
}

export function calendarDates(event) {
  const start = new Date(event.date);
  if (Number.isNaN(start.getTime())) return null;
  const proposedEnd = event.endDate ? new Date(event.endDate) : null;
  const end = proposedEnd && !Number.isNaN(proposedEnd.getTime()) && proposedEnd > start
    ? proposedEnd : new Date(start.getTime() + 60 * 60 * 1000);
  return { start, end };
}

export function googleCalendarUrl(event) {
  const dates = calendarDates(event);
  if (!dates) return null;
  const stamp = date => date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const params = new URLSearchParams({ action: 'TEMPLATE', text: event.title || 'Community event', dates: `${stamp(dates.start)}/${stamp(dates.end)}`, details: event.content || '' });
  if (event.location) params.set('location', event.location);
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

export function belongsToSociety(event, society, societyCode) {
  if (event.societyCode && societyCode) return event.societyCode.toLowerCase() === societyCode.toLowerCase();
  if (event.society) return event.society.toLowerCase() === society.toLowerCase();
  return societyCode === 'GC-101';
}
