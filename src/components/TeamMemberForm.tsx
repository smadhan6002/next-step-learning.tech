import { useTheme } from '../context/ThemeContext';

export interface TeamMemberData {
  full_name: string;
  email: string;
  phone: string;
  college_name: string;
  department: string;
  year: string;
}

interface TeamMemberFormProps {
  index: number;
  data: TeamMemberData;
  onChange: (index: number, data: TeamMemberData) => void;
  errors?: Record<string, string>;
}

export default function TeamMemberForm({ index, data, onChange, errors = {} }: TeamMemberFormProps) {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const yearOptions = ['1st Year', '2nd Year', '3rd Year', '4th Year', '5th Year'];

  const handleChange = (field: keyof TeamMemberData, value: string) => {
    onChange(index, { ...data, [field]: value });
  };

  const inputCls = (hasError: boolean) =>
    `w-full px-4 py-2.5 rounded-xl border text-sm outline-none transition-all duration-200 focus:border-brand-purple focus:ring-2 focus:ring-brand-purple/20 ${
      isDark
        ? `bg-dark-bg text-white placeholder-white/30 ${hasError ? 'border-red-500' : 'border-dark-border'}`
        : `bg-light-muted text-dark-bg placeholder-dark-bg/30 ${hasError ? 'border-red-500' : 'border-light-border'}`
    }`;

  const labelCls = `block text-xs font-semibold mb-1.5 ${isDark ? 'text-white/60' : 'text-dark-bg/60'}`;

  return (
    <div className={`p-6 rounded-2xl border mt-4 ${isDark ? 'bg-[#0D1426] border-white/5' : 'bg-gray-50 border-light-border'}`}>
      <h4 className={`text-sm font-bold uppercase tracking-widest mb-4 ${isDark ? 'text-white' : 'text-dark-bg'}`}>
        Member {index + 2} Details
      </h4>

      <div className="space-y-4">
        {/* Full Name */}
        <div>
          <label className={labelCls}>Full Name <span className="text-brand-pink">*</span></label>
          <input
            type="text"
            placeholder="Member's full name"
            value={data.full_name}
            onChange={e => handleChange('full_name', e.target.value)}
            className={inputCls(!!errors.full_name)}
          />
          {errors.full_name && <p className="text-red-400 text-xs mt-1">{errors.full_name}</p>}
        </div>

        {/* Email */}
        <div>
          <label className={labelCls}>Email Address <span className="text-brand-pink">*</span></label>
          <input
            type="email"
            placeholder="member@example.com"
            value={data.email}
            onChange={e => handleChange('email', e.target.value)}
            className={inputCls(!!errors.email)}
          />
          {errors.email && <p className="text-red-400 text-xs mt-1">{errors.email}</p>}
        </div>

        {/* Phone */}
        <div>
          <label className={labelCls}>Phone Number <span className="text-brand-pink">*</span></label>
          <input
            type="tel"
            maxLength={10}
            inputMode="numeric"
            placeholder="10-digit mobile number"
            value={data.phone}
            onChange={e => handleChange('phone', e.target.value.replace(/\D/g, ''))}
            className={inputCls(!!errors.phone)}
          />
          {errors.phone && <p className="text-red-400 text-xs mt-1">{errors.phone}</p>}
        </div>

        {/* College */}
        <div>
          <label className={labelCls}>College Name <span className="text-brand-pink">*</span></label>
          <input
            type="text"
            placeholder="Member's college"
            value={data.college_name}
            onChange={e => handleChange('college_name', e.target.value)}
            className={inputCls(!!errors.college_name)}
          />
          {errors.college_name && <p className="text-red-400 text-xs mt-1">{errors.college_name}</p>}
        </div>

        {/* Department */}
        <div>
          <label className={labelCls}>Department <span className="text-brand-pink">*</span></label>
          <input
            type="text"
            placeholder="e.g. Computer Science"
            value={data.department}
            onChange={e => handleChange('department', e.target.value)}
            className={inputCls(!!errors.department)}
          />
          {errors.department && <p className="text-red-400 text-xs mt-1">{errors.department}</p>}
        </div>

        {/* Year */}
        <div>
          <label className={labelCls}>Year of Study <span className="text-brand-pink">*</span></label>
          <select
            value={data.year}
            onChange={e => handleChange('year', e.target.value)}
            className={`${inputCls(!!errors.year)} cursor-pointer`}
            style={{
              backgroundColor: isDark ? '#050816' : '#f9fafb',
              color: isDark ? '#ffffff' : '#0a0a1a',
            }}
          >
            <option value="" disabled>Select Year of Study</option>
            {yearOptions.map(opt => (
              <option key={opt} value={opt}
                style={{ background: isDark ? '#0d1426' : '#ffffff', color: isDark ? '#fff' : '#000' }}>
                {opt}
              </option>
            ))}
          </select>
          {errors.year && <p className="text-red-400 text-xs mt-1">{errors.year}</p>}
        </div>
      </div>
    </div>
  );
}
