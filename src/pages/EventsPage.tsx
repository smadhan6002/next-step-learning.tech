import { useEffect, useState } from 'react';
import {
  Calendar,
  Clock,
  ArrowUpRight,
  CheckCircle2,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import RegistrationModal from '../components/RegistrationModal';
import { supabase } from '../lib/supabase';
import { useNavigate } from 'react-router-dom';
import { useReveal } from '../hooks/useReveal';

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

export default function EventsPage() {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const navigate = useNavigate();
  useReveal(theme);

  const [events, setEvents] = useState<any[]>([]);
  const [modal, setModal] = useState<any>(null);
  const [currentSlide, setCurrentSlide] = useState(0);

  const fetchEvents = async () => {
    const { data, error } = await supabase
      .from('events')
      .select('*')
      .order('date', { ascending: true });

    if (error) {
      console.log(error);
      return;
    }
    setEvents(data || []);
  };

  useEffect(() => {
    fetchEvents();

    const channel = supabase
      .channel('public:events')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'events' },
        () => {
          fetchEvents();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const textPrimary = isDark ? 'text-white' : 'text-dark-bg';
  const textMuted = isDark ? 'text-white/50' : 'text-dark-bg/50';

  const todayStr = getTodayStr();

  // Determine effective status for an event.
  // Admin-set statuses (Open / Coming Soon / Registration Closed) are respected as-is.
  // Legacy / unrecognised values fall back to date-based logic.
  const getEffectiveStatus = (event: any) => {
    const manualStatuses = ['Open', 'Coming Soon', 'Registration Closed'];
    if (manualStatuses.includes(event.status)) return event.status;
    // Fallback for legacy events ('Event Concluded', null, etc.)
    const { start, end } = parseEventDates(event.date);
    if (todayStr < start) return 'Coming Soon';
    if (todayStr >= start && todayStr <= end) return 'Open';
    return 'Event Concluded'; // auto-past — never overrides a manual status
  };

  // Find all CURRENT (Open) events for the Featured section
  const currentEvents = events.filter((e) => getEffectiveStatus(e) === 'Open');

  // Sort CURRENT events by nearest start date
  currentEvents.sort((a, b) => {
    const datesA = parseEventDates(a.date);
    const datesB = parseEventDates(b.date);
    return datesA.start.localeCompare(datesB.start);
  });

  useEffect(() => {
    if (currentSlide >= currentEvents.length) {
      setCurrentSlide(0);
    }
  }, [currentEvents.length, currentSlide]);

  const getSectionEvents = (type: string) => {
    const filtered = events.filter((e) => getEventType(e.title, e.description, e.highlights) === type);
    
    const current  = filtered.filter((e) => getEffectiveStatus(e) === 'Open');
    const upcoming = filtered.filter((e) => getEffectiveStatus(e) === 'Coming Soon');
    // past = manually closed OR auto-concluded
    const past = filtered.filter((e) => {
      const s = getEffectiveStatus(e);
      return s === 'Registration Closed' || s === 'Event Concluded';
    });

    // Sort current ascending
    current.sort((a, b) => {
      const datesA = parseEventDates(a.date);
      const datesB = parseEventDates(b.date);
      return datesA.start.localeCompare(datesB.start);
    });
    // Sort upcoming ascending
    upcoming.sort((a, b) => {
      const datesA = parseEventDates(a.date);
      const datesB = parseEventDates(b.date);
      return datesA.start.localeCompare(datesB.start);
    });
    // Sort past descending
    past.sort((a, b) => {
      const datesA = parseEventDates(a.date);
      const datesB = parseEventDates(b.date);
      return datesB.start.localeCompare(datesA.start);
    });

    return { current, upcoming, past };
  };

  const webinars = getSectionEvents('Webinar');
  const bootcamps = getSectionEvents('Bootcamp & Workshop');
  const generalEvents = getSectionEvents('Event');

  return (
    <div className={`min-h-screen pt-32 pb-24 ${isDark ? 'bg-dark-bg' : 'bg-light-bg'}`}>
      {modal && (
        <RegistrationModal
          type="event"
          itemName={modal.name}
          price={modal.price}
          onClose={() => setModal(null)}
        />
      )}

      {/* 1. FEATURED CURRENT EVENT (Top Priority, Above Hero Banner) */}
      {currentEvents.length > 0 && (
        <div className="max-w-7xl mx-auto px-6 lg:px-12 mb-16">
          <div className={`relative rounded-3xl overflow-hidden border shadow-xl transition-colors ${
            isDark
              ? 'border-brand-purple/30 bg-[#0D1426]/80 backdrop-blur-md shadow-[0_0_50px_rgba(139,92,246,0.15)]'
              : 'border-brand-purple/20 bg-white shadow-[0_8px_40px_rgba(106,50,255,0.08)]'
          }`}>
            
            {/* Subtle gradient top-border accent for light mode */}
            {!isDark && (
              <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-brand-purple via-brand-pink to-brand-orange rounded-t-3xl" />
            )}

            {/* Live Indicator Badge */}
            <div className={`absolute top-6 right-6 z-10 flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-bold tracking-widest uppercase ${
              isDark
                ? 'bg-green-500/10 border border-green-500/20 text-green-400 shadow-[0_0_15px_rgba(34,197,94,0.2)]'
                : 'bg-green-50 border border-green-200 text-green-700 shadow-sm'
            }`}>
              <span className="relative flex h-2.5 w-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                <span className={`relative inline-flex rounded-full h-2.5 w-2.5 ${isDark ? 'bg-green-500' : 'bg-green-500'}`}></span>
              </span>
              Active Event
            </div>

            {/* Slider Content */}
            <div className="p-8 lg:p-12">
              <div className="grid lg:grid-cols-12 gap-8 lg:gap-12 items-center">
                
                {/* Left side info */}
                <div className="lg:col-span-7 space-y-6">
                  <span className="text-xs font-bold tracking-widest uppercase text-brand-purple">
                    {getEventType(
                      currentEvents[currentSlide].title,
                      currentEvents[currentSlide].description,
                      currentEvents[currentSlide].highlights
                    )}
                  </span>
                  
                  <h2 className={`text-3xl sm:text-4xl lg:text-5xl font-display font-black leading-tight ${
                    isDark ? 'text-white' : 'text-[#111827]'
                  }`}>
                    {currentEvents[currentSlide].title}
                  </h2>
                  
                  <p className={`text-base leading-relaxed ${
                    isDark ? 'text-white/60' : 'text-[#4B5563]'
                  }`}>
                    {currentEvents[currentSlide].description}
                  </p>

                  <div className={`flex flex-wrap gap-5 text-sm ${
                    isDark ? 'text-white/50' : 'text-[#6B7280]'
                  }`}>
                    <div className="flex items-center gap-2">
                      <Clock size={16} className="text-brand-pink" />
                      {currentEvents[currentSlide].duration}
                    </div>
                    <div className="flex items-center gap-2">
                      <Calendar size={16} className="text-brand-purple" />
                      {currentEvents[currentSlide].date}
                    </div>
                    <div className="flex items-center gap-2">
                      💻 {currentEvents[currentSlide].mode}
                    </div>
                    <div className={`flex items-center gap-2 font-semibold ${
                      isDark ? 'text-brand-pink' : 'text-brand-purple'
                    }`}>
                      {Number(currentEvents[currentSlide].price) === 0 ? 'FREE' : `₹${currentEvents[currentSlide].price}`}
                    </div>
                  </div>

                  <div className="pt-4 flex flex-wrap gap-4 items-center">
                    <button
                      onClick={() => {
                        const event = currentEvents[currentSlide];
                        const price = Number(event.price);
                        if (event.status === 'Open') {
                          if (price > 0) {
                            navigate('/payment', {
                              state: {
                                type: 'event',
                                itemName: `Event — ${event.title}`,
                                price: price,
                                eventDetails: event
                              }
                            });
                          } else {
                            setModal({ name: `Event — ${event.title}`, price: 0, eventId: event.id });
                          }
                        }
                      }}
                      disabled={currentEvents[currentSlide].status !== 'Open'}
                      className={`inline-flex items-center gap-2 px-8 py-4 rounded-2xl text-sm font-bold text-white transition-all hover:scale-105 active:scale-95 shadow-lg ${
                        currentEvents[currentSlide].status === 'Open'
                          ? 'bg-gradient-to-r from-brand-purple via-brand-pink to-brand-orange hover:shadow-brand-purple/40'
                          : isDark
                            ? 'bg-brand-purple/10 text-brand-purple border border-brand-purple/20 cursor-not-allowed'
                            : 'bg-gray-100 text-gray-400 border border-gray-200 cursor-not-allowed'
                      }`}
                    >
                      {currentEvents[currentSlide].status === 'Open' ? 'Register Now'
                        : currentEvents[currentSlide].status === 'Coming Soon' ? 'Coming Soon'
                        : 'Registration Closed'}
                      {currentEvents[currentSlide].status === 'Open' && <ArrowUpRight size={16} />}
                    </button>

                    {/* Next/Prev Navigation */}
                    {currentEvents.length > 1 && (
                      <div className="flex items-center gap-3 ml-auto lg:ml-0">
                        <button
                          onClick={() => setCurrentSlide((prev) => (prev === 0 ? currentEvents.length - 1 : prev - 1))}
                          className={`p-3 rounded-xl border transition-all ${
                            isDark
                              ? 'border-white/10 hover:border-white/20 bg-white/5 hover:bg-white/10 text-white'
                              : 'border-gray-200 hover:border-brand-purple/30 bg-gray-50 hover:bg-brand-purple/5 text-gray-600 hover:text-brand-purple'
                          }`}
                        >
                          <ChevronLeft size={18} />
                        </button>
                        <span className={`text-xs font-semibold ${isDark ? 'text-white/50' : 'text-[#6B7280]'}`}>
                          {currentSlide + 1} / {currentEvents.length}
                        </span>
                        <button
                          onClick={() => setCurrentSlide((prev) => (prev === currentEvents.length - 1 ? 0 : prev + 1))}
                          className={`p-3 rounded-xl border transition-all ${
                            isDark
                              ? 'border-white/10 hover:border-white/20 bg-white/5 hover:bg-white/10 text-white'
                              : 'border-gray-200 hover:border-brand-purple/30 bg-gray-50 hover:bg-brand-purple/5 text-gray-600 hover:text-brand-purple'
                          }`}
                        >
                          <ChevronRight size={18} />
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {/* Right side highlights */}
                <div className={`lg:col-span-5 border-t lg:border-t-0 lg:border-l pt-6 lg:pt-0 lg:pl-12 space-y-4 ${
                  isDark ? 'border-white/10' : 'border-gray-100'
                }`}>
                  <h4 className={`text-xs font-bold uppercase tracking-wider ${
                    isDark ? 'text-white/40' : 'text-[#9CA3AF]'
                  }`}>Highlights</h4>
                  <ul className="space-y-3">
                    {(Array.isArray(currentEvents[currentSlide].highlights)
                      ? currentEvents[currentSlide].highlights
                      : String(currentEvents[currentSlide].highlights || '').split(',')
                    ).map((h: string) => (
                      <li key={h} className="flex items-start gap-3">
                        <CheckCircle2 size={16} className={`flex-shrink-0 mt-0.5 ${isDark ? 'text-green-400' : 'text-green-500'}`} />
                        <span className={`text-sm leading-relaxed ${
                          isDark ? 'text-white/60' : 'text-[#4B5563]'
                        }`}>{h.trim()}</span>
                      </li>
                    ))}
                  </ul>
                </div>

              </div>
            </div>
            
            {/* Background ambient orbs */}
            <div className={`absolute -bottom-20 -left-20 w-80 h-80 rounded-full blur-[100px] pointer-events-none ${
              isDark ? 'bg-brand-purple/10' : 'bg-brand-purple/5'
            }`} />
            <div className={`absolute -top-20 -right-20 w-80 h-80 rounded-full blur-[100px] pointer-events-none ${
              isDark ? 'bg-brand-pink/10' : 'bg-brand-pink/5'
            }`} />
          </div>
        </div>
      )}


      <div className="max-w-7xl mx-auto px-6 lg:px-12">
        {/* 2. Hero Banner / Header */}
        <div className="mb-16 reveal">
          <div className={`text-xs font-semibold tracking-widest uppercase mb-4 ${isDark ? 'text-white/25' : 'text-dark-bg/25'}`}>
            NextStep Learning — Events
          </div>
          <h1 className={`text-[clamp(2.3rem,5vw,4.8rem)] font-display font-black leading-none mb-4 ${textPrimary}`}>
            Beyond Courses.<br />
            <span className="gradient-text">Experience Learning.</span>
          </h1>
          <p className={`max-w-lg text-base lg:text-lg leading-relaxed ${textMuted}`}>
            Webinars and bootcamps designed to help you learn faster, build confidence and stay industry-ready.
          </p>
        </div>

        {/* 3. Industry Webinars Section */}
        {(webinars.current.length > 0 || webinars.upcoming.length > 0 || webinars.past.length > 0) && (
          <div className="mb-20">
            <SectionBanner
              isDark={isDark}
              textPrimary={textPrimary}
              textMuted={textMuted}
              title="Industry Webinars"
              subtitle="Interactive live sessions designed to expose students to industry trends, emerging technologies, career opportunities and real-world insights directly from experienced professionals and domain experts."
              image="https://images.pexels.com/photos/7688460/pexels-photo-7688460.jpeg?auto=compress&cs=tinysrgb&w=900"
              gradient="from-brand-purple to-brand-pink"
            />
            
            <div className="space-y-12">
              {webinars.current.length > 0 && (
                <div>
                  <h3 className={`text-2xl font-display font-black mb-6 ${textPrimary}`}>Current Webinars</h3>
                  <div className="grid md:grid-cols-2 gap-6">
                    {webinars.current.map((event: any) => (
                      <EventCard
                        key={event.id}
                        event={event}
                        isDark={isDark}
                        textPrimary={textPrimary}
                        textMuted={textMuted}
                        setModal={setModal}
                        navigate={navigate}
                      />
                    ))}
                  </div>
                </div>
              )}

              {webinars.upcoming.length > 0 && (
                <div>
                  <h3 className={`text-2xl font-display font-black mb-6 ${textPrimary}`}>Upcoming Webinars</h3>
                  <div className="grid md:grid-cols-2 gap-6">
                    {webinars.upcoming.map((event: any) => (
                      <EventCard
                        key={event.id}
                        event={event}
                        isDark={isDark}
                        textPrimary={textPrimary}
                        textMuted={textMuted}
                        setModal={setModal}
                        navigate={navigate}
                      />
                    ))}
                  </div>
                </div>
              )}

              {webinars.past.length > 0 && (
                <div>
                  <h3 className={`text-2xl font-display font-black mb-6 ${textPrimary}`}>Past Webinars</h3>
                  <div className="grid md:grid-cols-2 gap-6">
                    {webinars.past.map((event: any) => (
                      <EventCard
                        key={event.id}
                        event={event}
                        isDark={isDark}
                        textPrimary={textPrimary}
                        textMuted={textMuted}
                        setModal={setModal}
                        navigate={navigate}
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* 4. Bootcamps & Workshops Section */}
        {(bootcamps.current.length > 0 || bootcamps.upcoming.length > 0 || bootcamps.past.length > 0) && (
          <div className="mb-20">
            <SectionBanner
              isDark={isDark}
              textPrimary={textPrimary}
              textMuted={textMuted}
              title="Hands-on Bootcamps & Workshops"
              subtitle="Intensive practical sessions focused on hands-on learning, collaboration, problem-solving and project development to strengthen technical and industry-ready skills."
              image="https://images.pexels.com/photos/3861969/pexels-photo-3861969.jpeg?auto=compress&cs=tinysrgb&w=900"
              gradient="from-brand-pink to-brand-orange"
            />
            
            <div className="space-y-12">
              {bootcamps.current.length > 0 && (
                <div>
                  <h3 className={`text-2xl font-display font-black mb-6 ${textPrimary}`}>Current Bootcamps & Workshops</h3>
                  <div className="grid md:grid-cols-2 gap-6">
                    {bootcamps.current.map((event: any) => (
                      <EventCard
                        key={event.id}
                        event={event}
                        isDark={isDark}
                        textPrimary={textPrimary}
                        textMuted={textMuted}
                        setModal={setModal}
                        navigate={navigate}
                      />
                    ))}
                  </div>
                </div>
              )}

              {bootcamps.upcoming.length > 0 && (
                <div>
                  <h3 className={`text-2xl font-display font-black mb-6 ${textPrimary}`}>Upcoming Bootcamps & Workshops</h3>
                  <div className="grid md:grid-cols-2 gap-6">
                    {bootcamps.upcoming.map((event: any) => (
                      <EventCard
                        key={event.id}
                        event={event}
                        isDark={isDark}
                        textPrimary={textPrimary}
                        textMuted={textMuted}
                        setModal={setModal}
                        navigate={navigate}
                      />
                    ))}
                  </div>
                </div>
              )}

              {bootcamps.past.length > 0 && (
                <div>
                  <h3 className={`text-2xl font-display font-black mb-6 ${textPrimary}`}>Past Bootcamps & Workshops</h3>
                  <div className="grid md:grid-cols-2 gap-6">
                    {bootcamps.past.map((event: any) => (
                      <EventCard
                        key={event.id}
                        event={event}
                        isDark={isDark}
                        textPrimary={textPrimary}
                        textMuted={textMuted}
                        setModal={setModal}
                        navigate={navigate}
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* 5. General Events Section */}
        {(generalEvents.current.length > 0 || generalEvents.upcoming.length > 0 || generalEvents.past.length > 0) && (
          <div className="mb-20">
            <SectionBanner
              isDark={isDark}
              textPrimary={textPrimary}
              textMuted={textMuted}
              title="Events"
              subtitle="Special events, specialized masterclasses, and interactive sessions designed to keep you ahead of the curve."
              image="https://images.pexels.com/photos/974314/pexels-photo-974314.jpeg?auto=compress&cs=tinysrgb&w=900"
              gradient="from-brand-purple to-brand-orange"
            />
            
            <div className="space-y-12">
              {generalEvents.current.length > 0 && (
                <div>
                  <h3 className={`text-2xl font-display font-black mb-6 ${textPrimary}`}>Current Events</h3>
                  <div className="grid md:grid-cols-2 gap-6">
                    {generalEvents.current.map((event: any) => (
                      <EventCard
                        key={event.id}
                        event={event}
                        isDark={isDark}
                        textPrimary={textPrimary}
                        textMuted={textMuted}
                        setModal={setModal}
                        navigate={navigate}
                      />
                    ))}
                  </div>
                </div>
              )}

              {generalEvents.upcoming.length > 0 && (
                <div>
                  <h3 className={`text-2xl font-display font-black mb-6 ${textPrimary}`}>Upcoming Events</h3>
                  <div className="grid md:grid-cols-2 gap-6">
                    {generalEvents.upcoming.map((event: any) => (
                      <EventCard
                        key={event.id}
                        event={event}
                        isDark={isDark}
                        textPrimary={textPrimary}
                        textMuted={textMuted}
                        setModal={setModal}
                        navigate={navigate}
                      />
                    ))}
                  </div>
                </div>
              )}

              {generalEvents.past.length > 0 && (
                <div>
                  <h3 className={`text-2xl font-display font-black mb-6 ${textPrimary}`}>Past Events</h3>
                  <div className="grid md:grid-cols-2 gap-6">
                    {generalEvents.past.map((event: any) => (
                      <EventCard
                        key={event.id}
                        event={event}
                        isDark={isDark}
                        textPrimary={textPrimary}
                        textMuted={textMuted}
                        setModal={setModal}
                        navigate={navigate}
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function SectionBanner({ isDark, title, subtitle, image, gradient, textPrimary, textMuted }: any) {
  return (
    <div className={`rounded-3xl border overflow-hidden mb-8 ${isDark ? 'bg-dark-card border-dark-border' : 'bg-white border-light-border'}`}>
      <div className="flex flex-col lg:flex-row">
        <div className="relative lg:w-2/5 h-52 overflow-hidden">
          <img src={image} alt={title} className="w-full h-full object-cover" />
          <div className={`absolute inset-0 bg-gradient-to-br ${gradient} opacity-60`} />
        </div>
        <div className="lg:w-3/5 p-8 flex flex-col justify-center">
          <h2 className={`text-3xl font-display font-black mb-3 ${textPrimary}`}>{title}</h2>
          <p className={`text-sm ${textMuted}`}>{subtitle}</p>
        </div>
      </div>
    </div>
  );
}

function EventCard({ event, isDark, textPrimary, textMuted, setModal, navigate }: any) {
  const todayStr = getTodayStr();

  // Resolve effective status with correct priority:
  // 1. Known manual status saved by admin (Open / Coming Soon / Registration Closed) → use as-is
  // 2. Legacy / unrecognised status → fall back to date-based logic
  //    Date-based results: 'Coming Soon', 'Open', or 'Event Concluded' (only auto-past gets this label)
  const manualStatuses = ['Open', 'Coming Soon', 'Registration Closed'];
  let effectiveStatus: string;

  if (manualStatuses.includes(event.status)) {
    // Admin explicitly set a status — respect it regardless of dates
    effectiveStatus = event.status;
  } else {
    // Auto-calculate from dates (legacy events or unrecognised values)
    const { start, end } = parseEventDates(event.date);
    if (todayStr < start) effectiveStatus = 'Coming Soon';
    else if (todayStr >= start && todayStr <= end) effectiveStatus = 'Open';
    else effectiveStatus = 'Event Concluded'; // auto-past only
  }

  const isOpen      = effectiveStatus === 'Open';
  const isConcluded = effectiveStatus === 'Event Concluded';
  const isComing    = effectiveStatus === 'Coming Soon';

  return (
    <div className={`rounded-3xl border p-7 ${isDark ? 'bg-dark-card border-dark-border' : 'bg-white border-light-border shadow-sm'}`}>
      <h3 className={`text-2xl font-display font-black mb-4 ${textPrimary}`}>
        {event.title}
      </h3>
      <p className={`text-sm mb-6 ${textMuted}`}>{event.description}</p>
      
      <div className={`flex flex-wrap gap-5 text-xs mb-6 ${textMuted}`}>
        <div><Clock size={12} className="inline mr-1" />{event.duration}</div>
        <div><Calendar size={12} className="inline mr-1" />{event.date}</div>
        <div>💻 {event.mode}</div>
        <div>{Number(event.price) === 0 ? 'FREE' : `₹${event.price}`}</div>
      </div>
      
      <ul className="space-y-2 mb-6">
        {(Array.isArray(event.highlights)
          ? event.highlights
          : String(event.highlights || '').split(',')
        ).map((h: string) => (
          <li key={h} className="flex items-center gap-2">
            <CheckCircle2 size={13} className="text-brand-purple" />
            <span className={`text-xs ${textMuted}`}>{h.trim()}</span>
          </li>
        ))}
      </ul>
      
      <button
        onClick={() => {
          if (isOpen) {
            const price = Number(event.price);
            if (price > 0) {
              navigate('/payment', {
                state: {
                  type: 'event',
                  itemName: `Event — ${event.title}`,
                  price: price,
                  eventDetails: event
                }
              });
            } else {
              setModal({ name: `Event — ${event.title}`, price: 0, eventId: event.id });
            }
          }
        }}
        disabled={!isOpen}
        className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all ${
          isOpen
            ? 'bg-gradient-to-r from-brand-pink to-brand-orange text-white hover:opacity-90'
            : 'bg-brand-purple/10 text-brand-purple border border-brand-purple cursor-not-allowed'
        }`}
      >
        {isOpen ? 'Register'
          : isComing ? 'Coming Soon'
          : isConcluded ? 'Event Concluded'
          : 'Registration Closed'}
        {isOpen && <ArrowUpRight size={12} />}
      </button>
    </div>
  );
}
