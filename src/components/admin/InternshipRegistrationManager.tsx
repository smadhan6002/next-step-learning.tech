import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { Search, CheckCircle, XCircle } from 'lucide-react';
import { sendApprovalRejectionEmail } from '../../lib/email';

export default function InternshipRegistrationManager() {
  const [registrations, setRegistrations] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState('All');
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const fetchRegistrations = async () => {
    const { data, error } = await supabase
      .from('internship_registrations')
      .select('*')
      .order('registration_date', { ascending: false });

    if (error) {
      showToast(error.message, 'error');
      return;
    }

    setRegistrations(data || []);
  };

  useEffect(() => {
    fetchRegistrations();
  }, []);

  const updateStatus = async (id: string, newStatus: 'approved' | 'rejected', email?: string, name?: string, internshipTitle?: string) => {
    const confirmUpdate = window.confirm(`Are you sure you want to mark this as ${newStatus}?`);
    if (!confirmUpdate) return;

    const { error } = await supabase
      .from('internship_registrations')
      .update({ status: newStatus })
      .eq('id', id);

    if (error) {
      showToast(error.message, 'error');
      return;
    }
    // Admin approval should ONLY update the status.
    // It must never be responsible for sending the registration email.

    showToast(`Registration ${newStatus === 'approved' ? 'Approved' : 'Rejected'} Successfully`, 'success');
    fetchRegistrations();
  };

  const filteredRegistrations = registrations.filter((r) => {
    const matchesSearch = 
      r.full_name?.toLowerCase().includes(searchQuery.toLowerCase()) || 
      r.internship_title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.team_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.email?.toLowerCase().includes(searchQuery.toLowerCase());
    
    const currentStatus = r.status || 'pending';
    const statusCategory = currentStatus.charAt(0).toUpperCase() + currentStatus.slice(1);
    const matchesStatus = filterStatus === 'All' || statusCategory === filterStatus;
    
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="relative">
      {toast && (
        <div className={`fixed top-4 right-4 z-50 px-6 py-3 rounded-xl shadow-lg text-white font-semibold flex items-center gap-2 animate-in slide-in-from-top-2 ${toast.type === 'success' ? 'bg-green-600' : 'bg-red-600'}`}>
          {toast.message}
        </div>
      )}

      <div className="flex items-center justify-between mb-8">
        <h1 className="text-4xl font-bold">Internship Registrations</h1>
      </div>

      <div className="mb-6 p-6 border rounded-3xl bg-[#0D1426] border-[#1A2340] shadow-sm">
        <div className="grid md:grid-cols-2 gap-4">
          <div className="relative">
            <Search className="absolute left-4 top-3.5 text-gray-400" size={18} />
            <input
              type="text"
              placeholder="Search by name, email, or team..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full border border-[#1E2D4A] rounded-xl pl-12 pr-4 py-3 bg-[#050816] text-white placeholder-gray-400 outline-none focus:border-brand-purple focus:ring-2 focus:ring-brand-purple/20 transition-all shadow-inner"
            />
          </div>
          
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="w-full border border-[#1E2D4A] rounded-xl px-4 py-3 bg-[#050816] text-white outline-none focus:border-brand-purple focus:ring-2 focus:ring-brand-purple/20 transition-all shadow-inner appearance-none bg-no-repeat bg-[url('data:image/svg+xml;charset=US-ASCII,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22292.4%22%20height%3D%22292.4%22%3E%3Cpath%20fill%3D%22%23FFFFFF%22%20d%3D%22M287%2069.4a17.6%2017.6%200%200%200-13-5.4H18.4c-5%200-9.3%201.8-12.9%205.4A17.6%2017.6%200%200%200%200%2082.2c0%205%201.8%209.3%205.4%2012.9l128%20127.9c3.6%203.6%207.8%205.4%2012.8%205.4s9.2-1.8%2012.8-5.4L287%2095c3.5-3.5%205.4-7.8%205.4-12.8%200-5-1.9-9.2-5.5-12.8z%22%2F%3E%3C%2Fsvg%3E')] bg-[length:12px_12px] bg-[position:right_16px_center] pr-10"
          >
            <option value="All">All Statuses</option>
            <option value="Pending">Pending</option>
            <option value="Approved">Approved</option>
            <option value="Rejected">Rejected</option>
          </select>
        </div>
      </div>

      <div className="space-y-4">
        {filteredRegistrations.map((reg: any) => {
          const isTeam = reg.participation_type === 'Team';
          let members = [];
          if (Array.isArray(reg.team_members)) {
            members = reg.team_members;
          } else if (typeof reg.team_members === 'string' && reg.team_members.trim()) {
            try {
              members = JSON.parse(reg.team_members);
            } catch (e) {
              console.error('Failed to parse team_members JSON string:', e);
            }
          }
          const currentStatus = reg.status || 'pending';
          
          return (
            <div
              key={reg.id}
              className="border border-[#1A2340] rounded-3xl p-6 flex flex-col lg:flex-row items-start lg:items-center justify-between bg-[#0D1426] gap-6 hover:border-[#1E2D4A] transition-colors shadow-sm"
            >
              <div className="flex-1 w-full">
                <div className="flex flex-wrap items-start justify-between gap-4 mb-3">
                  <div>
                    <h3 className="text-xl font-bold text-white mb-1">
                      {reg.full_name} {isTeam && <span className="text-xs font-semibold text-brand-pink ml-2">(Team Leader)</span>}
                    </h3>
                    <p className="text-brand-purple font-semibold text-sm">{reg.internship_title}</p>
                    {isTeam ? (
                      <div className="flex flex-wrap gap-2 items-center mt-2">
                        <span className="px-2 py-0.5 rounded bg-brand-purple/20 text-brand-purple text-xs font-semibold">
                          {reg.team_size}
                        </span>
                        <span className="text-xs text-white/70">
                          Team Name: <span className="font-bold text-brand-pink">{reg.team_name}</span>
                        </span>
                      </div>
                    ) : (
                      <div className="flex gap-2 items-center mt-2">
                        <span className="px-2 py-0.5 rounded bg-blue-500/20 text-blue-400 text-xs font-semibold">
                          Individual
                        </span>
                      </div>
                    )}
                  </div>
                  <div className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap border ${
                    currentStatus === 'approved'
                      ? 'bg-green-500/10 text-green-400 border-green-500/20'
                      : currentStatus === 'rejected'
                      ? 'bg-red-500/10 text-red-400 border-red-500/20'
                      : 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20'
                  }`}>
                    {currentStatus.charAt(0).toUpperCase() + currentStatus.slice(1)}
                  </div>
                </div>
                
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm text-white/60 mb-4 bg-[#050816] p-4 rounded-xl border border-[#1A2340]">
                  <div>
                    <span className="block text-xs uppercase tracking-wider text-white/40 mb-1">Email</span>
                    <span className="truncate block" title={reg.email}>{reg.email}</span>
                  </div>
                  <div>
                    <span className="block text-xs uppercase tracking-wider text-white/40 mb-1">Phone</span>
                    {reg.mobile}
                  </div>
                  <div>
                    <span className="block text-xs uppercase tracking-wider text-white/40 mb-1">Preferred Domain</span>
                    <span className="truncate block font-bold text-brand-purple">{reg.domain || '-'}</span>
                  </div>
                  <div>
                    <span className="block text-xs uppercase tracking-wider text-white/40 mb-1">Date</span>
                    {new Date(reg.registration_date || reg.created_at || Date.now()).toLocaleDateString()}
                  </div>
                </div>
                
                <div className="flex flex-wrap items-center gap-4 text-sm text-white/60 mb-4">
                  <span>College: {reg.college_name}</span>
                  <span>Dept: {reg.department}</span>
                  <span>Year: {reg.year}</span>
                  <span>Mode: {reg.preferred_mode}</span>
                </div>

                {reg.payment_screenshot && (
                  <div className="mb-4">
                    <a
                      href={reg.payment_screenshot}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-2 text-sm text-blue-400 hover:text-blue-300 transition-colors bg-blue-500/10 px-3 py-1.5 rounded-lg font-semibold border border-blue-500/20"
                    >
                      📸 View Payment Screenshot
                    </a>
                  </div>
                )}

                {isTeam && (
                  <div className="mt-6 p-6 rounded-xl border border-brand-purple/20 bg-brand-purple/5">
                    <h4 className="text-lg font-bold text-white mb-2">{reg.team_name || 'Unnamed Team'}</h4>
                    <div className="w-full h-px bg-white/10 my-4" />
                    
                    {/* Team Leader */}
                    <div className="space-y-1 mb-6">
                      <div className="font-bold text-brand-pink text-sm uppercase tracking-wider mb-3">Team Leader</div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-y-2 text-sm">
                        <div><span className="text-white/40 inline-block w-24">Name</span> <span className="text-white">{reg.full_name}</span></div>
                        <div><span className="text-white/40 inline-block w-24">Email</span> <span className="text-white">{reg.email}</span></div>
                        <div><span className="text-white/40 inline-block w-24">Phone</span> <span className="text-white">{reg.mobile}</span></div>
                        <div><span className="text-white/40 inline-block w-24">College</span> <span className="text-white">{reg.college_name}</span></div>
                        <div><span className="text-white/40 inline-block w-24">Department</span> <span className="text-white">{reg.department}</span></div>
                        <div><span className="text-white/40 inline-block w-24">Year</span> <span className="text-white">{reg.year}</span></div>
                        <div><span className="text-white/40 inline-block w-24">Program</span> <span className="text-white">{reg.internship_title}</span></div>
                      </div>
                    </div>

                    {members.map((member: any, idx: number) => (
                      <div key={idx}>
                        <div className="w-full border-t border-dashed border-white/20 my-6" />
                        <div className="space-y-1 mb-6">
                          <div className="font-bold text-white text-sm uppercase tracking-wider mb-3">Member {idx + 2}</div>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-y-2 text-sm">
                            <div><span className="text-white/40 inline-block w-24">Name</span> <span className="text-white">{member?.full_name || 'N/A'}</span></div>
                            <div><span className="text-white/40 inline-block w-24">Email</span> <span className="text-white">{member?.email || 'N/A'}</span></div>
                            <div><span className="text-white/40 inline-block w-24">Phone</span> <span className="text-white">{member?.phone || 'N/A'}</span></div>
                            <div><span className="text-white/40 inline-block w-24">College</span> <span className="text-white">{member?.college_name || 'N/A'}</span></div>
                            <div><span className="text-white/40 inline-block w-24">Department</span> <span className="text-white">{member?.department || 'N/A'}</span></div>
                            <div><span className="text-white/40 inline-block w-24">Year</span> <span className="text-white">{member?.year || 'N/A'}</span></div>
                            <div><span className="text-white/40 inline-block w-24">Program</span> <span className="text-white">{reg.internship_title}</span></div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {currentStatus === 'pending' && (
                <div className="flex lg:flex-col gap-3 shrink-0 w-full lg:w-auto border-t lg:border-t-0 lg:border-l border-[#1A2340] pt-4 lg:pt-0 lg:pl-6">
                  <button
                    onClick={() => updateStatus(reg.id, 'approved', reg.email, reg.full_name, reg.internship_title)}
                    className="flex-1 lg:flex-none flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-green-500/20 text-green-400 bg-green-500/10 hover:bg-green-500/20 hover:text-green-300 transition-all font-semibold text-sm"
                  >
                    <CheckCircle size={16} /> Approve
                  </button>
                  <button
                    onClick={() => updateStatus(reg.id, 'rejected', reg.email, reg.full_name, reg.internship_title)}
                    className="flex-1 lg:flex-none flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-red-500/20 text-red-400 bg-red-500/10 hover:bg-red-500/20 hover:text-red-300 transition-all font-semibold text-sm"
                  >
                    <XCircle size={16} /> Reject
                  </button>
                </div>
              )}
            </div>
          );
        })}
        
        {filteredRegistrations.length === 0 && (
          <div className="col-span-full text-center py-16 border border-[#1A2340] rounded-3xl bg-[#0D1426] text-white/50 shadow-sm">
            No registrations found.
          </div>
        )}
      </div>
    </div>
  );
}
