import { useEffect, useState } from 'react';
import { Shield } from '@gravity-ui/icons';
import { adminApi, getApiBase, setAuthToken } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export function LoginPage({ onSuccess }: { onSuccess: () => void }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [googleRedirecting, setGoogleRedirecting] = useState(false);

  useEffect(() => {
    const errParam = new URLSearchParams(window.location.search).get('error');
    if (errParam) setError(errParam);
  }, []);

  function handleGoogleAdminLogin() {
    if (googleRedirecting) return;
    setGoogleRedirecting(true);
    window.location.href = `${getApiBase()}/api/auth/google?redirectTo=${encodeURIComponent('/admin')}`;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await adminApi.login(email, password);
      if (res.token) {
        setAuthToken(res.token);
        onSuccess();
      }
    } catch (err: any) {
      setError(err?.message || 'Sign in failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#0E0E10] flex items-center justify-center p-4">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md bg-[#1A1A1E] border border-white/10 rounded-2xl p-6 sm:p-8 shadow-2xl space-y-5"
      >
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#3B5EFF]/15 border border-[#3B5EFF]/30 flex items-center justify-center text-[#3B5EFF]">
            <Shield className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-white font-display">Fregoro Admin</h1>
            <p className="text-xs font-mono text-[#8C8C96]">Staff & Super Admin Portal</p>
          </div>
        </div>

        {error && (
          <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-xs font-mono text-red-400">
            {error}
          </div>
        )}

        <div className="space-y-3">
          <div className="space-y-1">
            <label className="text-xs font-mono text-[#8C8C96]">Admin / Staff Email</label>
            <Input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="gokul30sep@gmail.com"
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-mono text-[#8C8C96]">Password</label>
            <Input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
            />
          </div>
        </div>

        <Button type="submit" disabled={loading || googleRedirecting} className="w-full">
          {loading ? 'Verifying...' : 'Sign In to Admin'}
        </Button>

        <div className="relative flex items-center justify-center">
          <div className="w-full border-t border-white/10" />
          <span className="px-3 bg-[#1A1A1E] text-[10px] font-mono uppercase tracking-widest text-[#8C8C96] shrink-0">
            or
          </span>
        </div>

        <button
          type="button"
          onClick={handleGoogleAdminLogin}
          disabled={googleRedirecting || loading}
          className="w-full py-2.5 px-4 rounded-lg bg-white hover:bg-[#F3F4F6] text-[#111827] border border-white/20 font-mono text-xs font-bold uppercase tracking-wider transition-all disabled:opacity-60 flex items-center justify-center gap-2.5 cursor-pointer"
        >
          <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="#4285F4"
              d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
            />
            <path
              fill="#34A853"
              d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
            />
            <path
              fill="#FBBC05"
              d="M5.27 14.29c-.24-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
            />
            <path
              fill="#EA4335"
              d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
            />
          </svg>
          <span>{googleRedirecting ? 'Connecting to Google...' : 'Continue with Google'}</span>
        </button>

        <div className="text-center pt-1">
          <a href="/" className="text-xs font-mono text-[#8C8C96] hover:text-white">
            ← Return to Fregoro Storefront
          </a>
        </div>
      </form>
    </div>
  );
}
