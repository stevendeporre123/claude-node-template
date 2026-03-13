// src/client/pages/Settings/index.tsx
// Tabbed settings page — admin only. Auto-saves on blur/change.

import { useEffect, useState, useRef } from 'react';
import { api } from '../../lib/api';
import { toast } from '../../lib/toast';

declare const feather: { replace: () => void };

type SettingType = 'text' | 'password' | 'boolean' | 'number' | 'select';

interface Setting {
  key: string;
  value: string;
  label: string;
  type: SettingType;
  options?: string; // JSON array string for 'select'
}

type GroupedSettings = Record<string, Setting[]>;

const TABS = [
  { id: 'branding',     label: 'Branding',      icon: 'image' },
  { id: 'smtp',         label: 'SMTP',           icon: 'mail' },
  { id: 'users',        label: 'Users',          icon: 'users' },
  { id: 'apiKeys',      label: 'API Keys',       icon: 'key' },
  { id: 'preferences',  label: 'Preferences',    icon: 'sliders' },
  { id: 'features',     label: 'Feature Flags',  icon: 'toggle-right' },
];

export default function SettingsPage() {
  const [activeTab, setActiveTab] = useState('branding');
  const [settings, setSettings] = useState<GroupedSettings>({});
  const [loading, setLoading] = useState(true);
  // Track which keys are showing a "Saved" micro-toast
  const [savedKeys, setSavedKeys] = useState<Set<string>>(new Set());
  const savedTimers = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());

  useEffect(() => {
    loadSettings();
  }, []);

  useEffect(() => { feather.replace(); });

  async function loadSettings() {
    try {
      const res = await api.get<GroupedSettings>('/settings');
      setSettings(res.data);
    } finally {
      setLoading(false);
    }
  }

  async function saveSetting(key: string, value: string) {
    // Optimistically update local state
    setSettings((prev) => {
      const group = key.split('.')[0]!;
      return {
        ...prev,
        [group]: prev[group]?.map((s) => s.key === key ? { ...s, value } : s) ?? [],
      };
    });

    try {
      await api.put(`/settings/${encodeURIComponent(key)}`, { value });
      // Show micro "Saved ✓" indicator for 2s
      setSavedKeys((prev) => new Set(prev).add(key));
      if (savedTimers.current.has(key)) clearTimeout(savedTimers.current.get(key)!);
      savedTimers.current.set(key, setTimeout(() => {
        setSavedKeys((prev) => { const next = new Set(prev); next.delete(key); return next; });
      }, 2000));
    } catch {
      // api.ts already showed error toast — revert by reloading
      loadSettings();
    }
  }

  const currentSettings = settings[activeTab] ?? [];

  return (
    <div className="p-6 max-w-4xl">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Settings</h1>

      {/* Tab bar */}
      <div className="flex gap-1 border-b border-gray-200 mb-8 overflow-x-auto">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium whitespace-nowrap border-b-2 transition-colors
              ${activeTab === tab.id
                ? 'border-indigo-600 text-indigo-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
          >
            <i data-feather={tab.icon} className="w-4 h-4" />
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab content */}
      {loading ? (
        <div className="text-gray-400 text-sm">Loading…</div>
      ) : activeTab === 'users' ? (
        <UsersTab />
      ) : activeTab === 'apiKeys' ? (
        <ApiKeysTab settings={currentSettings} onSave={saveSetting} savedKeys={savedKeys} />
      ) : activeTab === 'features' ? (
        <FeatureFlagsTab settings={currentSettings} onSave={saveSetting} savedKeys={savedKeys} />
      ) : (
        <GenericTab
          settings={currentSettings}
          onSave={saveSetting}
          savedKeys={savedKeys}
          showTestSmtp={activeTab === 'smtp'}
        />
      )}
    </div>
  );
}

// ── Generic tab: text, password, number, select fields ──────────────────────

function GenericTab({ settings, onSave, savedKeys, showTestSmtp }: {
  settings: Setting[];
  onSave: (key: string, value: string) => void;
  savedKeys: Set<string>;
  showTestSmtp?: boolean;
}) {
  const [revealed, setRevealed] = useState<Set<string>>(new Set());

  async function testSmtp() {
    try {
      await api.post('/settings/test-smtp', {});
      toast.success('Test email sent successfully');
    } catch {
      // toast shown by api wrapper
    }
  }

  return (
    <div className="space-y-5">
      {settings.map((s) => (
        <SettingField
          key={s.key}
          setting={s}
          revealed={revealed.has(s.key)}
          onReveal={() => setRevealed((p) => { const n = new Set(p); n.has(s.key) ? n.delete(s.key) : n.add(s.key); return n; })}
          onSave={onSave}
          saved={savedKeys.has(s.key)}
        />
      ))}

      {showTestSmtp && (
        <div className="pt-2">
          <button onClick={testSmtp} className="btn-secondary flex items-center gap-2">
            <i data-feather="send" className="w-4 h-4" />
            Send test email
          </button>
        </div>
      )}
    </div>
  );
}

// ── Individual setting field ─────────────────────────────────────────────────

function SettingField({ setting, revealed, onReveal, onSave, saved }: {
  setting: Setting;
  revealed: boolean;
  onReveal: () => void;
  onSave: (key: string, value: string) => void;
  saved: boolean;
}) {
  const [local, setLocal] = useState(setting.value);
  const isPassword = setting.type === 'password';

  return (
    <div>
      <div className="flex items-center justify-between mb-1">
        <label className="text-sm font-medium text-gray-700">{setting.label}</label>
        {saved && (
          <span className="text-xs text-green-600 flex items-center gap-1">
            <i data-feather="check" className="w-3 h-3" /> Saved
          </span>
        )}
      </div>
      <div className="flex gap-2">
        <input
          type={isPassword && !revealed ? 'password' : setting.type === 'number' ? 'number' : 'text'}
          value={local}
          onChange={(e) => setLocal(e.target.value)}
          onBlur={() => { if (local !== setting.value) onSave(setting.key, local); }}
          placeholder={isPassword ? '••••••••' : undefined}
          className="input-base flex-1"
        />
        {isPassword && (
          <button onClick={onReveal} className="btn-icon" title={revealed ? 'Hide' : 'Reveal'}>
            <i data-feather={revealed ? 'eye-off' : 'eye'} className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );
}

// ── Feature Flags tab: toggle switches ──────────────────────────────────────

function FeatureFlagsTab({ settings, onSave, savedKeys }: {
  settings: Setting[];
  onSave: (key: string, value: string) => void;
  savedKeys: Set<string>;
}) {
  return (
    <div className="space-y-4">
      {settings.map((s) => (
        <div key={s.key} className="flex items-center justify-between py-3 border-b border-gray-100">
          <div>
            <p className="text-sm font-medium text-gray-900">{s.label}</p>
            <p className="text-xs text-gray-400">{s.key}</p>
          </div>
          <div className="flex items-center gap-3">
            {savedKeys.has(s.key) && (
              <span className="text-xs text-green-600 flex items-center gap-1">
                <i data-feather="check" className="w-3 h-3" /> Saved
              </span>
            )}
            <button
              role="switch"
              aria-checked={s.value === 'true'}
              onClick={() => onSave(s.key, s.value === 'true' ? 'false' : 'true')}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors
                ${s.value === 'true' ? 'bg-indigo-600' : 'bg-gray-200'}`}
            >
              <span className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform
                ${s.value === 'true' ? 'translate-x-6' : 'translate-x-1'}`}
              />
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}

// ── API Keys tab ─────────────────────────────────────────────────────────────

function ApiKeysTab({ settings, onSave, savedKeys }: {
  settings: Setting[];
  onSave: (key: string, value: string) => void;
  savedKeys: Set<string>;
}) {
  const [revealed, setRevealed] = useState<Set<string>>(new Set());

  return (
    <div className="space-y-5">
      {settings.map((s) => (
        <div key={s.key}>
          <div className="flex items-center justify-between mb-1">
            <label className="text-sm font-medium text-gray-700">{s.label}</label>
            {savedKeys.has(s.key) && (
              <span className="text-xs text-green-600 flex items-center gap-1">
                <i data-feather="check" className="w-3 h-3" /> Saved
              </span>
            )}
          </div>
          <div className="flex gap-2">
            <input
              type={revealed.has(s.key) ? 'text' : 'password'}
              defaultValue={s.value}
              onBlur={(e) => { if (e.target.value !== s.value) onSave(s.key, e.target.value); }}
              className="input-base flex-1 font-mono text-sm"
            />
            <button
              onClick={() => setRevealed((p) => { const n = new Set(p); n.has(s.key) ? n.delete(s.key) : n.add(s.key); return n; })}
              className="btn-icon"
              title={revealed.has(s.key) ? 'Hide' : 'Reveal'}
            >
              <i data-feather={revealed.has(s.key) ? 'eye-off' : 'eye'} className="w-4 h-4" />
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}

// ── Users tab (inline user management) ──────────────────────────────────────
// This tab is intentionally minimal — extend per-app as needed.

function UsersTab() {
  const [users, setUsers] = useState<Array<{ id: number; username: string; role: string }>>([]);

  useEffect(() => {
    api.get<typeof users>('/auth/users').then((r) => setUsers(r.data)).catch(() => {});
  }, []);

  async function toggleRole(id: number, currentRole: string) {
    const newRole = currentRole === 'admin' ? 'user' : 'admin';
    await api.patch(`/auth/users/${id}`, { role: newRole });
    setUsers((prev) => prev.map((u) => u.id === id ? { ...u, role: newRole } : u));
    toast.success('Role updated');
  }

  async function deleteUser(id: number) {
    await api.delete(`/auth/users/${id}`);
    setUsers((prev) => prev.filter((u) => u.id !== id));
    toast.success('User removed');
  }

  return (
    <div>
      <table className="w-full text-sm">
        <thead>
          <tr className="text-left text-gray-500 border-b">
            <th className="pb-3 pr-4">Username</th>
            <th className="pb-3 pr-4">Role</th>
            <th className="pb-3">Actions</th>
          </tr>
        </thead>
        <tbody>
          {users.map((u) => (
            <tr key={u.id} className="border-b last:border-0">
              <td className="py-3 pr-4 font-medium text-gray-900">{u.username}</td>
              <td className="py-3 pr-4">
                <span className={`text-xs px-2 py-0.5 rounded-full font-medium
                  ${u.role === 'admin' ? 'bg-indigo-100 text-indigo-700' : 'bg-gray-100 text-gray-600'}`}>
                  {u.role}
                </span>
              </td>
              <td className="py-3">
                <div className="flex gap-2">
                  <button onClick={() => toggleRole(u.id, u.role)} className="btn-icon" title="Toggle role">
                    <i data-feather="refresh-cw" className="w-4 h-4" />
                  </button>
                  <button onClick={() => deleteUser(u.id)} className="btn-icon text-red-400 hover:text-red-600" title="Remove user">
                    <i data-feather="trash-2" className="w-4 h-4" />
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
