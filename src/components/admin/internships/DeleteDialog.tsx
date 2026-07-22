import { AlertTriangle, X, Loader2 } from 'lucide-react';

interface DeleteDialogProps {
  isOpen: boolean;
  title: string;
  isDeleting: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export default function DeleteDialog({ isOpen, title, isDeleting, onConfirm, onCancel }: DeleteDialogProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in">
      <div className="w-full max-w-md bg-[#0D1426] border border-[#1A2340] rounded-3xl shadow-2xl overflow-hidden animate-in zoom-in-95">
        <div className="flex items-center justify-between p-6 border-b border-[#1A2340]">
          <div className="flex items-center gap-3 text-red-400">
            <AlertTriangle size={24} />
            <h3 className="text-lg font-bold">Confirm Deletion</h3>
          </div>
          <button onClick={onCancel} className="text-gray-500 hover:text-gray-300 transition-colors">
            <X size={20} />
          </button>
        </div>
        
        <div className="p-6">
          <p className="text-gray-300 mb-2">Are you sure you want to delete this internship?</p>
          <p className="text-sm font-semibold text-white bg-[#050816] p-3 rounded-xl border border-[#1E2D4A] mb-6 line-clamp-2">
            {title}
          </p>
          <p className="text-xs text-red-400/80">This action cannot be undone.</p>
        </div>
        
        <div className="flex gap-3 p-6 pt-0">
          <button 
            onClick={onCancel}
            disabled={isDeleting}
            className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-white/70 border border-[#1E2D4A] hover:bg-white/5 transition-all focus:outline-none"
          >
            Cancel
          </button>
          <button 
            onClick={onConfirm}
            disabled={isDeleting}
            className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-white bg-red-600 hover:bg-red-500 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {isDeleting ? <Loader2 size={16} className="animate-spin" /> : 'Delete Internship'}
          </button>
        </div>
      </div>
    </div>
  );
}
