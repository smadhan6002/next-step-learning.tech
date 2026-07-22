import { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { Plus, Edit2, Trash2, Copy, Eye, Loader2, Save, X, RefreshCw } from 'lucide-react';
import { EmailTemplate, DEFAULT_TEMPLATES, wrapHtmlEmail, compileTemplate } from '../../lib/emailTemplates';

export default function EmailTemplateManager() {
  const [templates, setTemplates] = useState<EmailTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingTemplate, setEditingTemplate] = useState<EmailTemplate | null>(null);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    fetchTemplates();
  }, []);

  const fetchTemplates = async () => {
    setLoading(true);
    const { data, error } = await supabase.from('email_templates').select('*').order('created_at', { ascending: false });
    if (!error && data) {
      setTemplates(data as EmailTemplate[]);
    }
    setLoading(false);
  };

  const handleEdit = (template: EmailTemplate) => {
    setEditingTemplate({ ...template });
  };

  const handleCreate = () => {
    setEditingTemplate({
      template_key: '',
      template_name: 'New Template',
      subject: '',
      body: '',
      footer: 'Next Step Learning',
      signature: 'Thank you,\\nNext Step Learning Team',
      enabled: true
    });
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this template?')) return;
    await supabase.from('email_templates').delete().eq('id', id);
    fetchTemplates();
  };

  const handleDuplicate = async (template: EmailTemplate) => {
    const newTemplate = { ...template, id: undefined, template_key: template.template_key + '_copy', template_name: template.template_name + ' (Copy)' };
    await supabase.from('email_templates').insert([newTemplate]);
    fetchTemplates();
  };

  const handleRestoreDefault = async (key: string) => {
    const defaultTpl = DEFAULT_TEMPLATES[key];
    if (!defaultTpl) {
      alert('No default template available for this key.');
      return;
    }
    setEditingTemplate({ ...editingTemplate, ...defaultTpl, id: editingTemplate?.id } as EmailTemplate);
  };

  const handleSave = async () => {
    if (!editingTemplate) return;
    setIsSaving(true);
    
    try {
      if (editingTemplate.id) {
        await supabase.from('email_templates').update({
          template_key: editingTemplate.template_key,
          template_name: editingTemplate.template_name,
          subject: editingTemplate.subject,
          body: editingTemplate.body,
          footer: editingTemplate.footer,
          signature: editingTemplate.signature,
          enabled: editingTemplate.enabled
        }).eq('id', editingTemplate.id);
      } else {
        await supabase.from('email_templates').insert([editingTemplate]);
      }
      setEditingTemplate(null);
      fetchTemplates();
    } catch (err) {
      console.error(err);
      alert('Error saving template');
    } finally {
      setIsSaving(false);
    }
  };

  const toggleEnabled = async (id: string, currentStatus: boolean) => {
    await supabase.from('email_templates').update({ enabled: !currentStatus }).eq('id', id);
    fetchTemplates();
  };

  // MOCK DATA FOR PREVIEW
  const mockData = {
    student_name: 'John Doe',
    student_email: 'john@example.com',
    phone_number: '+91 9876543210',
    internship_name: 'Full Stack Development',
    internship_duration: '3 Months',
    participation_type: 'Team of 5',
    internship_fee: '2999',
    approval_status: 'Approved',
    rejection_reason: 'Incomplete details',
    preferred_domain: 'Web Development'
  };

  return (
    <div className="space-y-6 text-white">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-3xl font-bold font-display">Email Templates</h2>
          <p className="text-white/60 text-sm mt-1">Manage automated outgoing emails</p>
        </div>
        <button 
          onClick={handleCreate}
          className="flex items-center gap-2 px-4 py-2 bg-brand-purple hover:bg-brand-purple/80 text-white rounded-xl transition-colors font-medium text-sm"
        >
          <Plus size={16} /> New Template
        </button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-64">
          <Loader2 className="animate-spin text-brand-purple" size={32} />
        </div>
      ) : editingTemplate ? (
        <div className="bg-[#0A0F1C] border border-white/5 rounded-2xl p-6">
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-xl font-bold">{editingTemplate.id ? 'Edit Template' : 'Create Template'}</h3>
            <div className="flex gap-2">
              <button onClick={() => setIsPreviewOpen(true)} className="px-4 py-2 bg-white/5 hover:bg-white/10 rounded-lg text-sm flex items-center gap-2">
                <Eye size={16} /> Preview
              </button>
              {DEFAULT_TEMPLATES[editingTemplate.template_key] && (
                <button onClick={() => handleRestoreDefault(editingTemplate.template_key)} className="px-4 py-2 bg-white/5 hover:bg-white/10 rounded-lg text-sm flex items-center gap-2 text-yellow-400">
                  <RefreshCw size={16} /> Restore Default
                </button>
              )}
              <button onClick={() => setEditingTemplate(null)} className="px-4 py-2 bg-white/5 hover:bg-white/10 rounded-lg text-sm">
                Cancel
              </button>
              <button onClick={handleSave} disabled={isSaving} className="px-4 py-2 bg-brand-purple hover:bg-brand-purple/80 rounded-lg text-sm flex items-center gap-2">
                {isSaving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />} Save
              </button>
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-white/60 mb-1">Template Name</label>
                <input 
                  type="text" 
                  value={editingTemplate.template_name} 
                  onChange={e => setEditingTemplate({...editingTemplate, template_name: e.target.value})}
                  className="w-full bg-[#111827] border border-white/10 rounded-lg px-4 py-2 text-sm focus:border-brand-purple outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-white/60 mb-1">Template Key (Unique)</label>
                <input 
                  type="text" 
                  value={editingTemplate.template_key} 
                  onChange={e => setEditingTemplate({...editingTemplate, template_key: e.target.value})}
                  disabled={!!editingTemplate.id} // Cannot change key after creation easily
                  className="w-full bg-[#111827] border border-white/10 rounded-lg px-4 py-2 text-sm focus:border-brand-purple outline-none disabled:opacity-50"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-white/60 mb-1">Subject</label>
                <input 
                  type="text" 
                  value={editingTemplate.subject} 
                  onChange={e => setEditingTemplate({...editingTemplate, subject: e.target.value})}
                  className="w-full bg-[#111827] border border-white/10 rounded-lg px-4 py-2 text-sm focus:border-brand-purple outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-white/60 mb-1">Status</label>
                <div className="flex items-center gap-2 mt-2">
                  <input 
                    type="checkbox" 
                    checked={editingTemplate.enabled}
                    onChange={e => setEditingTemplate({...editingTemplate, enabled: e.target.checked})}
                    className="w-4 h-4 accent-brand-purple"
                  />
                  <span className="text-sm">Enabled</span>
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-white/60 mb-1">Email Body</label>
                <textarea 
                  value={editingTemplate.body} 
                  onChange={e => setEditingTemplate({...editingTemplate, body: e.target.value})}
                  rows={8}
                  className="w-full bg-[#111827] border border-white/10 rounded-lg px-4 py-2 text-sm focus:border-brand-purple outline-none font-mono"
                  placeholder="Use {{placeholder}} for dynamic data..."
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-white/60 mb-1">Signature</label>
                  <textarea 
                    value={editingTemplate.signature} 
                    onChange={e => setEditingTemplate({...editingTemplate, signature: e.target.value})}
                    rows={3}
                    className="w-full bg-[#111827] border border-white/10 rounded-lg px-4 py-2 text-sm focus:border-brand-purple outline-none font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-white/60 mb-1">Footer</label>
                  <textarea 
                    value={editingTemplate.footer} 
                    onChange={e => setEditingTemplate({...editingTemplate, footer: e.target.value})}
                    rows={3}
                    className="w-full bg-[#111827] border border-white/10 rounded-lg px-4 py-2 text-sm focus:border-brand-purple outline-none font-mono"
                  />
                </div>
              </div>
            </div>
          </div>
          
          <div className="mt-6 p-4 bg-brand-purple/10 border border-brand-purple/20 rounded-xl">
            <h4 className="text-xs font-bold text-brand-purple uppercase tracking-wider mb-2">Available Placeholders</h4>
            <div className="flex flex-wrap gap-2">
              {['{{student_name}}', '{{student_email}}', '{{phone_number}}', '{{internship_name}}', '{{internship_duration}}', '{{participation_type}}', '{{internship_fee}}', '{{approval_status}}', '{{rejection_reason}}', '{{preferred_domain}}'].map(p => (
                <span key={p} className="px-2 py-1 bg-[#111827] border border-white/10 rounded text-xs font-mono text-white/70">{p}</span>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-[#0A0F1C] border border-white/5 rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-white/5 text-white/60 border-b border-white/5">
                <tr>
                  <th className="px-6 py-4 font-semibold">Template Name</th>
                  <th className="px-6 py-4 font-semibold">Key</th>
                  <th className="px-6 py-4 font-semibold">Subject</th>
                  <th className="px-6 py-4 font-semibold">Status</th>
                  <th className="px-6 py-4 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {templates.map(template => (
                  <tr key={template.id} className="hover:bg-white/[0.02] transition-colors">
                    <td className="px-6 py-4 font-medium">{template.template_name}</td>
                    <td className="px-6 py-4 text-white/60 font-mono text-xs">{template.template_key}</td>
                    <td className="px-6 py-4 text-white/60 truncate max-w-[200px]">{template.subject}</td>
                    <td className="px-6 py-4">
                      <button 
                        onClick={() => toggleEnabled(template.id!, template.enabled)}
                        className={`px-3 py-1 text-xs font-bold rounded-full border ${
                          template.enabled 
                            ? 'bg-green-500/10 text-green-400 border-green-500/20' 
                            : 'bg-red-500/10 text-red-400 border-red-500/20'
                        }`}
                      >
                        {template.enabled ? 'Enabled' : 'Disabled'}
                      </button>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex justify-end gap-2">
                        <button onClick={() => handleDuplicate(template)} className="p-2 hover:bg-white/10 rounded-lg text-white/60 hover:text-white transition-colors" title="Duplicate">
                          <Copy size={16} />
                        </button>
                        <button onClick={() => handleEdit(template)} className="p-2 hover:bg-brand-purple/20 rounded-lg text-brand-purple transition-colors" title="Edit">
                          <Edit2 size={16} />
                        </button>
                        <button onClick={() => handleDelete(template.id!)} className="p-2 hover:bg-red-500/20 rounded-lg text-red-400 transition-colors" title="Delete">
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {templates.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-6 py-12 text-center text-white/40">
                      No templates found. Create one to get started.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Preview Modal */}
      {isPreviewOpen && editingTemplate && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/80 backdrop-blur-sm">
          <div className="w-full max-w-2xl bg-[#050816] border-l border-white/10 h-full flex flex-col">
            <div className="p-4 border-b border-white/10 flex justify-between items-center bg-[#0A0F1C]">
              <h3 className="font-bold">Email Preview</h3>
              <button onClick={() => setIsPreviewOpen(false)} className="p-2 hover:bg-white/10 rounded-lg">
                <X size={18} />
              </button>
            </div>
            <div className="flex-1 p-6 overflow-y-auto bg-gray-100">
              <iframe 
                className="w-full h-full bg-white rounded-lg shadow-xl"
                srcDoc={wrapHtmlEmail(
                  compileTemplate(editingTemplate.subject, mockData),
                  compileTemplate(editingTemplate.body, mockData),
                  compileTemplate(editingTemplate.footer, mockData),
                  compileTemplate(editingTemplate.signature, mockData)
                )}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
