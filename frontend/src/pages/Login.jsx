import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Scissors,
  ShieldCheck,
  Mail,
  Lock,
  User,
  ArrowRight,
  Globe,
  CheckCircle2,
  Layers,
  Activity,
  KeyRound,
  FileSpreadsheet,
  Eye,
  EyeOff
} from 'lucide-react';
import api from '../api';
import { useAuth, useTranslation } from '../context';
import { Button, ErrorBanner, Field, Modal } from '../components/UI';
import { errorMessage } from '../lib/format';

export default function Login() {
  const { owner, login } = useAuth();
  const { language, setLanguage, t } = useTranslation();
  const navigate = useNavigate();

  const [needsSetup, setNeedsSetup] = useState(false);
  const [form, setForm] = useState({ name: '', email: 'guru3110@gmail.com', password: 'password123' });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [busy, setBusy] = useState(false);

  // Reset Password State
  const [resetModal, setResetModal] = useState(false);
  const [resetForm, setResetForm] = useState({ email: 'guru3110@gmail.com', newPassword: 'password123' });
  const [showResetPassword, setShowResetPassword] = useState(false);
  const [resetBusy, setResetBusy] = useState(false);
  const [resetError, setResetError] = useState('');

  useEffect(() => {
    if (owner) navigate('/dashboard');
  }, [owner, navigate]);

  useEffect(() => {
    api.get('/auth/status').then((res) => setNeedsSetup(res.data.needsSetup));
  }, []);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    setSuccessMsg('');
    try {
      const path = needsSetup ? '/auth/setup' : '/auth/login';
      const res = await api.post(path, form);
      login(res.data.token, res.data.owner);
      navigate('/dashboard');
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  async function handleResetPassword(e) {
    e.preventDefault();
    setResetBusy(true);
    setResetError('');
    try {
      const res = await api.post('/auth/reset-password', resetForm);
      setResetModal(false);
      setSuccessMsg(res.data.message || 'Password reset successfully. Please sign in with your new password.');
      setForm((prev) => ({ ...prev, email: resetForm.email, password: resetForm.newPassword }));
    } catch (err) {
      setResetError(errorMessage(err));
    } finally {
      setResetBusy(false);
    }
  }

  return (
    <div className="flex min-h-screen w-full bg-[#0a0e1a] text-slate-100 antialiased selection:bg-indigo-600 selection:text-white">
      {/* Split Layout: Left Enterprise Showcase */}
      <div className="relative hidden w-1/2 flex-col justify-between border-r border-slate-800/80 bg-gradient-to-br from-[#0c1224] via-[#090d18] to-[#070a14] p-12 lg:flex">
        {/* Subtle Ambient Glows */}
        <div className="pointer-events-none absolute top-10 left-10 h-72 w-72 rounded-full bg-indigo-600/15 blur-[120px]" />
        <div className="pointer-events-none absolute bottom-10 right-10 h-72 w-72 rounded-full bg-blue-600/15 blur-[120px]" />

        {/* Top Brand Header */}
        <div className="relative z-10">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-tr from-indigo-600 to-blue-600 text-white shadow-glow-sm">
              <Scissors size={22} className="rotate-45" />
            </div>
            <div>
              <span className="font-display text-2xl font-black tracking-tight text-white">
                PATEX
              </span>
              <span className="ml-2 rounded-md bg-indigo-500/15 px-2 py-0.5 text-[11px] font-bold tracking-wider text-indigo-400 border border-indigo-500/20">
                {t('app_badge', 'Enterprise')}
              </span>
            </div>
          </div>
          <p className="mt-2 text-xs font-semibold tracking-wider uppercase text-slate-400">
            {t('app_subtitle', 'Industrial Garments Management & ERP System')}
          </p>
        </div>

        {/* Middle Feature Highlights */}
        <div className="relative z-10 my-auto max-w-lg space-y-6">
          <div className="space-y-2">
            <h2 className="font-display text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
              {language === 'ta'
                ? 'நவீன ஆடை உற்பத்தி & மேலாண்மை தளம்'
                : 'Intelligent Garment Manufacturing Execution'}
            </h2>
            <p className="text-sm leading-relaxed text-slate-400">
              {language === 'ta'
                ? 'ஆர்டர் மேலாண்மை, தையல் தொழிலாளர் கூலி கணக்கீடு, கிடங்கு இருப்பு மற்றும் சரக்கு அனுப்புதல் வரை அனைத்தையும் துல்லியமாக நிர்வகிக்கவும்.'
                : 'Engineered for high-volume stitching units. Monitor real-time fabric balances, batch production queues, automated dozen payment rules, and dispatch documentation.'}
            </p>
          </div>

          <div className="space-y-3 pt-2">
            <div className="flex items-start gap-3 rounded-2xl border border-slate-800/80 bg-slate-900/60 p-3.5 backdrop-blur-sm">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-400">
                <Layers size={17} />
              </div>
              <div>
                <p className="text-xs font-bold text-white">
                  {language === 'ta' ? 'தானியங்கி தையல் கூலி முறைமை' : 'Deterministic Per-Dozen Payroll'}
                </p>
                <p className="text-[11px] text-slate-400">
                  {language === 'ta'
                    ? 'முழு டஜன், விகிதாசார அல்லது அடுத்த டஜன் விதிகள் தானாகக் கணக்கிடப்படும்.'
                    : 'Configurable proportional, floor, and round-up calculation policies per worker batch.'}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-2xl border border-slate-800/80 bg-slate-900/60 p-3.5 backdrop-blur-sm">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-blue-500/10 text-blue-400">
                <FileSpreadsheet size={17} />
              </div>
              <div>
                <p className="text-xs font-bold text-white">
                  {language === 'ta' ? 'சலான் & ஏற்றுமதி அறிக்கைகள்' : 'Production Challans & Excel/PDF Audits'}
                </p>
                <p className="text-[11px] text-slate-400">
                  {language === 'ta'
                    ? 'டெலிவரி சலான்கள் மற்றும் நிதி அறிக்கைகளை உடனடியாக அச்சிடலாம்.'
                    : 'Generate legally audited delivery notes, invoice summaries, and stock ledgers.'}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Status Footer */}
        <div className="relative z-10 flex items-center justify-between border-t border-slate-800/80 pt-4 text-xs text-slate-500">
          <div className="flex items-center gap-2">
            <span className="flex h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
            <span className="font-semibold text-slate-400">{t('online', 'Production Core Operational')}</span>
          </div>
          <span>v1.2.0 Production</span>
        </div>
      </div>

      {/* Split Layout: Right Sign-In Panel */}
      <div className="relative flex flex-1 flex-col justify-between p-6 sm:p-12 lg:p-16">
        {/* Top Header with Language Switcher & Home link */}
        <div className="flex items-center justify-between gap-4">
          <button
            onClick={() => navigate('/')}
            className="flex items-center gap-2 text-xs font-bold text-slate-400 hover:text-white transition-colors"
          >
            <ArrowRight size={14} className="rotate-180 text-teal-400" />
            <span>Website Home</span>
          </button>
          <div className="flex items-center gap-2 lg:hidden">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-600 text-white">
              <Scissors size={16} className="rotate-45" />
            </div>
            <span className="font-display font-extrabold text-lg text-white">PATEX</span>
          </div>
          <div className="ml-auto">
            <button
              onClick={() => setLanguage(language === 'en' ? 'ta' : 'en')}
              className="flex items-center gap-2 rounded-xl border border-slate-700/80 bg-slate-800/60 px-3.5 py-2 text-xs font-bold text-slate-200 hover:border-indigo-500 hover:text-indigo-400 transition-all shadow-sm"
              title="Switch Language / மொழியை மாற்றுக"
            >
              <Globe size={15} className="text-indigo-400" />
              <span>{language === 'en' ? 'தமிழ் (Tamil)' : 'English'}</span>
            </button>
          </div>
        </div>

        {/* Center Card */}
        <div className="mx-auto my-auto w-full max-w-md py-8">
          <div className="mb-8">
            <div className="mb-2 flex items-center justify-between">
              <h1 className="font-display text-2xl font-black tracking-tight text-white sm:text-3xl">
                {needsSetup ? t('first_time_setup', 'Initial System Setup') : t('owner_sign_in', 'Sign In to Management Portal')}
              </h1>
            </div>
            <p className="text-sm text-slate-400">
              {needsSetup ? t('setup_desc') : t('sign_in_desc')}
            </p>
          </div>

          <ErrorBanner error={error} onClose={() => setError('')} />

          {successMsg && (
            <div className="mb-5 flex items-center gap-2.5 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm font-semibold text-emerald-400">
              <CheckCircle2 size={18} />
              <span>{successMsg}</span>
            </div>
          )}

          <form className="space-y-4" onSubmit={submit}>
            {needsSetup && (
              <Field label={t('owner_name', 'Administrator Full Name')}>
                <div className="relative">
                  <User size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    className="!pl-10 !bg-[#111728] !border-slate-700/80 !text-white !placeholder-slate-500 focus:!border-indigo-500 focus:!ring-indigo-500/25"
                    placeholder="e.g. Guru"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    required
                  />
                </div>
              </Field>
            )}

            <Field label={t('email_address', 'User ID or Email Address')}>
              <div className="relative">
                <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  className="!pl-10 !bg-[#111728] !border-slate-700/80 !text-white !placeholder-slate-500 focus:!border-indigo-500 focus:!ring-indigo-500/25"
                  placeholder="guru3110@gmail.com or admin"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  required
                />
              </div>
            </Field>

            <Field label={t('password', 'Security Password')}>
              <div className="relative">
                <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  className="!pl-10 !pr-10 !bg-[#111728] !border-slate-700/80 !text-white !placeholder-slate-500 focus:!border-indigo-500 focus:!ring-indigo-500/25"
                  placeholder="••••••••"
                  minLength={8}
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200 transition-colors"
                  title={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </Field>

            {/* Quick Credentials Info Box */}
            {!needsSetup && (
              <div className="rounded-xl border border-indigo-500/25 bg-indigo-500/10 p-3 text-xs">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="font-bold text-indigo-300">Default Sign In Credentials</span>
                  <button
                    type="button"
                    onClick={() => setForm({ name: '', email: 'guru3110@gmail.com', password: 'password123' })}
                    className="text-[11px] font-bold text-indigo-400 hover:text-indigo-200 underline"
                  >
                    Auto-Fill
                  </button>
                </div>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-[11px] text-slate-300">
                  <div>
                    User ID: <code className="rounded bg-slate-800/90 px-1.5 py-0.5 text-indigo-200 font-mono">guru3110@gmail.com</code> (or <code className="rounded bg-slate-800/90 px-1 py-0.5 text-indigo-200 font-mono">admin</code>)
                  </div>
                  <div>
                    Pass: <code className="rounded bg-slate-800/90 px-1.5 py-0.5 text-emerald-300 font-mono">password123</code>
                  </div>
                </div>
              </div>
            )}

            <div className="flex items-center justify-between pt-1">
              <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-400">
                <ShieldCheck size={14} className="text-indigo-400" />
                {t('secure', 'Enterprise Security')}
              </span>
              {!needsSetup && (
                <button
                  type="button"
                  onClick={() => {
                    setResetForm((prev) => ({ ...prev, email: form.email || 'guru3110@gmail.com', newPassword: 'password123' }));
                    setResetModal(true);
                  }}
                  className="text-xs font-bold text-indigo-400 hover:text-indigo-300 hover:underline transition-colors"
                >
                  {t('forgot_password', 'Forgot / Reset Password?')}
                </button>
              )}
            </div>

            <Button disabled={busy} className="mt-3 w-full !py-3.5 font-bold shadow-glow text-base">
              {busy ? (
                t('processing', 'Authenticating…')
              ) : (
                <span className="flex items-center justify-center gap-2">
                  {needsSetup ? t('create_account_btn') : t('sign_in_btn')}
                  <ArrowRight size={18} />
                </span>
              )}
            </Button>
          </form>

          <div className="mt-8 border-t border-slate-800/80 pt-5">
            <p className="text-center text-xs leading-relaxed text-slate-500">
              {needsSetup ? t('auth_footer_setup') : t('auth_footer_signin')}
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="text-center text-xs text-slate-600">
          &copy; {new Date().getFullYear()} PATEX Garments ERP · Confidential & Proprietary
        </div>
      </div>

      {/* Password Reset Modal */}
      <Modal open={resetModal} title={t('reset_password_title', 'Reset Administrator Password')} onClose={() => setResetModal(false)}>
        <form onSubmit={handleResetPassword} className="space-y-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {t('reset_password_desc', 'Enter your registered administrator email address and designate a new password (min 8 characters).')}
          </p>
          <ErrorBanner error={resetError} onClose={() => setResetError('')} />
          <Field label={t('email_address', 'Registered User ID or Email')}>
            <input
              type="text"
              value={resetForm.email}
              onChange={(e) => setResetForm({ ...resetForm, email: e.target.value })}
              required
            />
          </Field>
          <Field label={t('new_password', 'New Password')}>
            <div className="relative">
              <input
                type={showResetPassword ? 'text' : 'password'}
                minLength={8}
                placeholder="Minimum 8 characters"
                value={resetForm.newPassword}
                onChange={(e) => setResetForm({ ...resetForm, newPassword: e.target.value })}
                required
              />
              <button
                type="button"
                onClick={() => setShowResetPassword(!showResetPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                {showResetPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </Field>
          <div className="flex justify-end gap-2.5 pt-3">
            <Button variant="secondary" type="button" onClick={() => setResetModal(false)}>
              {t('cancel', 'Cancel')}
            </Button>
            <Button disabled={resetBusy} type="submit">
              {resetBusy ? t('processing', 'Updating…') : t('reset_btn', 'Update Password')}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
