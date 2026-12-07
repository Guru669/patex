import { useEffect, useState } from 'react';
import { Globe } from 'lucide-react';
import api from '../api';
import { Button, Card, ErrorBanner, Field, PageHeader } from '../components/UI';
import { errorMessage } from '../lib/format';
import { useAuth, useTranslation } from '../context';

export default function SettingsPage() {
  const { owner } = useAuth();
  const { language, setLanguage, t } = useTranslation();
  const [settings, setSettings] = useState(null);
  const [password, setPassword] = useState({ currentPassword: '', newPassword: '' });
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/settings').then((r) => setSettings(r.data));
  }, []);

  if (!settings) return <p className="text-slate-500">{t('processing', 'Loading…')}</p>;

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('nav_settings', 'Settings')}
        subtitle="Units, rates, incomplete-dozen policy and language preferences."
      />
      <ErrorBanner error={error} onClose={() => setError('')} />
      {message && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/80 p-3 text-sm font-semibold text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300">
          {message}
        </div>
      )}

      {/* Language Preference Card */}
      <Card className="space-y-3">
        <div className="flex items-center gap-2">
          <Globe size={18} className="text-indigo-500" />
          <h2 className="font-display font-bold text-base text-slate-800 dark:text-slate-200">
            {language === 'ta' ? 'மொழி விருப்பம் (Language Preference)' : 'Language Preference'}
          </h2>
        </div>
        <p className="text-xs text-slate-500">
          Select between English and Tamil (தமிழ்) for all navigation, dashboard, and manufacturing reports.
        </p>
        <div className="flex gap-3 pt-1">
          <button
            onClick={() => setLanguage('en')}
            className={`flex-1 rounded-xl p-3 text-sm font-bold border transition-all ${
              language === 'en'
                ? 'border-indigo-600 bg-indigo-50/80 text-indigo-700 shadow-sm dark:border-indigo-500 dark:bg-indigo-950/50 dark:text-indigo-300'
                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400'
            }`}
          >
            English
          </button>
          <button
            onClick={() => setLanguage('ta')}
            className={`flex-1 rounded-xl p-3 text-sm font-bold border transition-all ${
              language === 'ta'
                ? 'border-indigo-600 bg-indigo-50/80 text-indigo-700 shadow-sm dark:border-indigo-500 dark:bg-indigo-950/50 dark:text-indigo-300'
                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400'
            }`}
          >
            தமிழ் (Tamil)
          </button>
        </div>
      </Card>

      {/* General Settings */}
      <Card className="space-y-4">
        <h2 className="font-display font-bold text-base text-slate-800 dark:text-slate-200">
          Manufacturing & Billing Parameters
        </h2>
        <Field label="Business name">
          <input value={settings.businessName} onChange={(e) => setSettings({ ...settings, businessName: e.target.value })} />
        </Field>
        <Field label="Currency symbol">
          <input value={settings.currencySymbol} onChange={(e) => setSettings({ ...settings, currencySymbol: e.target.value })} />
        </Field>
        <Field label="Default rate per dozen (new batches may still override this)">
          <input
            value={settings.defaultRatePerDozen}
            onChange={(e) => setSettings({ ...settings, defaultRatePerDozen: Number(e.target.value) })}
          />
        </Field>
        <Field label="Default pieces per package">
          <input
            value={settings.defaultPiecesPerPackage}
            onChange={(e) => setSettings({ ...settings, defaultPiecesPerPackage: Number(e.target.value) })}
          />
        </Field>
        <Field label="Incomplete-dozen payment rule">
          <select
            value={settings.incompleteDozenRule}
            onChange={(e) => setSettings({ ...settings, incompleteDozenRule: e.target.value })}
          >
            <option value="proportional">proportional — (pieces ÷ 12) × rate</option>
            <option value="whole_dozen_only">whole_dozen_only — floor(pieces ÷ 12) × rate</option>
            <option value="round_up">round_up — ceil(pieces ÷ 12) × rate</option>
          </select>
        </Field>
        <p className="text-xs text-slate-500">
          Changing this rule does not rewrite historical stitching charges. Each batch stores the rule used at the time.
        </p>
        <Field label="Units (comma separated)">
          <input
            value={(settings.units || []).join(', ')}
            onChange={(e) => setSettings({ ...settings, units: e.target.value.split(',').map((v) => v.trim()).filter(Boolean) })}
          />
        </Field>
        <Field label="Backup notes">
          <textarea
            value={settings.backupNotes}
            onChange={(e) => setSettings({ ...settings, backupNotes: e.target.value })}
            placeholder="Describe your mongodump schedule and restore location."
          />
        </Field>
        <Button
          onClick={async () => {
            try {
              const res = await api.put('/settings', settings);
              setSettings(res.data);
              setMessage('Settings saved');
            } catch (err) {
              setError(errorMessage(err));
            }
          }}
        >
          {t('save', 'Save settings')}
        </Button>
      </Card>

      {/* Password Reset */}
      <Card className="space-y-4">
        <h2 className="font-display font-bold text-base text-slate-800 dark:text-slate-200">Owner Password</h2>
        <p className="text-xs text-slate-500">Signed in as {owner?.email}</p>
        <Field label="Current password">
          <input type="password" value={password.currentPassword} onChange={(e) => setPassword({ ...password, currentPassword: e.target.value })} />
        </Field>
        <Field label="New password">
          <input type="password" value={password.newPassword} onChange={(e) => setPassword({ ...password, newPassword: e.target.value })} />
        </Field>
        <Button
          variant="secondary"
          onClick={async () => {
            try {
              await api.put('/auth/password', password);
              setMessage('Password updated');
              setPassword({ currentPassword: '', newPassword: '' });
            } catch (err) {
              setError(errorMessage(err));
            }
          }}
        >
          Update password
        </Button>
      </Card>
    </div>
  );
}
