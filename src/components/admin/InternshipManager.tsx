import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { Plus } from 'lucide-react';
import { Internship, InternshipFormData } from './internships/types';
import InternshipTable from './internships/InternshipTable';
import InternshipForm from './internships/InternshipForm';
import DeleteDialog from './internships/DeleteDialog';

export default function InternshipManager() {
  const navigate = useNavigate();
  const [internships, setInternships] = useState<Internship[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  const [editingInternshipData, setEditingInternshipData] = useState<InternshipFormData | undefined>(undefined);
  const [editingInternshipId, setEditingInternshipId] = useState<number | undefined>(undefined);
  
  const [deleteDialog, setDeleteDialog] = useState<{ isOpen: boolean; id: number | null; title: string | null; isDeleting: boolean }>({
    isOpen: false,
    id: null,
    title: null,
    isDeleting: false
  });

  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const verifySession = async () => {
    const { data: { user }, error } = await supabase.auth.getUser();
    if (error || !user) {
      navigate('/admin');
      return false;
    }
    return true;
  };

  const fetchInternships = async () => {
    setLoading(true);
    const isVerified = await verifySession();
    if (!isVerified) return;

    const { data, error } = await supabase
      .from('internships')
      .select('*, internship_plans(*)')
      .order('created_at', { ascending: true });
      
    if (error) {
      showToast('Failed to fetch internships. ' + error.message, 'error');
    } else {
      // Sort plans by plan_order for each internship
      const formattedData = (data as Internship[]).map(internship => {
        if (internship.internship_plans) {
          internship.internship_plans.sort((a, b) => a.plan_order - b.plan_order);
        }
        return internship;
      });
      setInternships(formattedData);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchInternships();
  }, []);

  const handleSave = async (formData: InternshipFormData) => {
    const isVerified = await verifySession();
    if (!isVerified) return;

    setIsSubmitting(true);
    
    // Ensure we have at least one plan
    if (formData.plans.length === 0) {
      showToast('At least one plan is required.', 'error');
      setIsSubmitting(false);
      return;
    }

    try {
      if (editingInternshipId) {
        // 1. Update the parent internship
        const internshipPayload = {
          internship_type: formData.internship_type,
          title: formData.title,
          subtitle: formData.subtitle,
          description: formData.description,
          status: formData.status,
          domains: formData.domains || null,
          image: formData.image || 'https://images.pexels.com/photos/3184291/pexels-photo-3184291.jpeg?auto=compress&cs=tinysrgb&w=900',
        };

        const { error: updateError } = await supabase
          .from('internships')
          .update(internshipPayload)
          .eq('id', editingInternshipId);
          
        if (updateError) {
          console.error("Supabase Internship Update Error:", updateError);
          throw updateError;
        }

        // 2. Safely replace plans: delete existing ones and re-insert new ones
        const { error: deletePlansError } = await supabase
          .from('internship_plans')
          .delete()
          .eq('internship_id', editingInternshipId);
          
        if (deletePlansError) {
          console.error("Supabase Plans Delete Error:", deletePlansError);
          throw deletePlansError;
        }

        const plansPayload = formData.plans.map((plan, index) => ({
          internship_id: editingInternshipId,
          plan_order: index + 1,
          duration_name: plan.duration_name,
          team_size: plan.team_size,
          individual_price: Number(plan.individual_price),
          team_price: plan.team_price ? Number(plan.team_price) : null,
          features: plan.features,
        }));

        if (plansPayload.length > 0) {
          const { error: insertPlansError } = await supabase
            .from('internship_plans')
            .insert(plansPayload);
            
          if (insertPlansError) {
            console.error("Supabase Plans Insert Error:", insertPlansError);
            throw insertPlansError;
          }
        }

        showToast('Internship Updated Successfully', 'success');
      } else {
        // Insert new internship
        const internshipPayload = {
          internship_type: formData.internship_type,
          title: formData.title,
          subtitle: formData.subtitle,
          description: formData.description,
          status: formData.status,
          domains: formData.domains || null,
          image: formData.image || 'https://images.pexels.com/photos/3184291/pexels-photo-3184291.jpeg?auto=compress&cs=tinysrgb&w=900',
        };

        const { data: insertedInternship, error: internshipError } = await supabase
          .from('internships')
          .insert(internshipPayload)
          .select()
          .single();

        if (internshipError) {
          console.error("Supabase Internship Insert Error:", internshipError);
          throw internshipError;
        }

        const internshipId = insertedInternship.id;

        // Insert pricing plans
        const plansPayload = formData.plans.map((plan, index) => ({
          internship_id: internshipId,
          plan_order: index + 1,
          duration_name: plan.duration_name,
          team_size: plan.team_size,
          individual_price: Number(plan.individual_price),
          team_price: plan.team_price ? Number(plan.team_price) : null,
          features: plan.features,
        }));

        if (plansPayload.length > 0) {
          const { error: plansError } = await supabase
            .from('internship_plans')
            .insert(plansPayload);

          if (plansError) {
            console.error("Supabase Plans Insert Error:", plansError);
            // Delete parent to prevent orphan records if plans fail
            await supabase.from('internships').delete().eq('id', internshipId);
            throw plansError;
          }
        }
        
        showToast('Internship Added Successfully', 'success');
      }

      setShowForm(false);
      setEditingInternshipId(undefined);
      fetchInternships();
    } catch (error: any) {
      if (error.code === '42501' || error.message?.includes('row-level security')) {
        showToast('Permission Denied. You are not authorized for this action.', 'error');
      } else {
        showToast(error.message || 'An error occurred during save.', 'error');
      }
    }
    
    setIsSubmitting(false);
  };

  const confirmDelete = async () => {
    if (!deleteDialog.id) return;
    
    const isVerified = await verifySession();
    if (!isVerified) return;

    setDeleteDialog(prev => ({ ...prev, isDeleting: true }));
    
    // Explicitly delete plans first if ON DELETE CASCADE is not set up in the database
    await supabase.from('internship_plans').delete().eq('internship_id', deleteDialog.id);
    
    // Then delete the internship record
    const { error } = await supabase.from('internships').delete().eq('id', deleteDialog.id);
    
    if (error) {
      if (error.code === '42501' || error.message.includes('row-level security')) {
        showToast('Permission Denied. You are not authorized to delete this internship.', 'error');
      } else {
        showToast(error.message, 'error');
      }
      setDeleteDialog(prev => ({ ...prev, isDeleting: false }));
    } else {
      showToast('Internship Deleted Successfully', 'success');
      setDeleteDialog({ isOpen: false, id: null, title: null, isDeleting: false });
      fetchInternships();
    }
  };

  const handleEdit = (internshipData: InternshipFormData, internshipId: number) => {
    setEditingInternshipId(internshipId);
    setEditingInternshipData(internshipData);
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = (id: number, title: string) => {
    setDeleteDialog({ isOpen: true, id, title, isDeleting: false });
  };

  return (
    <div className="relative">
      {/* Toast Notification */}
      {toast && (
        <div className={`fixed top-4 right-4 z-50 px-6 py-3 rounded-xl shadow-lg text-white font-semibold flex items-center gap-2 animate-in slide-in-from-top-2 ${toast.type === 'success' ? 'bg-green-600' : 'bg-red-600'}`}>
          {toast.message}
        </div>
      )}

      {/* Delete Dialog */}
      <DeleteDialog
        isOpen={deleteDialog.isOpen}
        title={deleteDialog.title || ''}
        isDeleting={deleteDialog.isDeleting}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteDialog({ isOpen: false, id: null, title: null, isDeleting: false })}
      />

      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-4xl font-bold text-white">Manage Internships</h1>
        <button
          onClick={() => {
            setEditingInternshipId(undefined);
            setEditingInternshipData(undefined);
            setShowForm(true);
          }}
          className="px-5 py-3 rounded-xl text-white bg-gradient-to-r from-brand-purple to-brand-pink font-bold shadow-md hover:opacity-90 active:scale-95 transition-all flex items-center"
        >
          <Plus size={20} className="mr-2" />
          Add Internship
        </button>
      </div>

      {/* Content */}
      {showForm ? (
        <InternshipForm
          initialData={editingInternshipData}
          onSubmit={handleSave}
          onCancel={() => setShowForm(false)}
          isSubmitting={isSubmitting}
        />
      ) : (
        <InternshipTable
          internships={internships}
          isLoading={loading}
          onEdit={handleEdit}
          onDelete={handleDelete}
        />
      )}
    </div>
  );
}
