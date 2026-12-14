import React, { useEffect, useMemo, useState } from 'react';
import {
  Building2,
  CalendarDays,
  CalendarPlus,
  CheckCircle2,
  Clock,
  Eye,
  MapPin,
  Search,
  Sparkles,
  Tag,
  Ticket,
  Trash2,
  Users,
  X,
  AlertCircle
} from 'lucide-react';
import Card from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import { useAuth } from '../../context/AuthContext';
import { addAnnouncement, deleteAnnouncement, getAnnouncements } from '../../data/mockAnnouncements';
import { belongsToSociety, getEventRegistrations, googleCalendarUrl } from '../../utils/events';

const emptyForm = {
  title: '',
  content: '',
  location: '',
  start: '',
  end: '',
  capacity: '',
  eventTag: 'Community',
  important: false,
};

const fieldClass =
  'mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-emerald-500 focus:bg-white dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:focus:border-emerald-500';

const toLocalInput = (offsetHours) => {
  const dt = new Date(Date.now() + offsetHours * 3600 * 1000);
  const pad = (n) => (n < 10 ? `0${n}` : `${n}`);
  return `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}T${pad(dt.getHours())}:00`;
};

const EVENT_PRESETS = [
  {
    label: 'RWA General Meeting',
    tag: 'Governance',
    title: 'Monthly RWA General Body & Budget Review',
    content: 'Review monthly maintenance budget, security upgrades, and resident proposals with the Managing Committee.',
    location: 'Society Clubhouse Hall',
    capacity: '80',
    startHours: 48,
    durationHours: 2,
    important: true,
  },
  {
    label: 'Morning Yoga Camp',
    tag: 'Wellness',
    title: 'Community Sunrise Yoga & Wellness Session',
    content: 'Guided outdoor yoga, breathing exercises, and herbal refreshments open to residents of all age groups.',
    location: 'Central Lawn & Park',
    capacity: '45',
    startHours: 24,
    durationHours: 1.5,
    important: false,
  },
  {
    label: 'Festival Gathering',
    tag: 'Cultural',
    title: 'Colony Cultural Evening & Potluck Dinner',
    content: 'Live acoustic music, kids talent showcase, and community potluck dinner at the main amphitheatre.',
    location: 'Open Amphitheatre',
    capacity: '120',
    startHours: 72,
    durationHours: 3,
    important: false,
  },
];

export default function ManageEvents() {
  const { user } = useAuth();
  const society = user?.society || user?.communityName || 'Gandhi Colony';
  const societyCode =
    user?.societyCode ||
    (society === 'Gandhi Colony'
      ? 'GC-101'
      : society === 'Shayam Nagar'
      ? 'SN-202'
      : society === 'Dalima Vihar'
      ? 'DV-303'
      : '');
  const colonyId =
    user?.communityId ||
    (societyCode === 'GC-101'
      ? 'colony-gandhi'
      : societyCode === 'SN-202'
      ? 'colony-shayam'
      : societyCode === 'DV-303'
      ? 'colony-dalima'
      : '');

  const [form, setForm] = useState(emptyForm);
  const [events, setEvents] = useState([]);
  const [registrations, setRegistrations] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'upcoming' | 'past'
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [toastMsg, setToastMsg] = useState(null);
  const [selectedEventAttendees, setSelectedEventAttendees] = useState(null);

  const showToast = (text) => {
    setToastMsg(text);
    setTimeout(() => setToastMsg(null), 4500);
  };

  useEffect(() => {
    const refresh = () => {
      setEvents(
        getAnnouncements().filter(
          (event) => event.category === 'Event' && belongsToSociety(event, society, societyCode)
        )
      );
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

  const update = (event) => {
    const { name, type, checked, value } = event.target;
    setForm((current) => ({ ...current, [name]: type === 'checkbox' ? checked : value }));
  };

  const applyPreset = (preset) => {
    setError('');
    setForm({
      title: preset.title,
      content: preset.content,
      location: preset.location,
      start: toLocalInput(preset.startHours),
      end: toLocalInput(preset.startHours + preset.durationHours),
      capacity: preset.capacity,
      eventTag: preset.tag,
      important: preset.important,
    });
  };

  const publish = (event) => {
    event.preventDefault();
    setError('');
    setMessage('');

    const start = new Date(form.start);
    const end = new Date(form.end);
    const capacity = Number(form.capacity);

    if (
      !form.title.trim() ||
      !form.content.trim() ||
      !form.location.trim() ||
      !form.start ||
      !form.end ||
      !Number.isInteger(capacity) ||
      capacity < 1 ||
      !Number.isFinite(start.getTime()) ||
      !Number.isFinite(end.getTime())
    ) {
      setError('Complete all fields and enter at least one seat.');
      return;
    }

    if (start.getTime() <= Date.now() || end <= start) {
      setError('Choose a future start time and an end time after the start.');
      return;
    }

    try {
      const created = addAnnouncement({
        title: form.title.trim(),
        content: form.content.trim(),
        location: form.location.trim(),
        date: start.toISOString(),
        endDate: end.toISOString(),
        capacity,
        eventTag: form.eventTag || 'Community',
        category: 'Event',
        important: Boolean(form.important),
        society,
        communityName: society,
        societyCode,
        colonyId,
        author: user?.name || `${society} Authority`,
        authorRole: 'Society Authority',
      });
      setForm(emptyForm);
      setMessage('Event published for your community.');
      showToast(`"${created.title}" published & synced live to ${society} residents!`);
    } catch {
      setError('Could not publish the event. Please try again.');
    }
  };

  const handleDeleteEvent = (item) => {
    deleteAnnouncement(item.id);
    if (selectedEventAttendees?.id === item.id) {
      setSelectedEventAttendees(null);
    }
    showToast(`Event "${item.title}" removed from ${society} resident schedule.`);
  };

  // Metrics & Filtering
  const now = Date.now();
  const upcomingCount = useMemo(
    () => events.filter((e) => new Date(e.endDate || e.date).getTime() >= now).length,
    [events, now]
  );

  const totalRegistrations = useMemo(() => {
    const eventIds = new Set(events.map((e) => e.id));
    return registrations.filter((r) => eventIds.has(r.eventId)).length;
  }, [events, registrations]);

  const totalCapacity = useMemo(
    () => events.reduce((acc, e) => acc + (Number(e.capacity) || 0), 0),
    [events]
  );

  const filteredEvents = useMemo(() => {
    return events
      .filter((item) => {
        const endMs = new Date(item.endDate || item.date).getTime();
        if (statusFilter === 'upcoming' && endMs < now) return false;
        if (statusFilter === 'past' && endMs >= now) return false;
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          return (
            (item.title || '').toLowerCase().includes(q) ||
            (item.location || '').toLowerCase().includes(q) ||
            (item.eventTag || '').toLowerCase().includes(q)
          );
        }
        return true;
      })
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  }, [events, statusFilter, searchQuery, now]);

  const attendeeListForSelected = useMemo(() => {
    if (!selectedEventAttendees) return [];
    return registrations.filter((r) => r.eventId === selectedEventAttendees.id);
  }, [registrations, selectedEventAttendees]);

  return (
    <div className="space-y-8 pb-12">
      {/* HEADER */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
              Manage Community Events
            </h1>
            <span className="flex items-center gap-1.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 px-2.5 py-0.5 text-xs font-bold text-emerald-700 dark:text-emerald-400">
              <Building2 size={13} />
              <span>{society}</span>
              {societyCode && (
                <span className="font-mono text-[10px] bg-emerald-500/20 px-1.5 py-0.2 rounded">
                  {societyCode}
                </span>
              )}
            </span>
          </div>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Schedule gatherings, manage seat capacities, and monitor resident RSVPs in real time.
          </p>
        </div>

        <div className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-50/70 dark:bg-emerald-950/30 px-3.5 py-2 text-xs font-bold text-emerald-800 dark:text-emerald-300 shrink-0 self-start lg:self-auto">
          <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
          <span>Synced Live to Citizen Events &amp; Home</span>
        </div>
      </div>

      {/* TOAST BANNER */}
      {toastMsg && (
        <div className="p-4 rounded-xl border border-emerald-300 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200 flex items-center justify-between shadow-sm animate-in fade-in duration-200">
          <div className="flex items-center gap-2">
            <CheckCircle2 size={18} className="text-emerald-500 shrink-0" />
            <span className="text-sm font-semibold">{toastMsg}</span>
          </div>
          <button
            type="button"
            onClick={() => setToastMsg(null)}
            className="text-emerald-700 dark:text-emerald-300 hover:opacity-80"
            aria-label="Dismiss notification"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* KPI SUMMARY CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            label: 'Published Events',
            value: events.length,
            desc: `Active in ${society}`,
            icon: CalendarDays,
            color: 'text-emerald-500',
            bg: 'bg-emerald-500/10',
          },
          {
            label: 'Upcoming Events',
            value: upcomingCount,
            desc: 'Open on resident calendar',
            icon: Clock,
            color: 'text-blue-500',
            bg: 'bg-blue-500/10',
          },
          {
            label: 'Resident RSVPs',
            value: totalRegistrations,
            desc: 'Confirmed registrations',
            icon: Users,
            color: 'text-violet-500',
            bg: 'bg-violet-500/10',
          },
          {
            label: 'Seats Remaining',
            value: Math.max(0, totalCapacity - totalRegistrations),
            desc: `${totalCapacity} total seats allocated`,
            icon: Ticket,
            color: 'text-amber-500',
            bg: 'bg-amber-500/10',
          },
        ].map((stat) => {
          const Icon = stat.icon;
          return (
            <div
              key={stat.label}
              className="rounded-2xl border border-slate-200 bg-white p-5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-sm dark:border-slate-800 dark:bg-[#0D1524]"
            >
              <div className="flex items-center justify-between">
                <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${stat.bg}`}>
                  <Icon size={20} className={stat.color} />
                </div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Live
                </span>
              </div>
              <div className="mt-4">
                <p className="text-2xl font-extrabold text-slate-900 dark:text-slate-50">{stat.value}</p>
                <p className="text-sm font-bold text-slate-700 dark:text-slate-300 mt-0.5">{stat.label}</p>
                <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">{stat.desc}</p>
              </div>
            </div>
          );
        })}
      </div>

      {/* MAIN GRID: PUBLISH FORM + EVENTS DIRECTORY */}
      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1.25fr)]">
        {/* LEFT: PUBLISH NEW EVENT FORM */}
        <Card className="min-w-0 p-5 sm:p-6 border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between gap-2 pb-4 mb-5 border-b border-slate-200 dark:border-slate-800">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                <CalendarPlus size={20} />
              </div>
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">Publish an event</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Immediately visible on Resident Events &amp; Home
                </p>
              </div>
            </div>
          </div>

          {/* Quick-fill templates */}
          <div className="mb-5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2 flex items-center gap-1.5">
              <Sparkles size={12} className="text-emerald-500" /> Quick Templates
            </p>
            <div className="flex flex-wrap gap-2">
              {EVENT_PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => applyPreset(preset)}
                  className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/70 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:border-emerald-500 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          <form onSubmit={publish} className="space-y-4">
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
              Event title
              <input
                required
                maxLength={120}
                name="title"
                value={form.title}
                onChange={update}
                placeholder="e.g. Colony Annual Diwali Mela & Dinner"
                className={fieldClass}
              />
            </label>

            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
              Description
              <textarea
                required
                maxLength={2000}
                rows={3}
                name="content"
                value={form.content}
                onChange={update}
                placeholder="Include agenda, dress code, or what residents should bring..."
                className={fieldClass}
              />
            </label>

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                Location
                <input
                  required
                  maxLength={200}
                  name="location"
                  value={form.location}
                  onChange={update}
                  placeholder="e.g. Central Park / Clubhouse"
                  className={fieldClass}
                />
              </label>

              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                Category Tag
                <select
                  name="eventTag"
                  value={form.eventTag}
                  onChange={update}
                  className={fieldClass}
                >
                  <option value="Community">Community</option>
                  <option value="Cultural">Cultural</option>
                  <option value="Wellness">Wellness &amp; Yoga</option>
                  <option value="Governance">RWA / Governance</option>
                  <option value="Sports">Sports &amp; Kids</option>
                </select>
              </label>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                Starts
                <input
                  required
                  type="datetime-local"
                  name="start"
                  value={form.start}
                  onChange={update}
                  className={fieldClass}
                />
              </label>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                Ends
                <input
                  required
                  type="datetime-local"
                  name="end"
                  value={form.end}
                  onChange={update}
                  className={fieldClass}
                />
              </label>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 sm:items-end">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                Number of seats
                <input
                  required
                  type="number"
                  min="1"
                  step="1"
                  name="capacity"
                  value={form.capacity}
                  onChange={update}
                  placeholder="e.g. 50"
                  className={fieldClass}
                />
              </label>

              <label className="flex items-center gap-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/60 px-3.5 py-2.5 text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  name="important"
                  checked={form.important}
                  onChange={update}
                  className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                />
                <span>Highlight as Priority Event</span>
              </label>
            </div>

            {error && (
              <p
                role="alert"
                className="flex items-center gap-2 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 px-3.5 py-2.5 text-xs font-semibold text-rose-600 dark:text-rose-400"
              >
                <AlertCircle size={15} className="shrink-0" />
                <span>{error}</span>
              </p>
            )}
            {message && (
              <p
                role="status"
                className="flex items-center gap-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 px-3.5 py-2.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400"
              >
                <CheckCircle2 size={15} className="shrink-0" />
                <span>{message}</span>
              </p>
            )}

            <div className="pt-2">
              <button
                type="submit"
                className="w-full flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-bold text-white shadow-md shadow-emerald-600/20 hover:bg-emerald-700 transition-colors"
              >
                <CalendarPlus size={17} />
                <span>Publish event</span>
              </button>
            </div>
          </form>
        </Card>

        {/* RIGHT: PUBLISHED EVENTS LIST */}
        <section className="min-w-0 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <CalendarDays size={19} className="text-emerald-500" />
              <span>Published Events ({filteredEvents.length})</span>
            </h2>

            {/* Filter Pills */}
            <div className="flex items-center gap-1.5 bg-slate-100 dark:bg-slate-800/80 p-1 rounded-xl border border-slate-200 dark:border-slate-700 self-start sm:self-auto">
              {[
                { key: 'all', label: 'All' },
                { key: 'upcoming', label: 'Upcoming' },
                { key: 'past', label: 'Completed' },
              ].map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setStatusFilter(tab.key)}
                  className={`px-3 py-1 rounded-lg text-xs font-bold transition-colors ${
                    statusFilter === tab.key
                      ? 'bg-white dark:bg-slate-900 text-emerald-600 dark:text-emerald-400 shadow-sm'
                      : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* Search Bar */}
          <div className="flex items-center gap-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D1524] px-3.5 py-2 focus-within:border-emerald-500 transition-colors">
            <Search size={16} className="text-slate-400 shrink-0" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search events by title, venue, or tag..."
              className="w-full bg-transparent border-none text-sm text-slate-900 dark:text-slate-100 outline-none placeholder:text-slate-400"
            />
          </div>

          {filteredEvents.length === 0 ? (
            <Card className="p-10 text-center border-dashed border-slate-300 dark:border-slate-700">
              <CalendarDays size={38} className="mx-auto text-slate-400 dark:text-slate-600 mb-3" />
              <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200">
                No events have been posted yet.
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Use the form or a Quick Template on the left to publish an event to {society} residents.
              </p>
            </Card>
          ) : (
            <div className="space-y-4">
              {filteredEvents.map((item) => {
                const eventRegs = registrations.filter((r) => r.eventId === item.id);
                const count = eventRegs.length;
                const cap = Number(item.capacity) || 0;
                const fillPct = cap > 0 ? Math.min(100, Math.round((count / cap) * 100)) : 0;
                const isFull = cap > 0 && count >= cap;
                const endMs = new Date(item.endDate || item.date).getTime();
                const startMs = new Date(item.date).getTime();
                const isPast = endMs < now;
                const isLive = startMs <= now && endMs >= now;
                const url = googleCalendarUrl(item);

                return (
                  <article
                    key={item.id}
                    className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm hover:shadow-md transition-all dark:border-slate-800 dark:bg-[#0D1524] space-y-4"
                  >
                    {/* Top Row: Badges + Delete */}
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge
                          variant={isPast ? 'default' : isLive ? 'warning' : 'success'}
                        >
                          {isPast ? 'Completed' : isLive ? 'Happening Now' : 'Upcoming'}
                        </Badge>
                        {item.eventTag && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-blue-500/10 text-blue-700 dark:text-blue-400 border border-blue-500/20 px-2.5 py-0.5 text-[11px] font-bold">
                            <Tag size={11} />
                            {item.eventTag}
                          </span>
                        )}
                        {item.important && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30 px-2.5 py-0.5 text-[11px] font-bold">
                            <Sparkles size={11} />
                            Featured
                          </span>
                        )}
                        {isFull && !isPast && (
                          <span className="rounded-full bg-rose-500/15 text-rose-600 dark:text-rose-400 border border-rose-500/30 px-2.5 py-0.5 text-[11px] font-bold">
                            Sold Out
                          </span>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => handleDeleteEvent(item)}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40 dark:hover:text-rose-400 transition-colors"
                        title="Cancel & delete event"
                        aria-label={`Delete ${item.title}`}
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>

                    {/* Title & Description */}
                    <div>
                      <h3 className="text-lg font-extrabold text-slate-900 dark:text-white leading-snug">
                        {item.title}
                      </h3>
                      <p className="mt-1.5 whitespace-pre-wrap break-words text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                        {item.content}
                      </p>
                    </div>

                    {/* Meta Info */}
                    <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs font-medium text-slate-500 dark:text-slate-400">
                      <span className="flex items-center gap-1.5">
                        <CalendarDays size={14} className="text-emerald-500" />
                        {new Date(item.date).toLocaleString([], {
                          dateStyle: 'medium',
                          timeStyle: 'short',
                        })}
                        {item.endDate
                          ? ` – ${new Date(item.endDate).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}`
                          : ''}
                      </span>
                      {item.location && (
                        <span className="flex items-center gap-1.5">
                          <MapPin size={14} className="text-rose-500" />
                          {item.location}
                        </span>
                      )}
                    </div>

                    {/* Seat Capacity Progress Bar */}
                    <div className="rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 p-3 space-y-2">
                      <div className="flex items-center justify-between text-xs font-bold">
                        <span className="flex items-center gap-1.5 text-slate-700 dark:text-slate-300">
                          <Users size={14} className="text-violet-500" />
                          {count}
                          {cap > 0 ? ` / ${cap}` : ''} registered
                        </span>
                        {cap > 0 && (
                          <span className="text-slate-500 dark:text-slate-400">
                            {Math.max(0, cap - count)} seats left ({fillPct}%)
                          </span>
                        )}
                      </div>
                      {cap > 0 && (
                        <div className="h-2 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-300 ${
                              fillPct >= 90
                                ? 'bg-rose-500'
                                : fillPct >= 65
                                ? 'bg-amber-500'
                                : 'bg-emerald-500'
                            }`}
                            style={{ width: `${fillPct}%` }}
                          />
                        </div>
                      )}
                    </div>

                    {/* Card Footer Actions */}
                    <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
                      <button
                        type="button"
                        onClick={() => setSelectedEventAttendees(item)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 px-3 py-1.5 text-xs font-bold text-slate-700 dark:text-slate-200 hover:border-violet-400 hover:text-violet-600 dark:hover:text-violet-400 transition-colors"
                      >
                        <Eye size={14} />
                        <span>View Attendees ({count})</span>
                      </button>

                      {url && (
                        <a
                          href={url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 hover:underline dark:text-emerald-400"
                        >
                          <CalendarPlus size={14} />
                          <span>Add to Google Calendar</span>
                        </a>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* ATTENDEES LIST MODAL */}
      <Modal
        isOpen={Boolean(selectedEventAttendees)}
        onClose={() => setSelectedEventAttendees(null)}
        title={
          selectedEventAttendees
            ? `Registered Residents — ${selectedEventAttendees.title}`
            : 'Registered Residents'
        }
        size="md"
      >
        {selectedEventAttendees && (
          <div className="space-y-4">
            <div className="flex items-center justify-between rounded-xl bg-slate-100 dark:bg-slate-800/80 p-3 text-xs font-semibold text-slate-700 dark:text-slate-300">
              <span>Total RSVPs: {attendeeListForSelected.length}</span>
              {selectedEventAttendees.capacity && (
                <span>Capacity: {selectedEventAttendees.capacity} seats</span>
              )}
            </div>

            {attendeeListForSelected.length === 0 ? (
              <div className="py-8 text-center text-sm text-slate-500 dark:text-slate-400">
                No residents have registered for this event yet.
              </div>
            ) : (
              <div className="divide-y divide-slate-200 dark:divide-slate-800 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
                {attendeeListForSelected.map((reg, idx) => (
                  <div
                    key={`${reg.attendeeId}-${idx}`}
                    className="flex items-center justify-between p-3 bg-white dark:bg-slate-900"
                  >
                    <div>
                      <p className="text-sm font-bold text-slate-900 dark:text-slate-100">
                        {reg.attendeeName || 'Community Resident'}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        ID: {reg.attendeeId}
                      </p>
                    </div>
                    <span className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-2.5 py-0.5 rounded-full">
                      {reg.registeredAt
                        ? new Date(reg.registeredAt).toLocaleDateString([], {
                            month: 'short',
                            day: 'numeric',
                          })
                        : 'Confirmed'}
                    </span>
                  </div>
                ))}
              </div>
            )}

            <div className="flex justify-end pt-2">
              <Button variant="secondary" onClick={() => setSelectedEventAttendees(null)}>
                Close
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
