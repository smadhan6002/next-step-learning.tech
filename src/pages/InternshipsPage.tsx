import { useEffect, useState } from 'react';
import { Calendar, ArrowRight, CheckCircle2 } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import RegistrationModal from '../components/RegistrationModal';
import { NavLink } from 'react-router-dom';
import { useReveal } from '../hooks/useReveal';
import { supabase } from '../lib/supabase';
import { Internship } from '../components/admin/internships/types';

export default function InternshipsPage() {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const [modalInternship, setModalInternship] = useState<any | null>(null);

  const [internships, setInternships] = useState<Internship[]>([]);
  const [loading, setLoading] = useState(true);
  // ROOT CAUSE FIX: Track a render key so useReveal re-runs after async data arrives.
  // Without this, the IntersectionObserver runs once on mount (empty DOM), and the
  // .reveal elements injected after the fetch complete are never observed — staying
  // at opacity: 0 forever even though the data is present.
  const [revealKey, setRevealKey] = useState(0);

  // Pass both theme AND revealKey so the hook re-fires after data loads.
  useReveal(theme + revealKey);

  useEffect(() => {
    const fetchInternships = async () => {
      console.log('[InternshipsPage] Fetching internships from Supabase...');

      // Relational query: fetch every internship and its child plans in one request.
      // No .eq() status filter here — all internships (Open, Closed, Coming Soon)
      // are shown on the frontend; the status only disables the "Apply Now" button.
      const { data, error } = await supabase
        .from('internships')
        .select('*, internship_plans(*)')
        .order('created_at', { ascending: false });

      // LOG REQUIREMENT: print both data and error so we can diagnose RLS/network issues
      console.log('[InternshipsPage] Supabase response → data:', data);
      console.log('[InternshipsPage] Supabase response → error:', error);

      if (error) {
        // Surface the full Supabase error object
        console.error('[InternshipsPage] Full Supabase error object:', JSON.stringify(error, null, 2));
      }

      if (!error && data) {
        // Sort each internship's plans by plan_order before storing
        const formattedData = (data as Internship[]).map(internship => {
          if (internship.internship_plans && internship.internship_plans.length > 0) {
            internship.internship_plans.sort((a, b) => a.plan_order - b.plan_order);
          }
          return internship;
        });

        console.log('[InternshipsPage] Setting', formattedData.length, 'internships into state.');
        setInternships(formattedData);

        // ROOT CAUSE FIX: bump revealKey so useReveal re-initialises the
        // IntersectionObserver now that the real DOM nodes exist.
        setRevealKey(k => k + 1);
      }

      setLoading(false);
    };

    fetchInternships();
  }, []);

  const textPrimary = isDark ? 'text-white' : 'text-dark-bg';
  const textMuted = isDark ? 'text-white/50' : 'text-dark-bg/50';
  const textFaint = isDark ? 'text-white/25' : 'text-dark-bg/25';

  // Group all internships (regardless of status) by internship_type for display.
  const groupedInternships = internships.reduce((acc, internship) => {
    const type = internship.internship_type || 'Other';
    if (!acc[type]) acc[type] = [];
    acc[type].push(internship);
    return acc;
  }, {} as Record<string, Internship[]>);

  return (
    <div className={`min-h-screen pt-32 pb-24 ${isDark ? 'bg-dark-bg' : 'bg-[#FAFAFA]'}`}>
      {modalInternship && (
        <RegistrationModal type="internship" item={modalInternship} onClose={() => setModalInternship(null)} />
      )}

      <div className="max-w-7xl mx-auto px-6 lg:px-12">

        {/* ── Header ── */}
        <div className="mb-16 text-center lg:text-left reveal">
          <div className={`text-xs font-semibold tracking-widest uppercase mb-4 ${textFaint}`}>
            NextStep Learning — Internships
          </div>
          <h1 className={`text-[clamp(2.3rem,5vw,4.8rem)] font-display font-black leading-none mb-4 ${textPrimary}`}>
            Real Experience.<br />
            <span className="gradient-text">
              Real Growth
            </span>
          </h1>
          <p className={`max-w-xl mx-auto lg:mx-0 text-base lg:text-lg leading-relaxed ${textMuted}`}>
            Choose the format and duration that fits your goals. Start building real projects today.
          </p>
        </div>

        {loading ? (
          <div className={`text-center py-20 ${textMuted} font-semibold text-lg`}>Loading Internships...</div>
        ) : internships.length === 0 ? (
          <div className={`text-center py-20 ${textMuted} font-semibold text-lg`}>No Internships Found</div>
        ) : (
          <div className="space-y-32">
            {Object.keys(groupedInternships).map((category, idx) => {
              const categoryInternships = groupedInternships[category];

              return (
                // Note: do NOT put reveal on this outer div if the observer
                // won't re-run after async data loads; that was the original bug.
                // With the revealKey fix, this is now safe to animate.
                <div key={idx} className="reveal">

                  {/* Category Header */}
                  <div className="mb-12 text-center flex flex-col items-center">
                    <div className="inline-flex px-3 py-1.5 rounded-full bg-brand-purple/10 text-brand-purple text-xs font-bold tracking-widest uppercase mb-4">
                      {category}
                    </div>
                    <h2 className={`text-3xl md:text-5xl font-display font-black mb-4 ${textPrimary}`}>
                      {category} Programs
                    </h2>
                  </div>

                  {/* Internships Blocks */}
                  <div className="space-y-20">
                    {categoryInternships.map((internship) => {
                      const plans = internship.internship_plans || [];

                      return (
                        <div key={internship.id} className={`overflow-hidden rounded-[2rem] border shadow-2xl ${isDark ? 'bg-dark-card border-dark-border' : 'bg-white border-light-border'}`}>

                          {/* Banner with Image */}
                          <div className="relative h-64 sm:h-80 w-full shrink-0">
                            <img
                              src={internship.image || 'https://images.pexels.com/photos/3184291/pexels-photo-3184291.jpeg?auto=compress&cs=tinysrgb&w=900'}
                              alt={internship.title}
                              className="w-full h-full object-cover opacity-70"
                            />
                            <div className={`absolute inset-0 bg-gradient-to-t ${isDark ? 'from-dark-card via-dark-card/60' : 'from-white via-white/60'} to-transparent`} />

                            <div className="absolute bottom-8 left-8 right-8">
                              <h3 className={`text-3xl sm:text-5xl font-display font-black leading-tight mb-2 ${textPrimary}`}>
                                {internship.title}
                              </h3>
                              <p className={`font-semibold text-base sm:text-lg max-w-3xl ${textPrimary}`}>
                                {internship.subtitle}
                              </p>
                            </div>
                          </div>

                          <div className="p-8 sm:p-12">
                            <div className="max-w-4xl mb-12">
                              <p className={`leading-relaxed whitespace-pre-line text-lg ${textMuted}`}>
                                {internship.description}
                              </p>
                            </div>

                            <h4 className={`text-2xl font-bold mb-8 ${textPrimary}`}>Available Plans</h4>

                            {/* Plans Grid — falls back gracefully if no plans exist yet */}
                            {plans.length === 0 ? (
                              <p className={`text-sm italic ${textMuted}`}>No plans configured for this internship yet.</p>
                            ) : (
                              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                                {plans.map((plan) => {
                                  // features is a comma-separated string in the DB
                                  const features = plan.features
                                    ? plan.features.split(',').map(f => f.trim()).filter(Boolean)
                                    : [];

                                  return (
                                    <div
                                      key={plan.id}
                                      className={`flex flex-col p-8 rounded-3xl border transition-all duration-300 hover:-translate-y-1 ${isDark ? 'bg-dark-bg border-white/5 hover:border-brand-purple/50 shadow-xl' : 'bg-gray-50 border-light-border hover:border-brand-purple/30 shadow-lg'}`}
                                    >
                                      {/* Pricing & Duration */}
                                      <div className="mb-6 border-b pb-6 border-opacity-10" style={{ borderColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)' }}>
                                        <div className="inline-block px-2 py-1 bg-[#111] border border-white/10 rounded mb-3 text-xs font-bold text-white uppercase tracking-wider">
                                          {plan.duration_name}
                                        </div>

                                        <div className="flex items-end gap-2 mb-1">
                                          <span className={`text-3xl font-black ${textPrimary}`}>
                                            {plan.individual_price === 0 ? 'Free' : `₹${plan.individual_price}`}
                                          </span>
                                          <span className={`text-sm font-semibold mb-1 ${textMuted}`}>/ individual</span>
                                        </div>

                                        {plan.team_price && plan.team_size && (
                                          <div className="flex items-end gap-2 mt-2">
                                            <span className="text-xl font-bold text-brand-purple">
                                              ₹{plan.team_price}
                                            </span>
                                            <span className={`text-xs font-medium mb-1 ${textMuted}`}>
                                              / {plan.team_size}
                                            </span>
                                          </div>
                                        )}
                                      </div>

                                      {/* Features */}
                                      <div className="flex-1 mb-8">
                                        <h5 className={`text-xs font-bold uppercase tracking-widest mb-4 ${textPrimary}`}>Highlights</h5>
                                        {features.length > 0 ? (
                                          <div className="space-y-3">
                                            {features.map((feature, fIdx) => (
                                              <div key={fIdx} className={`flex items-start gap-3 text-sm ${textMuted}`}>
                                                <CheckCircle2 size={16} className="text-brand-pink shrink-0 mt-0.5" />
                                                <span className="leading-relaxed">{feature}</span>
                                              </div>
                                            ))}
                                          </div>
                                        ) : (
                                          <p className="text-sm italic text-gray-500">No specific highlights listed.</p>
                                        )}
                                      </div>

                                      {/* Action Button — disabled state driven by internship.status */}
                                      <button
                                        onClick={() => setModalInternship({
                                          id: internship.id,
                                          plan_id: plan.id,
                                          title: internship.title,
                                          duration: plan.duration_name,
                                          price: plan.individual_price,
                                          team_price: plan.team_price,
                                          team_size: plan.team_size,
                                          domains: internship.domains
                                        })}
                                        disabled={internship.status === 'Closed'}
                                        className={`w-full py-4 rounded-xl font-bold text-sm transition-all duration-300 flex items-center justify-center gap-2 ${
                                          internship.status === 'Closed'
                                            ? 'bg-gray-500/20 text-gray-400 cursor-not-allowed'
                                            : 'bg-gradient-to-r from-brand-purple to-brand-pink text-white hover:opacity-90 hover:scale-[1.02] active:scale-[0.98] shadow-lg shadow-brand-purple/20 hover:shadow-brand-purple/30 border-0'
                                        }`}
                                      >
                                        {internship.status === 'Closed' ? 'Registration Closed' : internship.status === 'Coming Soon' ? 'Coming Soon' : 'Apply Now'}
                                      </button>
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* ── Info Banner ── */}
        <div
          className={`mt-24 p-8 lg:p-10 rounded-3xl border flex flex-col md:flex-row items-start md:items-center justify-between gap-6 reveal ${isDark ? 'bg-dark-card border-dark-border' : 'bg-white border-light-border shadow-sm'}`}
        >
          <div>
            <Calendar className="mb-3 text-brand-purple" size={22} />
            <h3 className={`text-lg font-display font-bold mb-1 ${textPrimary}`}>Flexible Start Dates</h3>
            <p className={`text-sm max-w-md ${textMuted}`}>
              All programs have rolling enrollment. Register today and we'll onboard you at the next available cohort.
            </p>
          </div>
          <NavLink
            to="/contact"
            className="flex-shrink-0 inline-flex items-center gap-2 text-sm font-semibold text-brand-purple hover:text-brand-pink transition-colors"
          >
            Contact us for details
            <ArrowRight size={14} />
          </NavLink>
        </div>

      </div>
    </div>
  );
}
