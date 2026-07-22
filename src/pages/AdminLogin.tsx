import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { Loader2 } from 'lucide-react';

export default function AdminLogin() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleLogin = async () => {
    if (!email || !password) {
      setError('Please enter both email and password');
      return;
    }

    setLoading(true);
    setError('');

    const { error: authError } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (authError) {
      setError(authError.message);
      setLoading(false);
    } else {
      setLoading(false);
      navigate('/dashboard');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-[#050816] text-[#F8FAFC]">
      <div className="w-full max-w-md rounded-3xl border p-8 bg-[#0D1426] border-[#1A2340] shadow-xl">
        <h1 className="text-3xl font-bold mb-8 text-center">Admin Login</h1>

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm">
            {error}
          </div>
        )}

        <input
          type="email"
          placeholder="Email"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            setError('');
          }}
          className="w-full border rounded-xl px-4 py-3 mb-4 bg-[#050816] text-white border-[#1E2D4A] placeholder:text-gray-500 outline-none focus:border-brand-purple focus:ring-2 focus:ring-brand-purple/20 transition-all"
        />

        <input
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) => {
            setPassword(e.target.value);
            setError('');
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              handleLogin();
            }
          }}
          className="w-full border rounded-xl px-4 py-3 mb-6 bg-[#050816] text-white border-[#1E2D4A] placeholder:text-gray-500 outline-none focus:border-brand-purple focus:ring-2 focus:ring-brand-purple/20 transition-all"
        />

        <button
          onClick={handleLogin}
          disabled={loading}
          className="w-full py-3 rounded-xl text-white font-bold bg-gradient-to-r from-brand-purple to-brand-pink hover:opacity-90 active:scale-[0.98] transition-all flex items-center justify-center disabled:opacity-50"
        >
          {loading ? <Loader2 size={18} className="animate-spin" /> : 'Login'}
        </button>
      </div>
    </div>
  );
}