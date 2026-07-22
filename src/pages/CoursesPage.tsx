import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Calendar,
  Clock,
  ArrowUpRight,
  CheckCircle2,
  Star,
  Zap,
  Lock,
  Loader2
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import RegistrationModal from '../components/RegistrationModal';
import { supabase } from '../lib/supabase';
import { useReveal } from '../hooks/useReveal';

// Status priority: Open = 0, Coming Soon = 1, Closed = 2
const getStatusPriority = (status: string) => {
  if (status === 'Open') return 0;
  if (status === 'Coming Soon') return 1;
  return 2;
};

export default function CoursesPage() {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  // useReveal only handles static hero/header elements — NOT dynamic course grids
  useReveal(theme);

  const navigate = useNavigate();
  const [courses, setCourses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState<any>(null);

  useEffect(() => {
    fetchCourses();
  }, []); // ← ONLY runs on mount, never on theme change

  const fetchCourses = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('courses')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      console.log(error);
    } else {
      setCourses(data || []);
    }
    setLoading(false);
  };

  // Sort by status priority — pure derivation, no side effects
  const sortedCourses = [...courses].sort(
    (a, b) => getStatusPriority(a.status) - getStatusPriority(b.status)
  );

  const openCourses     = sortedCourses.filter(c => c.status === 'Open');
  const upcomingCourses = sortedCourses.filter(c => c.status === 'Coming Soon');
  const closedCourses   = sortedCourses.filter(c => c.status === 'Registration Closed');
  const featuredCourse  = openCourses[0] || null;

  const textPrimary = isDark ? 'text-white' : 'text-dark-bg';
  const textMuted   = isDark ? 'text-white/50' : 'text-dark-bg/50';
  const cardBg      = isDark ? 'bg-dark-card border-dark-border' : 'bg-white border-light-border';

  const handleRegister = (course: any) => {
    if (course.status !== 'Open') return;
    const price = Number(course.price);
    if (price > 0) {
      navigate('/payment', {
        state: { type: 'course', itemName: course.title, price, eventDetails: course }
      });
    } else {
      setModal({ name: course.title, price: 0, courseId: course.id });
    }
  };

  // ─── Course Card — defined OUTSIDE render so it doesn't re-mount on every render ───
  // Note: no `reveal` class here — these elements are created after async fetch,
  // so IntersectionObserver has already fired by then. They use a CSS fade-in instead.
  const CourseCard = ({ course }: { course: any }) => (
    <div className={`rounded-3xl overflow-hidden border course-card-appear ${cardBg}`}>
      <div className="relative h-48 overflow-hidden">
        <img
          src={course.image || 'https://images.pexels.com/photos/1181675/pexels-photo-1181675.jpeg?auto=compress&cs=tinysrgb&w=800'}
          alt={course.title}
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-br from-brand-purple to-brand-pink opacity-40" />
      </div>

      <div className="p-7">
        <h3 className={`text-2xl font-display font-black mb-4 ${textPrimary}`}>
          {course.title}
        </h3>
        <p className={`text-sm mb-6 ${textMuted}`}>{course.description}</p>

        <div className={`flex flex-wrap gap-5 text-xs mb-6 ${textMuted}`}>
          <div><Clock size={12} className="inline mr-1" />{course.duration}</div>
          <div><Calendar size={12} className="inline mr-1" />{course.date}</div>
          <div>💻 {course.mode}</div>
          <div>{Number(course.price) === 0 ? 'FREE' : `₹${course.price}`}</div>
        </div>

        <ul className="space-y-2 mb-6">
          {(Array.isArray(course.highlights)
            ? course.highlights
            : String(course.highlights || '').split(',')
          ).map((h: string) => (
            <li key={h} className="flex items-center gap-2">
              <CheckCircle2 size={13} className="text-brand-purple" />
              <span className={`text-xs ${textMuted}`}>{h.trim()}</span>
            </li>
          ))}
        </ul>

        <button
          onClick={() => handleRegister(course)}
          disabled={course.status !== 'Open'}
          className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all ${
            course.status === 'Open'
              ? 'bg-gradient-to-r from-brand-pink to-brand-orange text-white hover:opacity-90'
              : course.status === 'Coming Soon'
              ? 'bg-gradient-to-r from-brand-purple to-brand-pink text-white cursor-not-allowed opacity-70'
              : 'bg-brand-purple/10 text-brand-purple border border-brand-purple cursor-not-allowed'
          }`}
        >
          {course.status === 'Open'
            ? 'Register'
            : course.status === 'Coming Soon'
            ? 'Coming Soon'
            : 'Registration Closed'}
          {course.status === 'Open' && <ArrowUpRight size={12} />}
        </button>
      </div>
    </div>
  );

  const SectionHeading = ({
    icon, label, accent, count
  }: {
    icon: React.ReactNode; label: string; accent: string; count: number;
  }) => (
    <div className="flex items-center gap-3 mb-6">
      <div className={`p-2 rounded-xl ${accent}`}>{icon}</div>
      <div>
        <h2 className={`text-2xl font-display font-black ${textPrimary}`}>{label}</h2>
        <p className={`text-xs ${textMuted}`}>{count} course{count !== 1 ? 's' : ''}</p>
      </div>
      <div className={`flex-1 h-px ml-4 ${isDark ? 'bg-white/10' : 'bg-dark-bg/10'}`} />
    </div>
  );

  return (
    <div className={`min-h-screen pt-32 pb-24 ${isDark ? 'bg-dark-bg' : 'bg-light-bg'}`}>
      {modal && (
        <RegistrationModal
          type="course"
          itemName={modal.name}
          price={modal.price}
          onClose={() => setModal(null)}
        />
      )}

      <div className="max-w-7xl mx-auto px-6 lg:px-12">

        {/* ─── Page Header — uses reveal (static, renders immediately) ─── */}
        <div className="mb-16 reveal">
          <div className={`text-xs font-semibold tracking-widest uppercase mb-4 ${isDark ? 'text-white/25' : 'text-dark-bg/25'}`}>
            NextStep Learning — Courses
          </div>
          <h1 className={`text-[clamp(2.3rem,5vw,4.8rem)] font-display font-black leading-none mb-4 ${textPrimary}`}>
            Build Skills That<br />
            <span className="gradient-text">Actually Matter</span>
          </h1>
          <p className={`max-w-lg text-base lg:text-lg leading-relaxed ${textMuted}`}>
            Industry-aligned programs built around doing, not just watching.
          </p>
        </div>

        {/* ─── LOADING STATE ─── */}
        {loading && (
          <div className="flex flex-col items-center justify-center py-32 gap-4">
            <Loader2 size={36} className="text-brand-purple animate-spin" />
            <p className={`text-sm font-medium ${textMuted}`}>Loading courses…</p>
          </div>
        )}

        {/* ─── COURSES CONTENT — only render after fetch completes ─── */}
        {!loading && (
          <>
            {/* FEATURED ACTIVE COURSE BANNER */}
            {featuredCourse && (
              <div className="mb-16 course-card-appear">
                <div className="flex items-center gap-2 mb-4">
                  <Star size={14} className="text-brand-pink fill-brand-pink" />
                  <span className="text-xs font-bold uppercase tracking-widest text-brand-pink">
                    Featured Course
                  </span>
                </div>

                <div className={`rounded-3xl border overflow-hidden relative ${isDark ? 'border-brand-purple/30 bg-dark-card' : 'border-brand-purple/20 bg-white'}`}>
                  <div className="absolute inset-0 bg-gradient-to-br from-brand-purple/10 via-transparent to-brand-pink/10 pointer-events-none" />

                  <div className="flex flex-col lg:flex-row relative z-10">
                    <div className="relative lg:w-2/5 h-64 lg:h-auto overflow-hidden shrink-0">
                      <img
                        src={featuredCourse.image || 'https://images.pexels.com/photos/1181244/pexels-photo-1181244.jpeg?auto=compress&cs=tinysrgb&w=900'}
                        alt={featuredCourse.title}
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute inset-0 bg-gradient-to-br from-brand-purple to-brand-pink opacity-50" />
                      <div className="absolute top-4 left-4">
                        <span className="px-3 py-1.5 rounded-full text-xs font-bold bg-green-500 text-white flex items-center gap-1.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                          Open Registration
                        </span>
                      </div>
                    </div>

                    <div className="lg:w-3/5 p-8 lg:p-12 flex flex-col justify-center">
                      <h2 className={`text-3xl lg:text-4xl font-display font-black mb-3 ${textPrimary}`}>
                        {featuredCourse.title}
                      </h2>
                      <p className={`text-sm leading-7 mb-6 max-w-lg ${textMuted}`}>
                        {featuredCourse.description}
                      </p>

                      <div className="flex flex-wrap gap-4 mb-8">
                        <div className={`flex items-center gap-2 text-sm ${textMuted}`}>
                          <Clock size={15} className="text-brand-purple" />
                          {featuredCourse.duration}
                        </div>
                        {featuredCourse.date && (
                          <div className={`flex items-center gap-2 text-sm ${textMuted}`}>
                            <Calendar size={15} className="text-brand-purple" />
                            {featuredCourse.date}
                          </div>
                        )}
                        <div className={`flex items-center gap-2 text-sm font-bold ${isDark ? 'text-brand-pink' : 'text-brand-purple'}`}>
                          {Number(featuredCourse.price) === 0
                            ? '🎉 FREE'
                            : `₹${Number(featuredCourse.price).toLocaleString('en-IN')}`}
                        </div>
                        <div className={`flex items-center gap-2 text-sm ${textMuted}`}>
                          💻 {featuredCourse.mode}
                        </div>
                      </div>

                      <button
                        onClick={() => handleRegister(featuredCourse)}
                        className="inline-flex items-center gap-2 px-8 py-4 rounded-2xl bg-gradient-to-r from-brand-purple to-brand-pink text-white font-bold text-sm shadow-lg hover:opacity-90 hover:scale-[1.02] active:scale-95 transition-all w-fit"
                      >
                        Register Now <ArrowUpRight size={16} />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* OPEN FOR REGISTRATION */}
            {openCourses.length > 0 && (
              <div className="mb-16">
                <SectionHeading
                  icon={<Zap size={18} className="text-green-400" />}
                  label="Open for Registration"
                  accent="bg-green-500/10"
                  count={openCourses.length}
                />
                <div className="grid md:grid-cols-2 gap-6">
                  {openCourses.map(course => (
                    <CourseCard key={course.id} course={course} />
                  ))}
                </div>
              </div>
            )}

            {/* UPCOMING COURSES */}
            {upcomingCourses.length > 0 && (
              <div className="mb-16">
                <SectionHeading
                  icon={<Star size={18} className="text-brand-purple" />}
                  label="Upcoming Courses"
                  accent="bg-brand-purple/10"
                  count={upcomingCourses.length}
                />
                <div className="grid md:grid-cols-2 gap-6">
                  {upcomingCourses.map(course => (
                    <CourseCard key={course.id} course={course} />
                  ))}
                </div>
              </div>
            )}

            {/* REGISTRATION CLOSED */}
            {closedCourses.length > 0 && (
              <div className="mb-16">
                <SectionHeading
                  icon={<Lock size={18} className="text-white/40" />}
                  label="Registration Closed"
                  accent={isDark ? 'bg-white/5' : 'bg-dark-bg/5'}
                  count={closedCourses.length}
                />
                <div className="grid md:grid-cols-2 gap-6">
                  {closedCourses.map(course => (
                    <div key={course.id} className="opacity-70">
                      <CourseCard course={course} />
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* EMPTY STATE */}
            {courses.length === 0 && (
              <div className={`text-center py-24 rounded-3xl border ${isDark ? 'border-dark-border bg-dark-card text-white/40' : 'border-light-border bg-white text-dark-bg/40'}`}>
                <p className="text-lg font-semibold">No courses available yet.</p>
                <p className="text-sm mt-1">Check back soon!</p>
              </div>
            )}
          </>
        )}

      </div>
    </div>
  );
}