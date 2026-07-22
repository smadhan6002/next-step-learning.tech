import { useState, useEffect } from 'react';
import { useTheme } from '../context/ThemeContext';
import { X, CheckCircle, ChevronDown, Loader2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { sendRegistrationMail } from '../lib/email';
import TeamMemberForm, { TeamMemberData } from './TeamMemberForm';

type ModalType = 'course' | 'internship' | 'event';

interface RegistrationModalProps {
  type: ModalType;
  itemName?: string;
  item?: any;
  price?: number;
  eventId?: number;
  onClose: () => void;
}

interface Field {
  id: string;
  label: string;
  type: string;
  placeholder?: string;
  options?: string[];
  required?: boolean;
}

const courseFields: Field[] = [
  { id: 'full_name', label: 'Full Name', type: 'text', placeholder: 'Your full name', required: true },
  { id: 'email', label: 'Email Address', type: 'email', placeholder: 'you@example.com', required: true },
  { id: 'phone', label: 'Phone Number', type: 'tel', placeholder: '+91 XXXXX XXXXX', required: true },
  { id: 'college_name', label: 'College', type: 'text', placeholder: 'Your college', required: true },
  { id: 'department', label: 'Department', type: 'text', placeholder: 'e.g. Computer Science', required: true },
  { id: 'year', label: 'Year of Study', type: 'select', options: ['1st Year','2nd Year','3rd Year','4th Year','5th Year'], required: true },
];

const getInternshipFields = (domainsString?: string): Field[] => {
  const domains = domainsString ? domainsString.split(',').map(d => d.trim()).filter(Boolean) : ['General'];
  return [
    { id: 'full_name', label: 'Applicant Name', type: 'text', placeholder: 'Your full name', required: true },
    { id: 'email', label: 'Email Address', type: 'email', placeholder: 'you@example.com', required: true },
    { id: 'mobile', label: 'Mobile Number', type: 'tel', placeholder: '+91 XXXXX XXXXX', required: true },
    { id: 'college_name', label: 'College Name', type: 'text', placeholder: 'Your college', required: true },
    { id: 'department', label: 'Department', type: 'text', placeholder: 'e.g. Computer Science', required: true },
    { id: 'year', label: 'Year of Study', type: 'select', options: ['1st Year','2nd Year','3rd Year','4th Year','5th Year'], required: true },
    { id: 'preferred_domain', label: 'Preferred Domain', type: 'select', options: domains, required: true },
    { id: 'preferred_mode', label: 'Preferred Mode', type: 'select', options: ['Online', 'Offline', 'Hybrid'], required: true },
    { id: 'notes', label: 'Additional Notes (Optional)', type: 'textarea', placeholder: 'Any questions or notes?', required: false },
  ];
};

export default function RegistrationModal({ type, itemName, item, price = 0, eventId, onClose }: RegistrationModalProps) {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  
  const isInternship = type === 'internship';
  const fields = type === 'course' ? courseFields : isInternship ? getInternshipFields(item?.domains) : courseFields;
  const nameOfItem = item ? item.title : itemName || '';
  
  const hasIndividual = item?.price !== undefined && item?.price !== null && item?.price !== '';
  const hasTeam = item?.team_price && item?.team_size && item?.team_size !== 'Individual';
  const rawTeamSizeStr = item?.team_size || '';
  const parsedTeamSize = parseInt(rawTeamSizeStr.replace(/\D/g, ''), 10) || 0;
  
  const [participationType, setParticipationType] = useState<'Individual' | 'Team'>(hasIndividual ? 'Individual' : 'Team');
  const [teamMembers, setTeamMembers] = useState<TeamMemberData[]>([]);
  const [teamErrors, setTeamErrors] = useState<Record<string, string>[]>([]);
  const [isParticipationDropdownOpen, setIsParticipationDropdownOpen] = useState(false);

  const [formData, setFormData] = useState<Record<string, string>>({});
  const [success, setSuccess] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);

  useEffect(() => {
    if (participationType === 'Team' && parsedTeamSize > 1) {
      const numExtraMembers = parsedTeamSize - 1;
      setTeamMembers(Array.from({ length: numExtraMembers }).map(() => ({
        full_name: '',
        email: '',
        phone: '',
        college_name: '',
        department: '',
        year: ''
      })));
      setTeamErrors(Array.from({ length: numExtraMembers }).map(() => ({})));
    } else {
      setTeamMembers([]);
      setTeamErrors([]);
    }
  }, [participationType, parsedTeamSize]);

  const handleTeamMemberChange = (index: number, data: TeamMemberData) => {
    const updated = [...teamMembers];
    updated[index] = data;
    setTeamMembers(updated);
    
    const updatedErrors = [...teamErrors];
    updatedErrors[index] = {};
    setTeamErrors(updatedErrors);
  };

  const handleSubmit = async () => {
    // Validation
    const missingFields = fields.filter(f => f.required && !formData[f.id]);
    if (missingFields.length > 0) {
      setError('Please fill in all required fields');
      return;
    }
    
    if (isInternship && !formData.preferred_domain) {
      setError('Please select a Preferred Domain');
      return;
    }
    
    const phoneField = isInternship ? 'mobile' : 'phone';
    if (formData[phoneField] && formData[phoneField].length !== 10) {
      setError('Mobile number must be exactly 10 digits');
      return;
    }

    if (isInternship && participationType === 'Team') {
      if (!formData.team_name?.trim()) {
        setError('Team Name is required for team registrations');
        return;
      }
      
      let hasTeamError = false;
      const newTeamErrors = teamMembers.map(member => {
        const errs: Record<string, string> = {};
        if (!member.full_name) errs.full_name = 'Required';
        if (!member.email) errs.email = 'Required';
        if (!member.phone) errs.phone = 'Required';
        if (member.phone && member.phone.length !== 10) errs.phone = '10 digits required';
        if (!member.college_name) errs.college_name = 'Required';
        if (!member.department) errs.department = 'Required';
        if (!member.year) errs.year = 'Required';
        
        if (Object.keys(errs).length > 0) hasTeamError = true;
        return errs;
      });
      
      if (hasTeamError) {
        setTeamErrors(newTeamErrors);
        setError('Please fill in all team member details');
        return;
      }
    }
    
    // Internship direct submission
    if (isInternship) {
      setLoading(true);
      setError('');
      try {
        const payload = {
          full_name: formData.full_name,
          email: formData.email,
          mobile: formData.mobile,
          college_name: formData.college_name,
          department: formData.department,
          year: formData.year,
          domain: formData.preferred_domain,
          internship_id: item ? item.id : null,
          internship_plan_id: item ? item.plan_id : null,
          internship_name: nameOfItem,
          internship_title: nameOfItem,
          team_size: item?.team_size || 'Individual',
          preferred_mode: formData.preferred_mode,
          notes: formData.notes || '',
          registration_date: new Date().toISOString(),
          participation_type: participationType,
          team_name: participationType === 'Team' ? formData.team_name : null,
          team_members: participationType === 'Team' ? teamMembers : [],
          payment_status: 'pending'
        };
        
        console.log('[RegistrationModal] Inserting internship registration with payload:', payload);

        // 1. Save to Database
        const { data: insertedData, error: insertError } = await supabase
          .from('internship_registrations')
          .insert(payload)
          .select('id')
          .single();
          
        if (insertError) throw insertError;
        
        let finalPrice = 0;
        if (participationType === 'Team') finalPrice = Number(item?.team_price) || 0;
        else finalPrice = Number(item?.individual_price || item?.price) || 0;

        // Send email immediately after DB insert (only for free registrations)
        let emailSent = true;
        if (finalPrice === 0) {
          try {
            await sendRegistrationMail({
              type: 'internship',
              registrationId: insertedData.id,
              price: finalPrice,
              ...payload
            });
          } catch (emailErr) {
            console.error("Failed to send initial registration email:", emailErr);
            emailSent = false;
          }
        }

        if (finalPrice > 0) {
          onClose();
          navigate('/payment', {
            state: {
              itemName: nameOfItem,
              type: 'internship',
              price: finalPrice,
              participantType: participationType,
              registrationId: insertedData.id,
              formData: { ...payload, phone: payload.mobile }
            }
          });
        } else {
          if (emailSent) {
            setSuccessMsg('Registration submitted successfully.');
          } else {
            setSuccessMsg('Registration saved successfully but email notification could not be sent.');
          }
          setSuccess(true);
        }
      } catch (err: any) {
        console.error(err);
        setError(err.message || 'Registration failed');
      } finally {
        setLoading(false);
      }
      return;
    }
    
    // Events / Courses direct submission if price == 0
    if ((type === 'event' || type === 'course') && price === 0) {
      setLoading(true);
      setError('');
      try {
        const table = type === 'event' ? 'webinar_registrations' : 'course_registrations';
        const payload = {
          [type === 'event' ? 'webinar_name' : 'course_name']: nameOfItem.replace('Event — ', ''),
          full_name: formData.full_name,
          email: formData.email,
          phone: formData.phone,
          college_name: formData.college_name,
          department: formData.department,
          year: formData.year,
          registration_date: new Date().toISOString()
        };
        
        const { data: insertedData, error: insertError } = await supabase
          .from(table)
          .insert(payload)
          .select('id')
          .single();
        if (insertError) throw insertError;
        
        // Send email immediately after successful DB insert
        try {
          await sendRegistrationMail({
            type,
            registrationId: insertedData?.id,
            programName: nameOfItem.replace(/^(Event|Course)\s*—\s*/i, ''),
            itemName: nameOfItem,
            full_name: formData.full_name,
            email: formData.email,
            phone: formData.phone,
            college_name: formData.college_name,
            department: formData.department,
            year: formData.year,
            participation_type: 'Individual',
            price: '0',
            payment_status: 'pending',
          });
        } catch (emailErr) {
          console.error('Failed to send registration email:', emailErr);
        }
        
        if (type === 'event' && eventId) {
          const { data: evData } = await supabase.from('events').select('available_seats').eq('id', eventId).single();
          if (evData && evData.available_seats && evData.available_seats > 0) {
            await supabase.from('events').update({ available_seats: evData.available_seats - 1 }).eq('id', eventId);
          }
        }
        
        setSuccessMsg('Registration Successful! We will contact you soon.');
        setSuccess(true);
      } catch (err: any) {
        console.error(err);
        setError(err.message || 'Registration failed');
      } finally {
        setLoading(false);
      }
      return;
    }

    // Redirect to Payment for non-internship paid registrations
    onClose();
    navigate('/payment', {
      state: {
        type,
        itemName: nameOfItem,
        formData,
        price,
        eventId
      }
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" />
      <div className={`relative w-full max-w-xl rounded-2xl border p-6 max-h-[90vh] overflow-y-auto ${isDark ? 'bg-dark-card border-dark-border' : 'bg-white border-light-border'}`} onClick={e => e.stopPropagation()}>
        <button onClick={onClose} className={`absolute top-4 right-4 p-1.5 rounded-lg transition-all ${isDark ? 'hover:bg-white/10 text-white/50 hover:text-white' : 'hover:bg-dark-bg/10 text-dark-bg/50 hover:text-dark-bg'}`}>
          <X size={18} />
        </button>

        {success ? (
          <div className="text-center py-8">
            <div className="flex justify-center mb-4">
              <CheckCircle className="text-green-400" size={48} />
            </div>
            <h3 className={`text-xl font-display font-bold mb-2 ${isDark ? 'text-white' : 'text-dark-bg'}`}>
              Thank You!
            </h3>
            <p className={`text-sm mb-6 ${isDark ? 'text-white/80' : 'text-dark-bg/80'}`}>
              {successMsg}
            </p>
            <button onClick={onClose} className="px-6 py-2.5 bg-gradient-to-r from-brand-purple to-brand-pink text-white rounded-xl text-sm font-semibold">
              Close
            </button>
          </div>
        ) : (
          <>
            <div className="mb-6">
              <div className="inline-flex px-3 py-1 rounded-full text-xs font-semibold bg-brand-purple/10 text-brand-purple mb-3">
                {type === 'course' ? 'Course Registration' : type === 'internship' ? 'Internship Application' : 'Event Registration'}
              </div>
              <h3 className={`text-xl font-display font-bold ${isDark ? 'text-white' : 'text-dark-bg'}`}>{nameOfItem}</h3>
              {isInternship && item?.duration && (
                <p className={`text-sm mt-1 ${isDark ? 'text-white/60' : 'text-dark-bg/60'}`}>Duration: {item.duration}</p>
              )}
            </div>

            {error && (
              <div className="mb-4 p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm">
                {error}
              </div>
            )}

            <form onSubmit={e => e.preventDefault()} className="space-y-4">
              {isInternship && (hasIndividual && hasTeam) && (
                <div>
                  <label className={`block text-xs font-semibold mb-1.5 ${isDark ? 'text-white/60' : 'text-dark-bg/60'}`}>
                    Participation Type <span className="text-brand-pink">*</span>
                  </label>
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => setIsParticipationDropdownOpen(!isParticipationDropdownOpen)}
                      className={`w-full px-4 py-2.5 rounded-xl border text-sm flex items-center justify-between transition-all duration-300 focus:border-brand-purple focus:ring-2 focus:ring-brand-purple/20 ${isDark ? 'bg-dark-bg border-dark-border text-white' : 'bg-light-muted border-light-border text-dark-bg'}`}
                    >
                      <span>{participationType === 'Individual' ? 'Individual' : `Team of ${parsedTeamSize}`}</span>
                      <ChevronDown size={18} className={`transition-transform ${isParticipationDropdownOpen ? 'rotate-180' : ''}`} />
                    </button>
                    {isParticipationDropdownOpen && (
                      <div className={`absolute z-20 mt-2 w-full rounded-xl border shadow-2xl ${isDark ? 'bg-dark-card border-dark-border' : 'bg-white border-light-border'}`}>
                        <button
                          type="button"
                          onClick={() => { setParticipationType('Individual'); setIsParticipationDropdownOpen(false); }}
                          className={`w-full px-4 py-3 text-left text-sm transition-colors ${isDark ? 'hover:bg-brand-purple/20 text-white' : 'hover:bg-brand-purple/10 text-dark-bg'}`}
                        >
                          Individual
                        </button>
                        <button
                          type="button"
                          onClick={() => { setParticipationType('Team'); setIsParticipationDropdownOpen(false); }}
                          className={`w-full px-4 py-3 text-left text-sm transition-colors ${isDark ? 'hover:bg-brand-purple/20 text-white' : 'hover:bg-brand-purple/10 text-dark-bg'}`}
                        >
                          Team of {parsedTeamSize}
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {isInternship && participationType === 'Team' && (
                <div>
                  <label className={`block text-xs font-semibold mb-1.5 ${isDark ? 'text-white/60' : 'text-dark-bg/60'}`}>
                    Team Name <span className="text-brand-pink">*</span>
                  </label>
                  <input
                    type="text"
                    placeholder="Enter your team name"
                    value={formData.team_name || ''}
                    onChange={e => setFormData(d => ({ ...d, team_name: e.target.value }))}
                    className={`w-full px-4 py-2.5 rounded-xl border text-sm outline-none transition-all duration-300 focus:border-brand-purple focus:ring-2 focus:ring-brand-purple/20 ${isDark ? 'bg-dark-bg border-dark-border text-white placeholder-white/30' : 'bg-light-muted border-light-border text-dark-bg placeholder-dark-bg/30'}`}
                  />
                </div>
              )}

              {fields.map(field => (
                <div key={field.id}>
                  <label className={`block text-xs font-semibold mb-1.5 ${isDark ? 'text-white/60' : 'text-dark-bg/60'}`}>
                    {field.label} {field.required && <span className="text-brand-pink">*</span>}
                  </label>
                  {field.type === 'select' ? (
                    <div className="relative">
                      <button type="button" onClick={() => setOpenDropdown(openDropdown === field.id ? null : field.id)} className={`w-full px-4 py-2.5 rounded-xl border text-sm flex items-center justify-between transition-all duration-300 focus:border-brand-purple focus:ring-2 focus:ring-brand-purple/20 ${isDark ? 'bg-dark-bg border-dark-border text-white' : 'bg-light-muted border-light-border text-dark-bg'}`}>
                        <span>{formData[field.id] || `Select ${field.label}`}</span>
                        <ChevronDown size={18} className={`transition-transform ${openDropdown === field.id ? 'rotate-180' : ''}`} />
                      </button>
                      {openDropdown === field.id && (
                        <div className={`absolute z-20 mt-2 w-full max-h-48 overflow-y-auto rounded-xl border shadow-2xl ${isDark ? 'bg-dark-card border-dark-border' : 'bg-white border-light-border'}`}>
                          {field.options?.map(option => (
                            <button key={option} type="button" onClick={() => { setFormData(d => ({ ...d, [field.id]: option })); setOpenDropdown(null); }} className={`w-full px-4 py-3 text-left text-sm transition-colors ${isDark ? 'hover:bg-brand-purple/20 text-white' : 'hover:bg-brand-purple/10 text-dark-bg'}`}>
                              {option}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  ) : field.type === 'textarea' ? (
                    <textarea
                      placeholder={field.placeholder}
                      value={formData[field.id] || ''}
                      onChange={e => setFormData(d => ({ ...d, [field.id]: e.target.value }))}
                      className={`w-full px-4 py-2.5 rounded-xl border text-sm outline-none transition-all duration-300 focus:border-brand-purple focus:ring-2 focus:ring-brand-purple/20 ${isDark ? 'bg-dark-bg border-dark-border text-white placeholder-white/30' : 'bg-light-muted border-light-border text-dark-bg placeholder-dark-bg/30'}`}
                      rows={3}
                    />
                  ) : (
                    <input
                      type={field.type}
                      {...(field.type === 'tel' ? { maxLength: 10, pattern: '[0-9]{10}', inputMode: 'numeric' } : {})}
                      placeholder={field.placeholder}
                      value={formData[field.id] || ''}
                      onChange={e => setFormData(d => ({ ...d, [field.id]: field.type === 'tel' ? e.target.value.replace(/\D/g, '') : e.target.value }))}
                      className={`w-full px-4 py-2.5 rounded-xl border text-sm outline-none transition-all duration-300 focus:border-brand-purple focus:ring-2 focus:ring-brand-purple/20 ${isDark ? 'bg-dark-bg border-dark-border text-white placeholder-white/30' : 'bg-light-muted border-light-border text-dark-bg placeholder-dark-bg/30'}`}
                    />
                  )}
                </div>
              ))}
              
              <div className={`transition-all duration-500 overflow-hidden ${isInternship && participationType === 'Team' && parsedTeamSize > 1 ? 'opacity-100 max-h-[5000px]' : 'opacity-0 max-h-0'}`}>
                {teamMembers.map((member, idx) => (
                  <TeamMemberForm 
                    key={idx} 
                    index={idx} 
                    data={member} 
                    onChange={handleTeamMemberChange}
                    errors={teamErrors[idx]}
                  />
                ))}
              </div>

              <button
                type="button"
                onClick={handleSubmit}
                disabled={loading}
                className="w-full mt-6 px-4 py-3.5 rounded-xl bg-gradient-to-r from-brand-purple to-brand-pink text-white text-sm font-bold shadow-lg hover:shadow-brand-purple/25 hover:opacity-90 active:scale-[0.98] transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? <Loader2 size={18} className="animate-spin" /> : 'Submit Application'}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}

