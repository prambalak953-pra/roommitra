import { useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { apiRequest } from '../api';
import type { Language, User, UserRole } from '../types';

interface AuthPageProps {
  lang: Language;
  onAuthenticated: (token: string, user: User) => void;
  onShowToast: (msg: string, type?: 'info' | 'error') => void;
}

export function AuthPage({ lang, onAuthenticated, onShowToast }: AuthPageProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [role, setRole] = useState<'student' | 'landlord'>('student');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [collegeOrCity, setCollegeOrCity] = useState('Bhopal');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);

    try {
      if (mode === 'login') {
        const res = await apiRequest<{ token: string; user: User }>('/api/auth/login', {
          method: 'POST',
          body: { identifier: email, password },
        });
        onAuthenticated(res.token, res.user);
        onShowToast(`Welcome back, ${res.user.name}!`);
      } else {
        const res = await apiRequest<{ token: string; user: User }>('/api/auth/register', {
          method: 'POST',
          body: {
            name,
            email,
            phone,
            collegeOrCity,
            role: role as UserRole,
            password,
          },
        });
        onAuthenticated(res.token, res.user);
        onShowToast('Account created! Verify your phone in Profile for instant owner trust.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setBusy(false);
    }
  };

  const prefillProfileTemplate = (targetRole: 'student' | 'landlord') => {
    setMode('register');
    setRole(targetRole);
    const suffix = Math.floor(100 + Math.random() * 900);
    if (targetRole === 'student') {
      setName('Rohan Deshmukh');
      setEmail(`rohan.student${suffix}@example.in`);
      setPhone('+91 98261 44512');
      setCollegeOrCity('MANIT Bhopal');
    } else {
      setName('Vikram Malhotra');
      setEmail(`vikram.owner${suffix}@example.in`);
      setPhone('+91 94251 88320');
      setCollegeOrCity('MP Nagar, Bhopal');
    }
    setPassword('');
    setError(null);
  };

  return (
    <main className="max-w-lg mx-auto px-4 py-12">
      <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-[#0F172A]">
            {mode === 'login'
              ? lang === 'hi'
                ? 'RoomMitra में लॉगिन करें'
                : 'Sign in to RoomMitra'
              : lang === 'hi'
              ? 'नया खाता बनाएं'
              : 'Create your RoomMitra account'}
          </h1>
          <p className="text-xs text-slate-500 mt-1 flex items-center justify-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-[#2563EB]" />
            <span>Scrypt password security · Verified phone &amp; owner badges</span>
          </p>
        </div>

        <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError(null);
            }}
            className={`py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
              mode === 'login' ? 'bg-white text-[#0F172A] shadow-sm' : 'text-slate-600'
            }`}
          >
            {lang === 'hi' ? 'लॉगिन' : 'Sign In'}
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setError(null);
            }}
            className={`py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
              mode === 'register' ? 'bg-white text-[#0F172A] shadow-sm' : 'text-slate-600'
            }`}
          >
            {lang === 'hi' ? 'रजिस्टर करें' : 'Create Account'}
          </button>
        </div>

        {error && (
          <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'register' && (
            <>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1.5">
                  I am joining as
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setRole('student')}
                    className={`py-2.5 px-3 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                      role === 'student'
                        ? 'bg-blue-50 border-[#2563EB] text-[#2563EB]'
                        : 'bg-white border-slate-200 text-slate-700'
                    }`}
                  >
                    Student (Looking for Room)
                  </button>
                  <button
                    type="button"
                    onClick={() => setRole('landlord')}
                    className={`py-2.5 px-3 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                      role === 'landlord'
                        ? 'bg-blue-50 border-[#2563EB] text-[#2563EB]'
                        : 'bg-white border-slate-200 text-slate-700'
                    }`}
                  >
                    Landlord (List Rooms)
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Aarav Sharma"
                  className="w-full px-3 py-2.5 text-sm bg-[#F8FAFC] border border-slate-200 rounded-lg focus:outline-none focus:border-[#2563EB]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Mobile Number
                  </label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98260 00000"
                    className="w-full px-3 py-2.5 text-sm bg-[#F8FAFC] border border-slate-200 rounded-lg font-mono focus:outline-none focus:border-[#2563EB]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    {role === 'student' ? 'College / Coaching' : 'Primary Area / City'}
                  </label>
                  <input
                    type="text"
                    value={collegeOrCity}
                    onChange={(e) => setCollegeOrCity(e.target.value)}
                    placeholder="MANIT Bhopal"
                    className="w-full px-3 py-2.5 text-sm bg-[#F8FAFC] border border-slate-200 rounded-lg focus:outline-none focus:border-[#2563EB]"
                  />
                </div>
              </div>
            </>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              {mode === 'login' ? 'Email or Mobile Number' : 'Email Address'}
            </label>
            <input
              type={mode === 'login' ? 'text' : 'email'}
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="student@example.in"
              className="w-full px-3 py-2.5 text-sm bg-[#F8FAFC] border border-slate-200 rounded-lg focus:outline-none focus:border-[#2563EB]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Password</label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 6 characters"
              className="w-full px-3 py-2.5 text-sm bg-[#F8FAFC] border border-slate-200 rounded-lg focus:outline-none focus:border-[#2563EB]"
            />
          </div>

          <button
            type="submit"
            disabled={busy}
            className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-[#2563EB] rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors cursor-pointer"
          >
            {busy
              ? 'Please wait...'
              : mode === 'login'
              ? 'Sign In'
              : `Register as ${role === 'landlord' ? 'Landlord' : 'Student'}`}
          </button>
        </form>

        <div className="pt-4 border-t border-slate-100">
          <p className="text-xs text-slate-500 mb-2">Quick-fill registration template (enter any password):</p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => prefillProfileTemplate('student')}
              className="px-3 py-1.5 text-xs font-medium bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-md cursor-pointer"
            >
              Sample Student Form
            </button>
            <button
              type="button"
              onClick={() => prefillProfileTemplate('landlord')}
              className="px-3 py-1.5 text-xs font-medium bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-md cursor-pointer"
            >
              Sample Landlord Form
            </button>
          </div>
        </div>
      </div>
    </main>
  );
}
