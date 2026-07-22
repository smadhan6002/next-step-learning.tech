import { useState } from 'react';
import { InternshipFormData, PlanData } from './types';
import ImageUploader from './ImageUploader';
import { Loader2, Plus, Trash2 } from 'lucide-react';

interface InternshipFormProps {
  initialData?: InternshipFormData;
  onSubmit: (data: InternshipFormData) => Promise<void>;
  onCancel: () => void;
  isSubmitting: boolean;
}

const defaultPlan: PlanData = {
  duration_name: '15 Days',
  team_size: '1 Member',
  individual_price: '',
  team_price: '',
  features: '',
};

const defaultData: InternshipFormData = {
  internship_type: 'Training Based',
  title: '',
  subtitle: '',
  description: '',
  image: '',
  status: 'Open',
  domains: '',
  plans: [{ ...defaultPlan }],
};

export default function InternshipForm({ initialData, onSubmit, onCancel, isSubmitting }: InternshipFormProps) {
  const [formData, setFormData] = useState<InternshipFormData>(initialData || defaultData);
  const [errors, setErrors] = useState<Partial<Record<string, string>>>({});

  const inputStyle = 'w-full border border-[#1E2D4A] rounded-xl px-4 py-3 bg-[#050816] text-white placeholder-gray-500 outline-none focus:border-brand-purple focus:ring-2 focus:ring-brand-purple/20 transition-all shadow-inner';
  const selectStyle = `${inputStyle} appearance-none bg-no-repeat bg-[url("data:image/svg+xml;charset=US-ASCII,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22292.4%22%20height%3D%22292.4%22%3E%3Cpath%20fill%3D%22%23FFFFFF%22%20d%3D%22M287%2069.4a17.6%2017.6%200%200%200-13-5.4H18.4c-5%200-9.3%201.8-12.9%205.4A17.6%2017.6%200%200%200%200%2082.2c0%205%201.8%209.3%205.4%2012.9l128%20127.9c3.6%203.6%207.8%205.4%2012.8%205.4s9.2-1.8%2012.8-5.4L287%2095c3.5-3.5%205.4-7.8%205.4-12.8%200-5-1.9-9.2-5.5-12.8z%22%2F%3E%3C%2Fsvg%3E")] bg-[length:12px_12px] bg-[position:right_16px_center] pr-10`;

  const handleChange = (field: keyof InternshipFormData, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    if (errors[field as string]) {
      setErrors(prev => ({ ...prev, [field as string]: undefined }));
    }
  };

  const handlePlanChange = (index: number, field: keyof PlanData, value: any) => {
    const newPlans = [...formData.plans];
    newPlans[index] = { ...newPlans[index], [field]: value };
    setFormData(prev => ({ ...prev, plans: newPlans }));
    const errorKey = `plan_${index}_${field}`;
    if (errors[errorKey]) {
      setErrors(prev => ({ ...prev, [errorKey]: undefined }));
    }
  };

  const addPlan = () => {
    setFormData(prev => ({ ...prev, plans: [...prev.plans, { ...defaultPlan }] }));
  };

  const removePlan = (index: number) => {
    setFormData(prev => ({ ...prev, plans: prev.plans.filter((_, i) => i !== index) }));
  };

  const validate = (): boolean => {
    const newErrors: Partial<Record<string, string>> = {};
    if (!formData.internship_type) newErrors.internship_type = 'Internship Type is required';
    if (!formData.title.trim()) newErrors.title = 'Title is required';
    if (!formData.status) newErrors.status = 'Status is required';
    if (!formData.description.trim()) newErrors.description = 'Description is required';

    formData.plans.forEach((plan, index) => {
      if (!plan.duration_name) newErrors[`plan_${index}_duration_name`] = 'Duration is required';
      if (plan.individual_price === '') newErrors[`plan_${index}_individual_price`] = 'Individual Price is required';
    });

    if (formData.plans.length === 0) {
      newErrors.general = 'At least one plan is required';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (validate()) {
      onSubmit(formData);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="max-w-4xl border rounded-3xl p-8 mb-8 bg-[#0D1426] text-white shadow-xl border-[#1A2340]">
      <h2 className="text-2xl font-bold mb-6 text-white">{initialData ? 'Edit Internship' : 'Add Internship'}</h2>

      {errors.general && (
        <div className="mb-4 p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm">
          {errors.general}
        </div>
      )}

      {/* General Information Section */}
      <div className="mb-8 p-6 rounded-2xl bg-[#050816] border border-[#1A2340]">
        <h3 className="text-lg font-bold text-white mb-4 border-b border-[#1A2340] pb-2">General Information</h3>
        <div className="grid md:grid-cols-2 gap-4 mb-4">
          <div className="flex flex-col">
            <label className="text-xs text-gray-400 mb-1 ml-1">Internship Type *</label>
            <select value={formData.internship_type} onChange={e => handleChange('internship_type', e.target.value)} className={selectStyle}>
              <option value="Training Based">Training Based</option>
              <option value="Project Based">Project Based</option>
              <option value="Industrial Training">Industrial Training</option>
              <option value="Workshop">Workshop</option>
            </select>
            {errors.internship_type && <span className="text-red-400 text-xs mt-1 ml-1">{errors.internship_type}</span>}
          </div>
          <div className="flex flex-col">
            <label className="text-xs text-gray-400 mb-1 ml-1">Internship Title *</label>
            <input type="text" placeholder="e.g. React Native Developer" value={formData.title} onChange={e => handleChange('title', e.target.value)} className={inputStyle} />
            {errors.title && <span className="text-red-400 text-xs mt-1 ml-1">{errors.title}</span>}
          </div>
        </div>

        <div className="flex flex-col mb-4">
          <label className="text-xs text-gray-400 mb-1 ml-1">Short Subtitle</label>
          <input type="text" placeholder="e.g. Build real-world apps" value={formData.subtitle} onChange={e => handleChange('subtitle', e.target.value)} className={inputStyle} />
        </div>

        <div className="flex flex-col mb-4">
          <label className="text-xs text-gray-400 mb-1 ml-1">Description *</label>
          <textarea rows={4} placeholder="Full details of the program..." value={formData.description} onChange={e => handleChange('description', e.target.value)} className={inputStyle} />
          {errors.description && <span className="text-red-400 text-xs mt-1 ml-1">{errors.description}</span>}
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          <ImageUploader 
            value={formData.image} 
            onChange={url => handleChange('image', url)}
            onError={err => alert(err)}
          />
          <div className="flex flex-col gap-4">
            <div className="flex flex-col">
              <label className="text-xs text-gray-400 mb-1 ml-1">Status *</label>
              <select value={formData.status} onChange={e => handleChange('status', e.target.value)} className={selectStyle}>
                <option value="Open">Open</option>
                <option value="Coming Soon">Coming Soon</option>
                <option value="Closed">Closed</option>
              </select>
              {errors.status && <span className="text-red-400 text-xs mt-1 ml-1">{errors.status}</span>}
            </div>
            <div className="flex flex-col">
              <label className="text-xs text-gray-400 mb-1 ml-1">Domains (Comma-separated)</label>
              <input 
                type="text" 
                placeholder="e.g. Web Development, App Development" 
                value={formData.domains || ''} 
                onChange={e => handleChange('domains', e.target.value)} 
                className={inputStyle} 
              />
            </div>
          </div>
        </div>
      </div>

      {/* Plans Section */}
      <div className="mb-8">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-bold text-white">Pricing Plans</h3>
          <button
            type="button"
            onClick={addPlan}
            className="px-4 py-2 rounded-lg bg-brand-purple/20 text-brand-purple hover:bg-brand-purple/30 font-bold text-sm transition-all flex items-center gap-2"
          >
            <Plus size={16} /> Add Plan
          </button>
        </div>

        <div className="space-y-6">
          {formData.plans.map((plan, index) => (
            <div key={index} className="p-6 rounded-2xl bg-[#050816] border border-[#1A2340] relative group transition-all hover:border-brand-purple/50">
              <div className="flex items-center justify-between mb-4 border-b border-[#1A2340] pb-3">
                <h4 className="text-md font-bold text-white">Plan {index + 1}</h4>
                <button
                  type="button"
                  onClick={() => removePlan(index)}
                  className="p-2 rounded-lg text-red-400 hover:bg-red-500/10 transition-colors"
                  title="Remove Plan"
                >
                  <Trash2 size={18} />
                </button>
              </div>

              <div className="grid md:grid-cols-2 gap-4 mb-4">
                <div className="flex flex-col">
                  <label className="text-xs text-gray-400 mb-1 ml-1">Duration Name *</label>
                  <select value={plan.duration_name} onChange={e => handlePlanChange(index, 'duration_name', e.target.value)} className={selectStyle}>
                    <option value="7 Days">7 Days</option>
                    <option value="15 Days">15 Days</option>
                    <option value="1 Month">1 Month</option>
                    <option value="2 Months">2 Months</option>
                    <option value="3 Months">3 Months</option>
                    <option value="30 Days">30 Days</option>
                    <option value="45 Days">45 Days</option>
                    <option value="60 Days">60 Days</option>
                    <option value="90 Days">90 Days</option>
                  </select>
                  {errors[`plan_${index}_duration_name`] && <span className="text-red-400 text-xs mt-1 ml-1">{errors[`plan_${index}_duration_name`]}</span>}
                </div>
                <div className="flex flex-col">
                  <label className="text-xs text-gray-400 mb-1 ml-1">Team Size</label>
                  <select value={plan.team_size} onChange={e => handlePlanChange(index, 'team_size', e.target.value)} className={selectStyle}>
                    <option value="1 Member">1 Member</option>
                    <option value="2 Members">2 Members</option>
                    <option value="3 Members">3 Members</option>
                    <option value="4 Members">4 Members</option>
                    <option value="5 Members">5 Members</option>
                    <option value="6 Members">6 Members</option>
                  </select>
                </div>
              </div>

              <div className="grid md:grid-cols-2 gap-4 mb-4">
                <div className="flex flex-col">
                  <label className="text-xs text-gray-400 mb-1 ml-1">Individual Price *</label>
                  <input type="number" placeholder="299" value={plan.individual_price} onChange={e => handlePlanChange(index, 'individual_price', e.target.value === '' ? '' : Number(e.target.value))} className={inputStyle} />
                  {errors[`plan_${index}_individual_price`] && <span className="text-red-400 text-xs mt-1 ml-1">{errors[`plan_${index}_individual_price`]}</span>}
                </div>
                <div className="flex flex-col">
                  <label className="text-xs text-gray-400 mb-1 ml-1">Team Price</label>
                  <input type="number" placeholder="1199" value={plan.team_price} onChange={e => handlePlanChange(index, 'team_price', e.target.value === '' ? '' : Number(e.target.value))} className={inputStyle} />
                </div>
              </div>

              <div className="flex flex-col">
                <label className="text-xs text-gray-400 mb-1 ml-1">Features (comma-separated)</label>
                <textarea rows={2} placeholder="Certificate,Live Project,Placement Support" value={plan.features} onChange={e => handlePlanChange(index, 'features', e.target.value)} className={inputStyle} />
              </div>
            </div>
          ))}
          {formData.plans.length === 0 && (
            <div className="text-center py-8 border border-dashed border-[#1A2340] rounded-2xl text-gray-500">
              No plans added. Click "Add Plan" to create one.
            </div>
          )}
        </div>
      </div>

      <div className="flex gap-4">
        <button type="submit" disabled={isSubmitting} className="flex-1 py-3 rounded-xl text-white bg-gradient-to-r from-brand-purple to-brand-pink font-bold shadow-md hover:opacity-90 active:scale-[0.98] transition-all flex justify-center items-center gap-2 disabled:opacity-50">
          {isSubmitting ? <Loader2 size={18} className="animate-spin" /> : (initialData ? 'Update Internship' : 'Save Internship')}
        </button>
        <button type="button" onClick={onCancel} disabled={isSubmitting} className="flex-1 py-3 rounded-xl text-white/70 border border-[#1E2D4A] hover:bg-white/5 active:scale-[0.98] transition-all font-bold">
          Cancel
        </button>
      </div>
    </form>
  );
}
