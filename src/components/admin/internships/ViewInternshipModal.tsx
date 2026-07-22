import { useEffect } from 'react';
import { X, CheckCircle2 } from 'lucide-react';
import { Internship } from './types';

interface ViewInternshipModalProps {
  isOpen: boolean;
  internship: Internship | null;
  onClose: () => void;
}

export default function ViewInternshipModal({ isOpen, internship, onClose }: ViewInternshipModalProps) {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    if (isOpen) {
      window.addEventListener('keydown', handleKeyDown);
      document.body.style.overflow = 'hidden';
    }
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = 'unset';
    };
  }, [isOpen, onClose]);

  if (!isOpen || !internship) return null;
  
  const plans = internship.internship_plans || [];

  return (
    <div 
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div 
        className="w-full max-w-6xl bg-[#0D1426] sm:rounded-[2rem] rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh] animate-in zoom-in-95 duration-200 relative border border-white/10"
        onClick={e => e.stopPropagation()}
      >
        <button 
          onClick={onClose}
          className="absolute top-4 right-4 z-10 p-2 bg-black/40 hover:bg-black/60 text-white rounded-full backdrop-blur-md transition-colors"
        >
          <X size={20} />
        </button>

        <div className="flex-1 overflow-y-auto custom-scrollbar">
          {/* Hero Banner */}
          <div className="relative h-64 sm:h-80 w-full shrink-0">
            <img 
              src={internship.image || 'https://images.pexels.com/photos/3184291/pexels-photo-3184291.jpeg?auto=compress&cs=tinysrgb&w=900'} 
              alt={internship.title} 
              className="w-full h-full object-cover opacity-70"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0D1426] via-[#0D1426]/60 to-transparent" />
            
            <div className="absolute bottom-8 left-8 right-8">
              <div className="inline-flex px-3 py-1.5 rounded-full bg-brand-purple/20 border border-brand-purple/30 text-brand-pink text-xs font-bold uppercase tracking-widest mb-4">
                {internship.internship_type}
              </div>
              <h2 className="text-3xl sm:text-5xl font-black text-white leading-tight mb-2 font-display">
                {internship.title}
              </h2>
              <p className="text-white/80 font-medium text-base sm:text-lg max-w-3xl">
                {internship.subtitle}
              </p>
            </div>
          </div>

          <div className="p-8 sm:p-12">
            <div className="max-w-4xl mb-12">
              <p className="text-white/80 leading-relaxed whitespace-pre-line text-lg">
                {internship.description}
              </p>
            </div>

            <h3 className="text-2xl font-bold text-white mb-6">Available Plans</h3>
            
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {plans.map((plan) => {
                const features = plan.features 
                  ? plan.features.split(',').map(f => f.trim()).filter(Boolean)
                  : [];
                  
                return (
                  <div 
                    key={plan.id} 
                    className="flex flex-col p-8 rounded-3xl border transition-all duration-300 hover:-translate-y-1 bg-[#111827] border-white/10 hover:border-brand-purple/50 shadow-xl"
                  >
                    {/* Pricing & Duration */}
                    <div className="mb-6 border-b pb-6 border-white/10">
                      <div className="inline-block px-2 py-1 bg-[#050816] border border-white/10 rounded mb-3 text-xs font-bold text-white uppercase tracking-wider">
                        {plan.duration_name}
                      </div>
                      
                      <div className="flex items-end gap-2 mb-1">
                        <span className="text-3xl font-black text-white">
                          {plan.individual_price === 0 ? 'Free' : `₹${plan.individual_price}`}
                        </span>
                        <span className="text-sm font-semibold mb-1 text-white/50">/ individual</span>
                      </div>
                      
                      {plan.team_price && plan.team_size && (
                        <div className="flex items-end gap-2 mt-2">
                          <span className="text-xl font-bold text-brand-purple">
                            ₹{plan.team_price}
                          </span>
                          <span className="text-xs font-medium mb-1 text-white/50">
                            / {plan.team_size}
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Features */}
                    <div className="flex-1 mb-8">
                      <h4 className="text-xs font-bold uppercase tracking-widest mb-4 text-white">Highlights</h4>
                      {features.length > 0 ? (
                        <div className="space-y-3">
                          {features.map((feature, fIdx) => (
                            <div key={fIdx} className="flex items-start gap-3 text-sm text-white/60">
                              <CheckCircle2 size={16} className="text-brand-pink shrink-0 mt-0.5" />
                              <span className="leading-relaxed">{feature}</span>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-sm italic text-gray-500">No specific highlights listed.</p>
                      )}
                    </div>

                    {/* Action Button */}
                    <button
                      disabled={internship.status === 'Closed'}
                      className={`w-full py-4 rounded-xl font-bold text-sm transition-all flex items-center justify-center gap-2 ${
                        internship.status === 'Closed' 
                          ? 'bg-gray-500/20 text-gray-400 cursor-not-allowed' 
                          : 'bg-white text-black hover:bg-gray-200 shadow-lg'
                      }`}
                    >
                      {internship.status === 'Closed' ? 'Registration Closed' : internship.status === 'Coming Soon' ? 'Coming Soon' : 'Apply Now'}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
