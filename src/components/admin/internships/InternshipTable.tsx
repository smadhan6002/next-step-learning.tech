import { useState } from 'react';
import { Search, Edit2, Trash2, Eye } from 'lucide-react';
import { Internship, InternshipFormData } from './types';
import ViewInternshipModal from './ViewInternshipModal';

interface InternshipTableProps {
  internships: Internship[];
  isLoading: boolean;
  onEdit: (data: InternshipFormData, id: number) => void;
  onDelete: (id: number, title: string) => void;
}

export default function InternshipTable({ internships, isLoading, onEdit, onDelete }: InternshipTableProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState('All');
  
  const [viewModalData, setViewModalData] = useState<{ isOpen: boolean; internship: Internship | null }>({
    isOpen: false,
    internship: null
  });

  const filteredInternships = internships.filter(c => {
    const matchesSearch = c.title.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = filterStatus === 'All' || c.status === filterStatus;
    return matchesSearch && matchesStatus;
  });

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'Open': return 'bg-blue-500/10 text-blue-400 border-blue-500/20';
      case 'Coming Soon': return 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20';
      case 'Closed': return 'bg-red-500/10 text-red-400 border-red-500/20';
      default: return 'bg-gray-500/10 text-gray-400 border-gray-500/20';
    }
  };

  const handleEditClick = (internship: Internship) => {
    const plansRows = internship.internship_plans || [];
    
    const formData: InternshipFormData = {
      internship_type: internship.internship_type,
      title: internship.title,
      subtitle: internship.subtitle,
      description: internship.description,
      status: internship.status,
      image: internship.image,
      plans: plansRows.map(p => ({
        id: p.id,
        duration_name: p.duration_name,
        team_size: p.team_size,
        individual_price: p.individual_price,
        team_price: p.team_price || '',
        features: p.features,
      }))
    };
    
    onEdit(formData, internship.id);
  };

  return (
    <div>
      <ViewInternshipModal 
        isOpen={viewModalData.isOpen} 
        internship={viewModalData.internship}
        onClose={() => setViewModalData({ isOpen: false, internship: null })} 
      />

      <div className="mb-6 p-6 border rounded-3xl bg-[#0D1426] border-[#1A2340] shadow-sm">
        <div className="grid md:grid-cols-2 gap-4">
          <div className="relative">
            <Search className="absolute left-4 top-3.5 text-gray-400" size={18} />
            <input
              type="text"
              placeholder="Search Internships..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full border border-[#1E2D4A] rounded-xl pl-12 pr-4 py-3 bg-[#050816] text-white placeholder-gray-400 outline-none focus:border-brand-purple focus:ring-2 focus:ring-brand-purple/20 transition-all shadow-inner"
            />
          </div>
          <select
            value={filterStatus}
            onChange={e => setFilterStatus(e.target.value)}
            className="w-full border border-[#1E2D4A] rounded-xl px-4 py-3 bg-[#050816] text-white outline-none focus:border-brand-purple focus:ring-2 focus:ring-brand-purple/20 transition-all shadow-inner appearance-none bg-no-repeat bg-[url('data:image/svg+xml;charset=US-ASCII,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22292.4%22%20height%3D%22292.4%22%3E%3Cpath%20fill%3D%22%23FFFFFF%22%20d%3D%22M287%2069.4a17.6%2017.6%200%200%200-13-5.4H18.4c-5%200-9.3%201.8-12.9%205.4A17.6%2017.6%200%200%200%200%2082.2c0%205%201.8%209.3%205.4%2012.9l128%20127.9c3.6%203.6%207.8%205.4%2012.8%205.4s9.2-1.8%2012.8-5.4L287%2095c3.5-3.5%205.4-7.8%205.4-12.8%200-5-1.9-9.2-5.5-12.8z%22%2F%3E%3C%2Fsvg%3E')] bg-[length:12px_12px] bg-[position:right_16px_center] pr-10"
          >
            <option value="All">All Statuses</option>
            <option value="Open">Open</option>
            <option value="Coming Soon">Coming Soon</option>
            <option value="Closed">Closed</option>
          </select>
        </div>
      </div>

      {isLoading ? (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map(i => (
            <div key={i} className="animate-pulse border border-[#1A2340] rounded-3xl h-64 bg-[#0D1426]" />
          ))}
        </div>
      ) : filteredInternships.length === 0 ? (
        <div className="py-20 text-center flex flex-col items-center justify-center border border-[#1A2340] rounded-3xl bg-[#0D1426] shadow-sm">
          <div className="w-16 h-16 bg-brand-purple/10 text-brand-purple rounded-full flex items-center justify-center mb-4">
            <Search size={32} />
          </div>
          <h3 className="text-xl font-bold text-white mb-2">No Internships Found</h3>
          <p className="text-gray-400">Try adjusting your search or filter to find what you're looking for.</p>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-6">
          {filteredInternships.map(internship => {
            const plansCount = internship.internship_plans?.length || 0;
            return (
              <div key={internship.id} className="border border-[#1A2340] rounded-3xl flex flex-col bg-[#0D1426] hover:border-[#1E2D4A] transition-colors shadow-sm overflow-hidden">
                <div className="relative h-48 bg-[#050816]">
                  <img
                    src={internship.image || 'https://images.pexels.com/photos/3184291/pexels-photo-3184291.jpeg?auto=compress&cs=tinysrgb&w=900'}
                    alt={internship.title}
                    className="w-full h-full object-cover opacity-60"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0D1426] to-transparent" />
                  <div className="absolute bottom-4 left-5 right-5">
                    <div className="inline-flex px-2 py-1 rounded bg-brand-purple/20 text-brand-pink text-[10px] font-bold uppercase tracking-widest mb-2">
                      {internship.internship_type}
                    </div>
                    <h3 className="text-xl font-bold text-white leading-tight">{internship.title}</h3>
                  </div>
                </div>

                <div className="p-5 flex flex-col flex-1">
                  <p className="text-sm font-semibold text-white/90 mb-4">{internship.subtitle}</p>
                  
                  <div className="bg-[#050816] p-3 rounded-xl border border-[#1A2340] mb-4">
                    <p className="text-xs text-gray-400 mb-1">Configured Plans</p>
                    <p className="text-lg font-bold text-white">{plansCount} {plansCount === 1 ? 'Plan' : 'Plans'}</p>
                  </div>

                  <div className="flex gap-2 text-xs mb-4 mt-auto">
                    <span className={`px-2.5 py-1 rounded-lg font-bold border ${getStatusBadge(internship.status)}`}>
                      Status: {internship.status}
                    </span>
                  </div>

                  <div className="pt-4 flex gap-3 justify-end border-t border-[#1A2340]">
                    <button 
                      onClick={() => setViewModalData({ isOpen: true, internship })} 
                      className="p-3 rounded-xl border border-[#1A2340] text-gray-400 hover:text-white hover:bg-white/10 hover:border-white/30 transition-all focus:outline-none"
                      title="View Internship"
                    >
                      <Eye size={18} />
                    </button>
                    <button onClick={() => handleEditClick(internship)} className="p-3 rounded-xl border border-[#1A2340] text-blue-400 hover:text-blue-300 hover:bg-blue-500/10 hover:border-blue-500/30 transition-all focus:outline-none" title="Edit Internship">
                      <Edit2 size={18} />
                    </button>
                    <button onClick={() => onDelete(internship.id, internship.title)} className="p-3 rounded-xl border border-red-500/20 text-red-400 bg-red-500/10 hover:bg-red-500/20 hover:text-red-300 transition-all focus:outline-none" title="Delete Internship">
                      <Trash2 size={18} />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
