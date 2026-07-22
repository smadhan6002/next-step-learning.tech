import { useState } from 'react';
import { supabase } from '../../../lib/supabase';
import { Upload, X, Loader2 } from 'lucide-react';

interface ImageUploaderProps {
  value: string;
  onChange: (url: string) => void;
  onError: (error: string) => void;
}

export default function ImageUploader({ value, onChange, onError }: ImageUploaderProps) {
  const [uploading, setUploading] = useState(false);

  const handleUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    try {
      if (!event.target.files || event.target.files.length === 0) {
        return;
      }
      setUploading(true);
      const file = event.target.files[0];
      const fileExt = file.name.split('.').pop();
      const fileName = `${Math.random()}.${fileExt}`;
      const filePath = `internships/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from('images')
        .upload(filePath, file);

      if (uploadError) {
        throw uploadError;
      }

      const { data } = supabase.storage.from('images').getPublicUrl(filePath);
      onChange(data.publicUrl);
    } catch (error: any) {
      onError(error.message || 'Error uploading image');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="flex flex-col mb-6">
      <label className="text-xs text-gray-400 mb-2 ml-1">Banner Image *</label>
      
      {value ? (
        <div className="relative h-48 rounded-xl border border-[#1E2D4A] overflow-hidden group">
          <img src={value} alt="Preview" className="w-full h-full object-cover" />
          <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
            <button
              onClick={() => onChange('')}
              className="p-3 bg-red-500/20 text-red-400 rounded-full hover:bg-red-500/40 transition-colors"
            >
              <X size={24} />
            </button>
          </div>
        </div>
      ) : (
        <div className="relative h-48 rounded-xl border-2 border-dashed border-[#1E2D4A] flex flex-col items-center justify-center bg-[#050816] hover:border-brand-purple/50 transition-colors">
          {uploading ? (
            <Loader2 size={32} className="animate-spin text-brand-purple mb-2" />
          ) : (
            <Upload size={32} className="text-gray-500 mb-2" />
          )}
          <span className="text-sm text-gray-400">{uploading ? 'Uploading...' : 'Click to upload image'}</span>
          <input
            type="file"
            accept="image/*"
            onChange={handleUpload}
            disabled={uploading}
            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer disabled:cursor-not-allowed"
          />
        </div>
      )}
    </div>
  );
}
