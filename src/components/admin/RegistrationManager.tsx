import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { Search, CheckCircle, XCircle, ExternalLink } from 'lucide-react';
import { sendApprovalRejectionEmail } from '../../lib/email';

const getPriceForProgram = (name: string) => {
  if (!name) return 0;
  
  const cleanName = name.split(' | ')[0].trim();
  
  if (cleanName.includes('Internship')) {
    const isTraining = cleanName.includes('Training');
    const isProject = cleanName.includes('Project');
    const is15Days = cleanName.includes('15 Days');
    const is1Month = cleanName.includes('1 Month');
    const is2Months = cleanName.includes('2 Months');
    const isTeam = name.includes('Team of 5') || name.includes('Role: ');

    if (isTraining) {
      if (is15Days) return isTeam ? 1199 : 299;
      if (is1Month) return isTeam ? 1999 : 499;
      if (is2Months) return isTeam ? 2499 : 599;
    }
    if (isProject) {
      if (is15Days) return 199;
      if (is1Month) return 299;
      if (is2Months) return 399;
    }
  }

  const courseCatalog: Record<string, number> = {
    'Data Analytics Program': 199,
    'Data Science Foundations': 299,
    'UI/UX Design Accelerator': 299,
    'Full Stack Development Program': 499,
    'Web Development Essentials': 299,
    'Placement Aptitude Mastery Program': 399,
    'Python Programming Mastery': 298,
    'Java Programming Essentials': 299
  };
  if (courseCatalog[cleanName] !== undefined) {
    return courseCatalog[cleanName];
  }

  const eventCatalog: Record<string, number> = {
    'Solve Aptitude Faster: Tricks, Shortcuts & Preparation Plan': 0,
    'AWS Cloud Workshop': 1999,
    'Start Web Development from Scratch': 39,
    'Build Your First App From Scratch': 39,
    'Kickstart your UI/UX Design Career': 0
  };
  if (eventCatalog[cleanName] !== undefined) {
    return eventCatalog[cleanName];
  }

  return 0;
};

const parseTeamInfo = (webinarName: string) => {
  if (!webinarName) {
    return {
      isTeam: false,
      programName: '',
      teamName: '',
      teamId: '',
      role: 'Individual',
      size: 1,
      amount: 0,
      status: 'pending'
    };
  }

  // Parse status tag (e.g. " | Status: approved")
  let status = 'pending';
  let workName = webinarName;
  const statusMatch = workName.match(/ \| Status: (\w+)/);
  if (statusMatch) {
    status = statusMatch[1].toLowerCase();
    workName = workName.replace(/ \| Status: \w+/, '');
  }

  let amount = 0;
  let cleanName = workName;
  if (workName.includes(' | Amount: ')) {
    const parts = workName.split(' | Amount: ');
    amount = parseFloat(parts[1].split(' | ')[0]) || 0;
    cleanName = parts[0];
  } else {
    amount = getPriceForProgram(workName);
  }

  if (!cleanName.includes(' | TeamID: ')) {
    const programName = cleanName.split(' | ')[0];
    return {
      isTeam: false,
      programName,
      teamName: '',
      teamId: '',
      role: 'Individual',
      size: 1,
      amount,
      status
    };
  }
  const parts = cleanName.split(' | ');
  const programName = parts[0];
  let teamName = '';
  let teamId = '';
  let role = 'Member';
  let size = 5;

  parts.forEach(p => {
    if (p.startsWith('Team: ')) teamName = p.substring(6);
    else if (p.startsWith('TeamID: ')) teamId = p.substring(8);
    else if (p.startsWith('Role: ')) role = p.substring(6);
    else if (p.startsWith('Size: ')) size = parseInt(p.substring(6)) || 5;
  });

  return {
    isTeam: true,
    programName,
    teamName,
    teamId,
    role,
    size,
    amount,
    status
  };
};

export default function RegistrationManager() {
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
      .from('webinar_registrations')
      .select('*')
      .order('registration_date', { ascending: false });

    if (error) {
      showToast(error.message, 'error');
      return;
    }

    const processed = (data || []).map(r => {
      const info = parseTeamInfo(r.webinar_name);
      return {
        ...r,
        amount: info.amount,
        regStatus: info.status   // use regStatus to avoid collision with any DB status column
      };
    });

    setRegistrations(processed);
  };

  useEffect(() => {
    fetchRegistrations();
    const channel = supabase
      .channel('public:webinar_registrations')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'webinar_registrations' }, () => {
        fetchRegistrations();
      })
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const updateStatus = async (id: string, newStatus: 'approved' | 'rejected', teamId?: string) => {
    const confirmUpdate = window.confirm(`Are you sure you want to mark this as ${newStatus}?`);
    if (!confirmUpdate) return;

    if (teamId) {
      const siblings = registrations.filter(r => {
        const info = parseTeamInfo(r.webinar_name);
        return info.isTeam && info.teamId === teamId;
      });

      for (const sib of siblings) {
        let newWebinarName = sib.webinar_name || '';
        if (newWebinarName.includes(' | Status: ')) {
          newWebinarName = newWebinarName.replace(/Status:\s*\w+/, `Status: ${newStatus}`);
        } else {
          newWebinarName = `${newWebinarName} | Status: ${newStatus}`;
        }

        const { error } = await supabase
          .from('webinar_registrations')
          .update({ webinar_name: newWebinarName })
          .eq('id', sib.id);

        if (error) {
          showToast(error.message, 'error');
          return;
        }
        // Admin approval only updates status. No email sent here.
      }
    } else {
      const { data: reg, error: fetchErr } = await supabase
        .from('webinar_registrations')
        .select('*')
        .eq('id', id)
        .single();

      if (fetchErr || !reg) {
        showToast(fetchErr ? fetchErr.message : 'Registration not found', 'error');
        return;
      }

      let newWebinarName = reg.webinar_name || '';
      if (newWebinarName.includes(' | Status: ')) {
        newWebinarName = newWebinarName.replace(/Status:\s*\w+/, `Status: ${newStatus}`);
      } else {
        newWebinarName = `${newWebinarName} | Status: ${newStatus}`;
      }

      const { error: updateErr } = await supabase
        .from('webinar_registrations')
        .update({ webinar_name: newWebinarName })
        .eq('id', id);

      if (updateErr) {
        showToast(updateErr.message, 'error');
        return;
      }
      // Admin approval only updates status. No email sent here.
    }

    showToast(
      newStatus === 'approved' 
        ? 'Registration Approved Successfully' 
        : 'Registration Rejected Successfully', 
      'success'
    );

    fetchRegistrations();
  };

  const teamMembersMap: Record<string, any[]> = {};
  registrations.forEach(r => {
    const info = parseTeamInfo(r.webinar_name);
    if (info.isTeam && info.teamId) {
      if (!teamMembersMap[info.teamId]) {
        teamMembersMap[info.teamId] = [];
      }
      teamMembersMap[info.teamId].push(r);
    }
  });

  const filteredRegistrations = registrations.filter((r) => {
    const info = parseTeamInfo(r.webinar_name);
    const matchesSearch = 
      r.full_name?.toLowerCase().includes(searchQuery.toLowerCase()) || 
      info.programName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      info.teamName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.email?.toLowerCase().includes(searchQuery.toLowerCase());
    
    let statusCategory = 'Pending';
    if (info.status === 'approved') {
      statusCategory = 'Approved';
    } else if (info.status === 'rejected') {
      statusCategory = 'Rejected';
    }
    // map reg.regStatus too
    if (r.regStatus === 'approved') statusCategory = 'Approved';
    else if (r.regStatus === 'rejected') statusCategory = 'Rejected';

    const matchesStatus = filterStatus === 'All' || statusCategory === filterStatus;
    const isMainRow = !info.isTeam || info.role === 'Leader';
    
    return matchesSearch && matchesStatus && isMainRow;
  });

  return (
    <div className="relative">
      {toast && (
        <div className={`fixed top-4 right-4 z-50 px-6 py-3 rounded-xl shadow-lg text-white font-semibold flex items-center gap-2 animate-in slide-in-from-top-2 ${toast.type === 'success' ? 'bg-green-600' : 'bg-red-600'}`}>
          {toast.message}
        </div>
      )}

      <div className="flex items-center justify-between mb-8">
        <h1 className="text-4xl font-bold">Manage Registrations</h1>
      </div>

      <div className="mb-6 p-6 border rounded-3xl bg-[#0D1426] border-[#1A2340] shadow-sm">
        <div className="grid md:grid-cols-2 gap-4">
          <div className="relative">
            <Search className="absolute left-4 top-3.5 text-gray-400" size={18} />
            <input
              type="text"
              placeholder="Search by name, email, or event..."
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
            <option value="Pending">Pending Verification</option>
            <option value="Approved">Approved</option>
            <option value="Rejected">Rejected</option>
          </select>
        </div>
      </div>

      <div className="space-y-4">
        {filteredRegistrations.map((reg: any) => {
          const info = parseTeamInfo(reg.webinar_name);
          return (
            <div
              key={reg.id}
              className="border border-[#1A2340] rounded-3xl p-6 flex flex-col lg:flex-row items-start lg:items-center justify-between bg-[#0D1426] gap-6 hover:border-[#1E2D4A] transition-colors shadow-sm"
            >
              <div className="flex-1 w-full">
                <div className="flex flex-wrap items-start justify-between gap-4 mb-3">
                  <div>
                    <h3 className="text-xl font-bold text-white mb-1">
                      {reg.full_name} {info.isTeam && <span className="text-xs font-semibold text-brand-pink ml-2">(Team Leader)</span>}
                    </h3>
                    <p className="text-brand-purple font-semibold text-sm">{info.programName}</p>
                    {info.isTeam ? (
                      <div className="flex flex-wrap gap-2 items-center mt-2">
                        <span className="px-2 py-0.5 rounded bg-brand-purple/20 text-brand-purple text-xs font-semibold">
                          Team of 5
                        </span>
                        <span className="text-xs text-white/70">
                          Team Name: <span className="font-bold text-brand-pink">{info.teamName}</span>
                        </span>
                        <span className="text-xs text-white/50">
                          (ID: {info.teamId})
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
                    reg.regStatus === 'approved'
                      ? 'bg-green-500/10 text-green-400 border-green-500/20'
                      : reg.regStatus === 'rejected'
                      ? 'bg-red-500/10 text-red-400 border-red-500/20'
                      : 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20'
                  }`}>
                    {reg.regStatus === 'approved' ? 'Approved' : reg.regStatus === 'rejected' ? 'Rejected' : 'Pending Verification'}
                  </div>
                </div>
                
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm text-white/60 mb-4 bg-[#050816] p-4 rounded-xl border border-[#1A2340]">
                  <div>
                    <span className="block text-xs uppercase tracking-wider text-white/40 mb-1">Email</span>
                    <span className="truncate block" title={reg.email}>{reg.email}</span>
                  </div>
                  <div>
                    <span className="block text-xs uppercase tracking-wider text-white/40 mb-1">Phone</span>
                    {reg.phone}
                  </div>
                  <div>
                    <span className="block text-xs uppercase tracking-wider text-white/40 mb-1">College</span>
                    <span className="truncate block" title={reg.college_name}>{reg.college_name || '-'}</span>
                  </div>
                  <div>
                    <span className="block text-xs uppercase tracking-wider text-white/40 mb-1">Date</span>
                    {new Date(reg.registration_date || reg.created_at || Date.now()).toLocaleDateString()}
                  </div>
                </div>
                
                <div className="flex flex-wrap items-center gap-4">
                  <span className="px-3 py-1.5 bg-[#1A2340] border border-[#1E2D4A] rounded-lg text-sm font-semibold text-white/80">
                    Amount: <span className={Number(reg.amount) === 0 ? 'text-green-400' : 'text-brand-pink'}>
                      {Number(reg.amount) === 0 ? 'FREE' : `₹${Number(reg.amount).toLocaleString('en-IN')}`}
                    </span>
                  </span>
                  
                  {reg.payment_screenshot && (
                    <a
                      href={reg.payment_screenshot}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center gap-2 text-sm text-blue-400 hover:text-blue-300 transition-colors bg-blue-500/10 px-3 py-1.5 rounded-lg"
                    >
                      <ExternalLink size={14} /> View Screenshot
                    </a>
                  )}
                </div>

                {info.isTeam && (
                  <div className="mt-6 p-6 rounded-xl border border-brand-purple/20 bg-brand-purple/5">
                    <h4 className="text-lg font-bold text-white mb-2">{info.teamName || 'Unnamed Team'}</h4>
                    <div className="text-xs text-white/50 mb-2">Total Members: {info.size}</div>
                    <div className="w-full h-px bg-white/10 my-4" />
                    
                    {/* Team Leader */}
                    <div className="space-y-1 mb-6">
                      <div className="font-bold text-brand-pink text-sm uppercase tracking-wider mb-3">Team Leader</div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-y-2 text-sm">
                        <div><span className="text-white/40 inline-block w-24">Name</span> <span className="text-white">{reg.full_name}</span></div>
                        <div><span className="text-white/40 inline-block w-24">Email</span> <span className="text-white">{reg.email}</span></div>
                        <div><span className="text-white/40 inline-block w-24">Phone</span> <span className="text-white">{reg.phone}</span></div>
                        <div><span className="text-white/40 inline-block w-24">College</span> <span className="text-white">{reg.college_name || 'N/A'}</span></div>
                        <div><span className="text-white/40 inline-block w-24">Department</span> <span className="text-white">{reg.department || 'N/A'}</span></div>
                        <div><span className="text-white/40 inline-block w-24">Year</span> <span className="text-white">{reg.year || 'N/A'}</span></div>
                        <div><span className="text-white/40 inline-block w-24">Program</span> <span className="text-white">{info.programName}</span></div>
                      </div>
                    </div>

                    {((teamMembersMap[info.teamId] || [])
                      .filter(m => parseTeamInfo(m.webinar_name).role !== 'Leader')
                      .sort((a, b) => a.webinar_name.localeCompare(b.webinar_name))
                    ).map((member: any, mIdx: number) => {
                      const memberInfo = parseTeamInfo(member.webinar_name);
                      return (
                        <div key={member.id}>
                          <div className="w-full border-t border-dashed border-white/20 my-6" />
                          <div className="space-y-1 mb-6">
                            <div className="font-bold text-white text-sm uppercase tracking-wider mb-3">
                              {memberInfo.role || `Member ${mIdx + 2}`}
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-y-2 text-sm">
                              <div><span className="text-white/40 inline-block w-24">Name</span> <span className="text-white">{member.full_name || 'N/A'}</span></div>
                              <div><span className="text-white/40 inline-block w-24">Email</span> <span className="text-white">{member.email || 'N/A'}</span></div>
                              <div><span className="text-white/40 inline-block w-24">Phone</span> <span className="text-white">{member.phone || 'N/A'}</span></div>
                              <div><span className="text-white/40 inline-block w-24">College</span> <span className="text-white">{member.college_name || 'N/A'}</span></div>
                              <div><span className="text-white/40 inline-block w-24">Department</span> <span className="text-white">{member.department || 'N/A'}</span></div>
                              <div><span className="text-white/40 inline-block w-24">Year</span> <span className="text-white">{member.year || 'N/A'}</span></div>
                              <div><span className="text-white/40 inline-block w-24">Program</span> <span className="text-white">{info.programName}</span></div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {reg.regStatus === 'pending' && (
                <div className="flex lg:flex-col gap-3 shrink-0 w-full lg:w-auto border-t lg:border-t-0 lg:border-l border-[#1A2340] pt-4 lg:pt-0 lg:pl-6">
                  <button
                    onClick={() => updateStatus(reg.id, 'approved', info.isTeam ? info.teamId : undefined)}
                    className="flex-1 lg:flex-none flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-green-500/20 text-green-400 bg-green-500/10 hover:bg-green-500/20 hover:text-green-300 transition-all font-semibold text-sm"
                  >
                    <CheckCircle size={16} /> Approve
                  </button>
                  <button
                    onClick={() => updateStatus(reg.id, 'rejected', info.isTeam ? info.teamId : undefined)}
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
