import { useState } from 'react';
import { Shield } from '@gravity-ui/icons';
import { adminApi, setAuthToken } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export function LoginPage({ onSuccess }: { onSuccess: () => void }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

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

        <Button type="submit" disabled={loading} className="w-full">
          {loading ? 'Verifying...' : 'Sign In to Admin'}
        </Button>

        <div className="text-center pt-1">
          <a href="/" className="text-xs font-mono text-[#8C8C96] hover:text-white">
            ← Return to Fregoro Storefront
          </a>
        </div>
      </form>
    </div>
  );
}
