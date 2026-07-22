import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { Search, Edit2, Trash2, Eye } from 'lucide-react';

const getTodayStr = () => {
  const today = new Date();
  const yyyy = today.getFullYear();
  const mm = String(today.getMonth() + 1).padStart(2, '0');
  const dd = String(today.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
};

const parseEventDates = (dateStr: string) => {
  let start = '';
  let end = '';
  if (dateStr) {
    if (dateStr.includes(' to ')) {
      const parts = dateStr.split(' to ');
      start = parts[0];
      end = parts[1];
    } else {
      start = dateStr;
      end = dateStr;
    }
  }
  return { start, end };
};

const getEventType = (title: string, description: string, highlights: string) => {
  const text = `${title} ${description} ${highlights}`.toLowerCase();
  if (text.includes('bootcamp') || text.includes('workshop') || text.includes('hands-on') || text.includes('hand-on')) {
    return 'Bootcamp & Workshop';
  } else if (text.includes('webinar') || text.includes('seminar') || text.includes('masterclass') || text.includes('talk') || text.includes('career') || text.includes('session') || text.includes('aptitude') || text.includes('kickstart')) {
    return 'Webinar';
  } else {
    return 'Event';
  }
};

export default function EventManager() {
  const inputStyle =
    'w-full border border-[#1E2D4A] rounded-xl px-4 py-3 mb-4 bg-[#050816] text-white placeholder-gray-500 outline-none focus:border-brand-purple focus:ring-2 focus:ring-brand-purple/20 transition-all shadow-inner';

  const selectStyle =
    'w-full border border-[#1E2D4A] rounded-xl px-4 py-3 mb-4 bg-[#050816] text-white outline-none focus:border-brand-purple focus:ring-2 focus:ring-brand-purple/20 transition-all shadow-inner appearance-none bg-no-repeat bg-[url("data:image/svg+xml;charset=US-ASCII,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22292.4%22%20height%3D%22292.4%22%3E%3Cpath%20fill%3D%22%23FFFFFF%22%20d%3D%22M287%2069.4a17.6%2017.6%200%200%200-13-5.4H18.4c-5%200-9.3%201.8-12.9%205.4A17.6%2017.6%200%200%200%200%2082.2c0%205%201.8%209.3%205.4%2012.9l128%20127.9c3.6%203.6%207.8%205.4%2012.8%205.4s9.2-1.8%2012.8-5.4L287%2095c3.5-3.5%205.4-7.8%205.4-12.8%200-5-1.9-9.2-5.5-12.8z%22%2F%3E%3C%2Fsvg%3E")] bg-[length:12px_12px] bg-[position:right_16px_center] pr-10';

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | number | null>(null);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [duration, setDuration] = useState('');
  const [price, setPrice] = useState('');
  const [mode, setMode] = useState('Online');
  const [highlights, setHighlights] = useState('');
  // Optional manual registration status override ('' = auto from dates)
  const [registrationStatus, setRegistrationStatus] = useState('');

  const [events, setEvents] = useState<any[]>([]);

  // Search & Filter
  const [searchQuery, setSearchQuery] = useState('');
  const [filterTime, setFilterTime] = useState('All');
  const [filterCategory, setFilterCategory] = useState('All');
  const [filterMode, setFilterMode] = useState('All');
  const [filterStatus, setFilterStatus] = useState('All');

  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const handleSave = async () => {
    if (!title.trim() || !startDate || !endDate || price === '' || !duration || !mode) {
      showToast('Please fill in all required fields.', 'error');
      return;
    }

    const todayStr = getTodayStr();
    let calculatedCategory = 'past';
    if (todayStr < startDate) {
      calculatedCategory = 'upcoming';
    } else if (todayStr >= startDate && todayStr <= endDate) {
      calculatedCategory = 'current';
    }

    // Auto status from dates — used if admin leaves registrationStatus empty
    let autoStatus = 'Registration Closed';
    if (todayStr < startDate) {
      autoStatus = 'Coming Soon';
    } else if (todayStr >= startDate && todayStr <= endDate) {
      autoStatus = 'Open';
    }

    // Manual override takes priority; empty string = use auto
    const resolvedStatus = registrationStatus || autoStatus;
    const combinedDate = `${startDate} to ${endDate}`;

    const payload = {
      title,
      description,
      category: calculatedCategory,
      mode,
      date: combinedDate,
      duration,
      price: Number(price),
      status: resolvedStatus,
      highlights,
    };

    if (editingId !== null && editingId !== undefined) {
      const { error } = await supabase.from('events').update(payload).eq('id', editingId);
      if (error) {
        showToast(error.message, 'error');
        return;
      }
      showToast('Event updated successfully', 'success');
      await fetchEvents();
    } else {
      const { error } = await supabase.from('events').insert(payload);
      if (error) {
        showToast(error.message, 'error');
        return;
      }
      showToast('Event created successfully', 'success');
    }

    resetForm();
  };

  const resetForm = () => {
    setEditingId(null);
    setTitle('');
    setDescription('');
    setStartDate('');
    setEndDate('');
    setDuration('');
    setPrice('');
    setHighlights('');
    setMode('Online');
    setRegistrationStatus('');
    setShowForm(false);
  };

  const fetchEvents = async () => {
    const { data, error } = await supabase
      .from('events')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      showToast(error.message, 'error');
      return;
    }
    setEvents(data || []);
  };

  useEffect(() => {
    fetchEvents();
    const channel = supabase
      .channel('admin-events-manager')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'events' }, () => {
        fetchEvents();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const handleEdit = (event: any) => {
    setEditingId(event.id);
    setTitle(event.title || '');
    setDescription(event.description || '');
    
    const { start, end } = parseEventDates(event.date);
    setStartDate(start);
    setEndDate(end);

    setDuration(event.duration || '');
    setPrice(event.price?.toString() || '');
    setMode(event.mode || 'Online');
    setHighlights(Array.isArray(event.highlights) ? event.highlights.join(', ') : event.highlights || '');
    // Pre-populate dropdown with the saved status if it's a known manual value;
    // otherwise leave blank so the dropdown shows "Auto (based on dates)"
    const knownStatuses = ['Open', 'Coming Soon', 'Registration Closed'];
    setRegistrationStatus(knownStatuses.includes(event.status) ? event.status : '');
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async (id: number) => {
    const confirmDelete = window.confirm('Are you sure you want to delete this event?');
    if (!confirmDelete) return;
    const { error } = await supabase.from('events').delete().eq('id', id);
    if (error) {
      showToast(error.message, 'error');
      return;
    }
    showToast('Event deleted successfully', 'success');
  };

  const filteredEvents = events.filter((event: any) => {
    const eventType = getEventType(event.title || '', event.description || '', event.highlights || '');
    const matchesSearch = event.title?.toLowerCase().includes(searchQuery.toLowerCase()) || eventType.toLowerCase().includes(searchQuery.toLowerCase());
    
    const { start, end } = parseEventDates(event.date);
    const todayStr = getTodayStr();
    
    let matchesTime = true;
    if (filterTime === 'Upcoming') {
      matchesTime = todayStr <= end;
    } else if (filterTime === 'Past') {
      matchesTime = todayStr > end;
    }

    const matchesCategory = filterCategory === 'All' || eventType === filterCategory;
    const matchesMode = filterMode === 'All' || event.mode === filterMode;
    const matchesStatus = filterStatus === 'All' || event.status === filterStatus;
    
    return matchesSearch && matchesTime && matchesCategory && matchesMode && matchesStatus;
  });

  return (
    <div className="relative">
      {/* Toast Notification */}
      {toast && (
        <div
          className={`fixed top-4 right-4 z-50 px-6 py-3 rounded-xl shadow-lg text-white font-semibold flex items-center gap-2 animate-in slide-in-from-top-2 ${
            toast.type === 'success' ? 'bg-green-600' : 'bg-red-600'
          }`}
        >
          {toast.message}
        </div>
      )}

      <div className="flex items-center justify-between mb-8">
        <h1 className="text-4xl font-bold">Manage Events</h1>
        <button
          onClick={() => {
            resetForm();
            setShowForm(true);
          }}
          className="px-5 py-3 rounded-xl text-white bg-gradient-to-r from-brand-purple to-brand-pink font-semibold shadow-md hover:opacity-90 active:scale-95 transition-all focus:outline-none focus:ring-2 focus:ring-brand-purple focus:ring-offset-2 focus:ring-offset-[#050816]"
        >
          + Add Event
        </button>
      </div>

      {showForm && (
        <div className="max-w-3xl border rounded-3xl p-8 mb-8 bg-[#0D1426] text-white shadow-xl border-[#1A2340]">
          <h2 className="text-2xl font-bold mb-6 text-white">
            {editingId ? 'Edit Event' : 'Add Event'}
          </h2>
          <input
            placeholder="Event Title *"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className={inputStyle}
          />
          <textarea
            placeholder="Description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className={inputStyle}
            rows={3}
          />
          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold mb-1 text-gray-500">Start Date *</label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className={inputStyle}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1 text-gray-500">End Date *</label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className={inputStyle}
              />
            </div>
          </div>
          <input
            placeholder="Duration *"
            value={duration}
            onChange={(e) => setDuration(e.target.value)}
            className={inputStyle}
          />
          
          <div className="mb-4">
            <input
              type="number"
              min="0"
              step="1"
              onKeyDown={(e) => {
                if (['e', 'E', '+', '-'].includes(e.key)) {
                  e.preventDefault();
                }
              }}
              placeholder="Price (0 for Free) *"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              className={inputStyle}
            />
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            <select
              value={mode}
              onChange={(e) => setMode(e.target.value)}
              className={selectStyle}
            >
              <option value="Online">Online</option>
              <option value="Offline">Offline</option>
            </select>
            <textarea
              placeholder="Highlights (Separate using commas)"
              value={highlights}
              onChange={(e) => setHighlights(e.target.value)}
              className={inputStyle}
              rows={2}
            />
          </div>

          {/* Optional Registration Status Override */}
          <div className="mb-2">
            <label className="block text-xs font-semibold mb-1 text-gray-500">
              Registration Status <span className="font-normal text-gray-400">(Optional — leave blank for automatic date-based status)</span>
            </label>
            <select
              value={registrationStatus}
              onChange={(e) => setRegistrationStatus(e.target.value)}
              className={selectStyle}
            >
              <option value="">— Auto (based on dates) —</option>
              <option value="Open">Open Registration</option>
              <option value="Coming Soon">Coming Soon</option>
              <option value="Registration Closed">Registration Closed</option>
            </select>
          </div>
          <div className="flex gap-4">
            <button
              onClick={handleSave}
              className="px-6 py-3 rounded-xl text-white bg-gradient-to-r from-brand-purple to-brand-pink flex-1 font-bold shadow-md hover:opacity-90 active:scale-95 transition-all focus:outline-none focus:ring-2 focus:ring-brand-purple focus:ring-offset-2"
            >
              {editingId ? 'Update Event' : 'Save Event'}
            </button>
            <button
              onClick={resetForm}
              className="px-6 py-3 rounded-xl text-white/70 border border-[#1E2D4A] bg-transparent flex-1 font-bold hover:bg-white/5 active:scale-95 transition-all focus:outline-none focus:ring-2 focus:ring-gray-500 focus:ring-offset-2"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Filters and Search */}
      <div className="mb-6 p-6 border rounded-3xl bg-[#0D1426] border-[#1A2340] shadow-sm">
        <div className="grid md:grid-cols-2 lg:grid-cols-5 gap-4">
          <div className="relative col-span-2 lg:col-span-1">
            <Search className="absolute left-4 top-3.5 text-gray-400" size={18} />
            <input
              type="text"
              placeholder="Search events..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full border border-[#1E2D4A] rounded-xl pl-12 pr-4 py-3 bg-[#050816] text-white placeholder-gray-400 outline-none focus:border-brand-purple focus:ring-2 focus:ring-brand-purple/20 transition-all shadow-inner"
            />
          </div>
          
          <select
            value={filterTime}
            onChange={(e) => setFilterTime(e.target.value)}
            className="w-full border border-[#1E2D4A] rounded-xl px-4 py-3 bg-[#050816] text-white outline-none focus:border-brand-purple focus:ring-2 focus:ring-brand-purple/20 transition-all shadow-inner appearance-none bg-no-repeat bg-[url('data:image/svg+xml;charset=US-ASCII,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22292.4%22%20height%3D%22292.4%22%3E%3Cpath%20fill%3D%22%23FFFFFF%22%20d%3D%22M287%2069.4a17.6%2017.6%200%200%200-13-5.4H18.4c-5%200-9.3%201.8-12.9%205.4A17.6%2017.6%200%200%200%200%2082.2c0%205%201.8%209.3%205.4%2012.9l128%20127.9c3.6%203.6%207.8%205.4%2012.8%205.4s9.2-1.8%2012.8-5.4L287%2095c3.5-3.5%205.4-7.8%205.4-12.8%200-5-1.9-9.2-5.5-12.8z%22%2F%3E%3C%2Fsvg%3E')] bg-[length:12px_12px] bg-[position:right_16px_center] pr-10"
          >
            <option value="All">All Time</option>
            <option value="Upcoming">Upcoming</option>
            <option value="Past">Past</option>
          </select>
          <select
            value={filterCategory}
            onChange={(e) => setFilterCategory(e.target.value)}
            className="w-full border border-[#1E2D4A] rounded-xl px-4 py-3 bg-[#050816] text-white outline-none focus:border-brand-purple focus:ring-2 focus:ring-brand-purple/20 transition-all shadow-inner appearance-none bg-no-repeat bg-[url('data:image/svg+xml;charset=US-ASCII,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22292.4%22%20height%3D%22292.4%22%3E%3Cpath%20fill%3D%22%23FFFFFF%22%20d%3D%22M287%2069.4a17.6%2017.6%200%200%200-13-5.4H18.4c-5%200-9.3%201.8-12.9%205.4A17.6%2017.6%200%200%200%200%2082.2c0%205%201.8%209.3%205.4%2012.9l128%20127.9c3.6%203.6%207.8%205.4%2012.8%205.4s9.2-1.8%2012.8-5.4L287%2095c3.5-3.5%205.4-7.8%205.4-12.8%200-5-1.9-9.2-5.5-12.8z%22%2F%3E%3C%2Fsvg%3E')] bg-[length:12px_12px] bg-[position:right_16px_center] pr-10"
          >
            <option value="All">All Types</option>
            <option value="Webinar">Webinar</option>
            <option value="Bootcamp & Workshop">Bootcamp & Workshop</option>
            <option value="Event">Event</option>
          </select>
          <select
            value={filterMode}
            onChange={(e) => setFilterMode(e.target.value)}
            className="w-full border border-[#1E2D4A] rounded-xl px-4 py-3 bg-[#050816] text-white outline-none focus:border-brand-purple focus:ring-2 focus:ring-brand-purple/20 transition-all shadow-inner appearance-none bg-no-repeat bg-[url('data:image/svg+xml;charset=US-ASCII,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22292.4%22%20height%3D%22292.4%22%3E%3Cpath%20fill%3D%22%23FFFFFF%22%20d%3D%22M287%2069.4a17.6%2017.6%200%200%200-13-5.4H18.4c-5%200-9.3%201.8-12.9%205.4A17.6%2017.6%200%200%200%200%2082.2c0%205%201.8%209.3%205.4%2012.9l128%20127.9c3.6%203.6%207.8%205.4%2012.8%205.4s9.2-1.8%2012.8-5.4L287%2095c3.5-3.5%205.4-7.8%205.4-12.8%200-5-1.9-9.2-5.5-12.8z%22%2F%3E%3C%2Fsvg%3E')] bg-[length:12px_12px] bg-[position:right_16px_center] pr-10"
          >
            <option value="All">All Modes</option>
            <option value="Online">Online</option>
            <option value="Offline">Offline</option>
          </select>
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="w-full border border-[#1E2D4A] rounded-xl px-4 py-3 bg-[#050816] text-white outline-none focus:border-brand-purple focus:ring-2 focus:ring-brand-purple/20 transition-all shadow-inner appearance-none bg-no-repeat bg-[url('data:image/svg+xml;charset=US-ASCII,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22292.4%22%20height%3D%22292.4%22%3E%3Cpath%20fill%3D%22%23FFFFFF%22%20d%3D%22M287%2069.4a17.6%2017.6%200%200%200-13-5.4H18.4c-5%200-9.3%201.8-12.9%205.4A17.6%2017.6%200%200%200%200%2082.2c0%205%201.8%209.3%205.4%2012.9l128%20127.9c3.6%203.6%207.8%205.4%2012.8%205.4s9.2-1.8%2012.8-5.4L287%2095c3.5-3.5%205.4-7.8%205.4-12.8%200-5-1.9-9.2-5.5-12.8z%22%2F%3E%3C%2Fsvg%3E')] bg-[length:12px_12px] bg-[position:right_16px_center] pr-10"
          >
            <option value="All">All Statuses</option>
            <option value="Open">Open Registration</option>
            <option value="Registration Closed">Closed</option>
          </select>
        </div>
      </div>

      {/* Events List */}
      <div className="space-y-4">
        {filteredEvents.map((event: any) => (
          <div
            key={event.id}
            className="border border-[#1A2340] rounded-3xl p-5 flex flex-col md:flex-row items-start md:items-center justify-between bg-[#0D1426] gap-5 hover:border-[#1E2D4A] transition-colors shadow-sm"
          >
            <div className="flex items-center gap-5 flex-1">
              <div>
                <h3 className="text-xl font-bold text-white">{event.title}</h3>
                <div className="flex flex-wrap gap-2 text-sm mt-3 text-white/70">
                  <span className="px-2.5 py-1 bg-[#1A2340] border border-[#1E2D4A] rounded-lg font-medium">
                    {getEventType(event.title, event.description, event.highlights)}
                  </span>
                  <span className="px-2.5 py-1 bg-[#1A2340] border border-[#1E2D4A] rounded-lg">
                    {event.date}
                  </span>
                  <span className="px-2.5 py-1 bg-[#1A2340] border border-[#1E2D4A] rounded-lg">
                    {event.mode}
                  </span>
                  <span className="px-2.5 py-1 bg-green-500/10 text-green-400 border border-green-500/20 rounded-lg font-semibold">
                    {Number(event.price) === 0 ? 'Free' : `₹${event.price}`}
                  </span>
                  <span
                    className={`px-2.5 py-1 rounded-lg font-medium border ${
                      event.status === 'Open'
                        ? 'bg-blue-500/10 text-blue-400 border-blue-500/20'
                        : event.status === 'Coming Soon'
                        ? 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20'
                        : 'bg-red-500/10 text-red-400 border-red-500/20'
                    }`}
                  >
                    {event.status}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex gap-3 self-end md:self-auto shrink-0 mt-4 md:mt-0">
              <a
                href="/events"
                target="_blank"
                rel="noreferrer"
                className="p-3 rounded-xl border border-[#1A2340] text-white/60 hover:text-white hover:bg-[#1E2D4A] transition-all focus:outline-none focus:ring-2 focus:ring-white/20"
                title="Preview"
              >
                <Eye size={18} />
              </a>
              <button
                onClick={() => handleEdit(event)}
                className="p-3 rounded-xl border border-[#1A2340] text-blue-400 hover:text-blue-300 hover:bg-blue-500/10 hover:border-blue-500/30 transition-all focus:outline-none focus:ring-2 focus:ring-blue-500/50"
                title="Edit"
              >
                <Edit2 size={18} />
              </button>
              <button
                onClick={() => handleDelete(event.id)}
                className="p-3 rounded-xl border border-red-500/20 text-red-400 bg-red-500/10 hover:bg-red-500/20 hover:text-red-300 transition-all focus:outline-none focus:ring-2 focus:ring-red-500/50"
                title="Delete"
              >
                <Trash2 size={18} />
              </button>
            </div>
          </div>
        ))}

        {filteredEvents.length === 0 && (
          <div className="text-center py-16 border border-[#1A2340] rounded-3xl bg-[#0D1426] text-white/50 shadow-sm">
            No events found matching your criteria.
          </div>
        )}
      </div>
    </div>
  );
}
