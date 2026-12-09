import React, { useEffect, useState } from 'react';
import { CalendarDays, CalendarPlus, MapPin, Users } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { addAnnouncement, getAnnouncements } from '../../data/mockAnnouncements';
import { belongsToSociety, getEventRegistrations, googleCalendarUrl } from '../../utils/events';

const emptyForm = { title: '', content: '', location: '', start: '', end: '', capacity: '' };
const fieldClass = 'mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white';

export default function ManageEvents() {
  const { user } = useAuth();
  const society = user?.society || user?.communityName || 'Gandhi Colony';
  const societyCode = user?.societyCode || (society === 'Gandhi Colony' ? 'GC-101' : society === 'Shayam Nagar' ? 'SN-202' : society === 'Dalima Vihar' ? 'DV-303' : '');
  const [form, setForm] = useState(emptyForm);
  const [events, setEvents] = useState([]);
  const [registrations, setRegistrations] = useState([]);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    const refresh = () => {
      setEvents(getAnnouncements().filter(event => event.category === 'Event' && belongsToSociety(event, society, societyCode)));
      setRegistrations(getEventRegistrations());
    };
    refresh();
    window.addEventListener('sociosphere_data_updated', refresh);
    window.addEventListener('storage', refresh);
    return () => {
      window.removeEventListener('sociosphere_data_updated', refresh);
      window.removeEventListener('storage', refresh);
    };
  }, [society, societyCode]);

  const update = event => setForm(current => ({ ...current, [event.target.name]: event.target.value }));
  const publish = event => {
    event.preventDefault();
    setError('');
    setMessage('');
    const start = new Date(form.start);
    const end = new Date(form.end);
    const capacity = Number(form.capacity);
    if (!form.title.trim() || !form.content.trim() || !form.location.trim() || !form.start || !form.end || !Number.isInteger(capacity) || capacity < 1 || !Number.isFinite(start.getTime()) || !Number.isFinite(end.getTime())) {
      setError('Complete all fields and enter at least one seat.');
      return;
    }
    if (start.getTime() <= Date.now() || end <= start) {
      setError('Choose a future start time and an end time after the start.');
      return;
    }
    try {
      addAnnouncement({
        title: form.title.trim(), content: form.content.trim(), location: form.location.trim(),
        date: start.toISOString(), endDate: end.toISOString(), capacity,
        category: 'Event', important: false, society, societyCode,
        colonyId: user?.communityId || '', author: user?.name || `${society} Authority`, authorRole: 'Society Authority',
      });
      setForm(emptyForm);
      setMessage('Event published for your community.');
    } catch {
      setError('Could not publish the event. Please try again.');
    }
  };

  return (
    <div className="space-y-8 pb-12">
      <div>
        <p className="text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">{society} authority</p>
        <h1 className="mt-2 text-3xl font-extrabold text-slate-900 dark:text-white">Manage Events</h1>
        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">Publish community events and manage available seats.</p>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
      <form onSubmit={publish} className="min-w-0 space-y-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-[#0D1524] sm:p-6">
        <h2 className="flex items-center gap-2 text-xl font-bold text-slate-900 dark:text-white"><CalendarPlus size={20} className="text-emerald-500" /> Publish an event</h2>
        <label className="block text-sm font-semibold text-slate-700 dark:text-slate-200">Event title<input required maxLength={120} name="title" value={form.title} onChange={update} className={fieldClass} /></label>
        <label className="block text-sm font-semibold text-slate-700 dark:text-slate-200">Description<textarea required maxLength={2000} rows={3} name="content" value={form.content} onChange={update} className={fieldClass} /></label>
        <label className="block text-sm font-semibold text-slate-700 dark:text-slate-200">Location<input required maxLength={200} name="location" value={form.location} onChange={update} className={fieldClass} /></label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-sm font-semibold text-slate-700 dark:text-slate-200">Starts<input required type="datetime-local" name="start" value={form.start} onChange={update} className={fieldClass} /></label>
          <label className="block text-sm font-semibold text-slate-700 dark:text-slate-200">Ends<input required type="datetime-local" name="end" value={form.end} onChange={update} className={fieldClass} /></label>
        </div>
        <label className="block text-sm font-semibold text-slate-700 dark:text-slate-200 sm:max-w-xs">Number of seats<input required type="number" min="1" step="1" name="capacity" value={form.capacity} onChange={update} className={fieldClass} /></label>
        {error && <p role="alert" className="text-sm font-semibold text-rose-600 dark:text-rose-400">{error}</p>}
        {message && <p role="status" className="text-sm font-semibold text-emerald-700 dark:text-emerald-400">{message}</p>}
        <button type="submit" className="rounded-xl bg-emerald-600 px-5 py-3 text-sm font-bold text-white hover:bg-emerald-700">Publish event</button>
      </form>

      <section className="min-w-0 space-y-4">
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">Previous events</h2>
        {events.length === 0 && <p className="rounded-2xl border border-dashed border-slate-300 p-6 text-sm text-slate-500 dark:border-slate-700">No events have been posted yet.</p>}
        {events.map(item => {
          const count = registrations.filter(registration => registration.eventId === item.id).length;
          const url = googleCalendarUrl(item);
          return <article key={item.id} className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-[#0D1524]">
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">{item.title}</h3>
            <p className="whitespace-pre-wrap break-words text-sm text-slate-600 dark:text-slate-300">{item.content}</p>
            <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-slate-500 dark:text-slate-400">
              <span className="flex items-center gap-1.5"><CalendarDays size={15} /> {new Date(item.date).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}</span>
              {item.location && <span className="flex items-center gap-1.5"><MapPin size={15} /> {item.location}</span>}
              <span className="flex items-center gap-1.5"><Users size={15} /> {count}{item.capacity ? ` / ${item.capacity}` : ''} registered</span>
            </div>
            {url && <a href={url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-sm font-bold text-emerald-700 hover:underline dark:text-emerald-400"><CalendarPlus size={15} /> Add to Google Calendar</a>}
          </article>;
        })}
      </section>
      </div>
    </div>
  );
}
