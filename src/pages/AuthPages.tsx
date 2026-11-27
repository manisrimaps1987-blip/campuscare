import React, { useEffect, useState } from 'react';
import { AlertCircle, ArrowRight, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../lib/api';
import { Link, useRouter } from '../lib/router';
import { DemoAccountSummary } from '../types';

export function LoginPage() {
  const { login, demoLogin, user } = useAuth();
  const { navigate } = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [demoLoading, setDemoLoading] = useState<string | null>(null);
  const [demoAccounts, setDemoAccounts] = useState<DemoAccountSummary[]>([]);

  useEffect(() => {
    if (user) {
      const target =
        user.role === 'admin'
          ? '/admin/dashboard'
          : user.role === 'staff'
          ? '/staff/dashboard'
          : '/student/dashboard';
      navigate(target, true);
    }
  }, [user, navigate]);

  useEffect(() => {
    apiRequest<{ accounts: DemoAccountSummary[] }>('/api/auth/demo-accounts')
      .then((res) => setDemoAccounts(res.accounts))
      .catch(() => {});
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!email.trim() || !password) {
      setError('Please enter both your email address and password.');
      return;
    }

    setSubmitting(true);
    try {
      const loggedIn = await login(email.trim(), password);
      const target =
        loggedIn.role === 'admin'
          ? '/admin/dashboard'
          : loggedIn.role === 'staff'
          ? '/staff/dashboard'
          : '/student/dashboard';
      navigate(target);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemo = async (role: 'student' | 'staff' | 'admin', demoEmail?: string) => {
    setError('');
    const key = demoEmail || role;
    setDemoLoading(key);
    try {
      const loggedIn = await demoLogin({ role, email: demoEmail });
      const target =
        loggedIn.role === 'admin'
          ? '/admin/dashboard'
          : loggedIn.role === 'staff'
          ? '/staff/dashboard'
          : '/student/dashboard';
      navigate(target);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Demo login failed.');
    } finally {
      setDemoLoading(null);
    }
  };

  const demoStudent = demoAccounts.find((a) => a.role === 'student');
  const demoStaffList = demoAccounts.filter((a) => a.role === 'staff');
  const demoAdmin = demoAccounts.find((a) => a.role === 'admin');

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-[1200px] mx-auto px-6 h-16 flex items-center justify-between">
          <Link
            to="/"
            className="text-lg font-display font-bold tracking-tight text-slate-950 flex items-center gap-2.5"
          >
            <span className="w-7 h-7 rounded-lg bg-blue-700 text-white flex items-center justify-center">
              <ShieldCheck className="w-4 h-4" />
            </span>
            <span>CampusCare</span>
          </Link>
          <Link to="/register" className="text-sm font-semibold text-blue-700 hover:text-blue-800">
            Register as Student
          </Link>
        </div>
      </header>

      <main className="flex-1 max-w-[1100px] w-full mx-auto px-6 py-10 lg:py-16 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Standard Sign In */}
        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-2xl p-6 sm:p-8">
          <h1 className="text-2xl font-display font-bold text-slate-950">Sign in to CampusCare</h1>
          <p className="text-sm text-slate-600 mt-1.5">
            Access your student, support staff, or campus administrator portal.
          </p>

          {error && (
            <div className="mt-5 p-3.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label htmlFor="login-email" className="block text-xs font-semibold text-slate-700 mb-1.5">
                University Email
              </label>
              <input
                id="login-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@campus.edu"
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
              />
            </div>

            <div>
              <label htmlFor="login-password" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Password
              </label>
              <input
                id="login-password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 px-4 rounded-lg bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white text-sm font-semibold transition-colors flex items-center justify-center gap-2"
            >
              <span>{submitting ? 'Signing in...' : 'Sign In'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <p className="mt-6 pt-5 border-t border-slate-100 text-xs text-slate-600 text-center">
            New student on campus?{' '}
            <Link to="/register" className="font-semibold text-blue-700 hover:text-blue-800">
              Create your student account
            </Link>
          </p>
        </div>

        {/* Demo Sandbox Access */}
        <div className="lg:col-span-6 bg-slate-950 text-white border border-slate-800 rounded-2xl p-6 sm:p-8">
          <p className="text-xs font-semibold text-blue-400">Live Demonstration Sandbox</p>
          <h2 className="text-xl font-display font-bold mt-1">
            Explore role portals with sample campus data
          </h2>
          <p className="text-xs text-slate-300 mt-2 leading-relaxed">
            Demo accounts are clearly separated from real user registrations and let you test real-time Socket.IO chat, notifications, assignment routing, and analytics immediately.
          </p>

          <div className="mt-6 space-y-3">
            <button
              type="button"
              disabled={demoLoading !== null}
              onClick={() => void handleDemo('student', demoStudent?.email)}
              className="w-full text-left p-4 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 transition-colors flex items-center justify-between gap-4"
            >
              <div className="min-w-0">
                <p className="text-sm font-semibold text-white">
                  Demo Student · {demoStudent?.name || 'Arjun Mehta'}
                </p>
                <p className="text-xs text-slate-400 mt-0.5 truncate">
                  {demoStudent?.email || 'arjun.mehta@campus.edu'} · Submit, track, chat & rate
                </p>
              </div>
              <span className="text-xs font-semibold text-blue-400 shrink-0">
                {demoLoading === (demoStudent?.email || 'student') ? 'Entering...' : 'Enter'}
              </span>
            </button>

            <button
              type="button"
              disabled={demoLoading !== null}
              onClick={() => void handleDemo('staff', demoStaffList[0]?.email)}
              className="w-full text-left p-4 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 transition-colors flex items-center justify-between gap-4"
            >
              <div className="min-w-0">
                <p className="text-sm font-semibold text-white">
                  Demo Staff · {demoStaffList[0]?.name || 'Priya Nair'} (
                  {demoStaffList[0]?.department || 'IT Support'})
                </p>
                <p className="text-xs text-slate-400 mt-0.5 truncate">
                  {demoStaffList[0]?.email || 'priya.nair@campus.edu'} · Update tasks & chat
                </p>
              </div>
              <span className="text-xs font-semibold text-blue-400 shrink-0">
                {demoLoading === (demoStaffList[0]?.email || 'staff') ? 'Entering...' : 'Enter'}
              </span>
            </button>

            <button
              type="button"
              disabled={demoLoading !== null}
              onClick={() => void handleDemo('admin', demoAdmin?.email)}
              className="w-full text-left p-4 rounded-xl bg-blue-900/40 hover:bg-blue-900/60 border border-blue-700/60 transition-colors flex items-center justify-between gap-4"
            >
              <div className="min-w-0">
                <p className="text-sm font-semibold text-white">
                  Demo Admin · {demoAdmin?.name || 'Dr. Elena Vance'}
                </p>
                <p className="text-xs text-blue-200 mt-0.5 truncate">
                  {demoAdmin?.email || 'admin.demo@campus.edu'} · Assign, analytics, heatmap & staff
                </p>
              </div>
              <span className="text-xs font-semibold text-white shrink-0">
                {demoLoading === (demoAdmin?.email || 'admin') ? 'Entering...' : 'Enter'}
              </span>
            </button>
          </div>

          {demoStaffList.length > 1 && (
            <div className="mt-5 pt-4 border-t border-slate-800">
              <p className="text-xs font-medium text-slate-400 mb-2">
                Other Department Demo Staff
              </p>
              <div className="flex flex-wrap gap-2">
                {demoStaffList.slice(1).map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    disabled={demoLoading !== null}
                    onClick={() => void handleDemo('staff', s.email)}
                    className="px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-xs text-slate-300 transition-colors"
                  >
                    {s.department}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

export function RegisterPage() {
  const { register, user } = useAuth();
  const { navigate } = useRouter();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [studentId, setStudentId] = useState('');
  const [phone, setPhone] = useState('');
  const [hostelOrBlock, setHostelOrBlock] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (user) {
      navigate('/student/dashboard', true);
    }
  }, [user, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (name.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (!email.includes('@')) {
      setError('Please enter a valid university email address.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      await register({
        name: name.trim(),
        email: email.trim(),
        password,
        studentId: studentId.trim(),
        phone: phone.trim(),
        hostelOrBlock: hostelOrBlock.trim(),
      });
      navigate('/student/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-[1200px] mx-auto px-6 h-16 flex items-center justify-between">
          <Link
            to="/"
            className="text-lg font-display font-bold tracking-tight text-slate-950 flex items-center gap-2.5"
          >
            <span className="w-7 h-7 rounded-lg bg-blue-700 text-white flex items-center justify-center">
              <ShieldCheck className="w-4 h-4" />
            </span>
            <span>CampusCare</span>
          </Link>
          <Link to="/login" className="text-sm font-semibold text-blue-700 hover:text-blue-800">
            Already registered? Sign In
          </Link>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-6 py-10">
        <div className="max-w-lg w-full bg-white border border-slate-200 rounded-2xl p-6 sm:p-8">
          <h1 className="text-2xl font-display font-bold text-slate-950">
            Student Registration
          </h1>
          <p className="text-sm text-slate-600 mt-1.5">
            Register with your college details to submit and track campus complaints.
          </p>

          {error && (
            <div className="mt-5 p-3.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Riya Sharma"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Student Roll / ID
                </label>
                <input
                  type="text"
                  value={studentId}
                  onChange={(e) => setStudentId(e.target.value)}
                  placeholder="CS-2026-0412"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                University Email
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="riya.sharma@campus.edu"
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Phone Number
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+1 (555) 234-5678"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Hostel / Academic Block
                </label>
                <input
                  type="text"
                  value={hostelOrBlock}
                  onChange={(e) => setHostelOrBlock(e.target.value)}
                  placeholder="North Hostel · Room 305"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Password
                </label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Min. 6 characters"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Confirm Password
                </label>
                <input
                  type="password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Repeat password"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 px-4 rounded-lg bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white text-sm font-semibold transition-colors"
            >
              {submitting ? 'Creating Account...' : 'Create Student Account'}
            </button>
          </form>
        </div>
      </main>
    </div>
  );
}
