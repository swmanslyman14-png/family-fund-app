import React, { useState } from 'react';
import { Download, RotateCcw, ShieldCheck, Upload } from 'lucide-react';
import { useAppState } from '../context/AppStateContext';
import { useI18n } from '../i18n/I18nContext';
import { DEFAULT_USER_PERMISSIONS, ROLES } from '../data/permissions';
import { AccessDeniedCard, Button, ErrorBanner, StatusBadge } from '../components/ui/Common';

const PERM_KEYS = [
  'manage_members',
  'manage_kinship',
  'manage_exemptions',
  'record_payments',
  'manage_projects',
  'manage_finance',
];

export function GovernancePage() {
  const {
    data,
    can,
    updateUserRoleAndPermissions,
    restoreBackupSnapshot,
    resetDemoData,
  } = useAppState();
  const { t, loc } = useI18n();

  const [toast, setToast] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  if (!can('manage_governance')) return <AccessDeniedCard />;

  const handleTogglePerm = (user, key) => {
    const next = { ...user.permissions, [key]: !user.permissions[key] };
    updateUserRoleAndPermissions(user.id, user.role, next);
    setToast(t('members.savedSuccess'));
  };

  const handleRoleChange = (user, newRole) => {
    updateUserRoleAndPermissions(user.id, newRole, { ...DEFAULT_USER_PERMISSIONS[newRole] });
    setToast(t('members.savedSuccess'));
  };

  const handleExportBackup = () => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `family-fund-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportBackup = async (e) => {
    setErrorMsg('');
    setToast('');
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (!restoreBackupSnapshot(parsed)) {
        setErrorMsg(t('governance.backupInvalid'));
        return;
      }
      setToast(t('governance.backupRestored'));
    } catch {
      setErrorMsg(t('governance.backupInvalid'));
    }
  };

  return (
    <>
      {toast && <div className="banner banner-success">{toast}</div>}
      {errorMsg && <ErrorBanner message={errorMsg} />}

      <section className="card">
        <div className="card-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <ShieldCheck size={18} color="var(--color-brand-primary)" />
            <h2 className="card-title">{t('governance.appointTitle')}</h2>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {data.users.map((u) => (
            <div
              key={u.id}
              style={{
                padding: 16,
                borderRadius: 12,
                border: '1px solid var(--color-border-default)',
                background: 'var(--color-bg-canvas)',
              }}
            >
              <div className="card-header" style={{ marginBottom: 10 }}>
                <div>
                  <strong>{loc(u, 'name')}</strong>
                  <div style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>{u.email}</div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <StatusBadge variant="info">{t(`roles.${u.role}`)}</StatusBadge>
                  {u.role !== ROLES.LEADER && (
                    <select
                      className="field-select"
                      style={{ width: 'auto', padding: '6px 10px' }}
                      value={u.role}
                      onChange={(e) => handleRoleChange(u, e.target.value)}
                    >
                      <option value={ROLES.TREASURER}>{t('roles.treasurer')}</option>
                      <option value={ROLES.FUND_MEMBER}>{t('roles.fund_member')}</option>
                      <option value={ROLES.FAMILY_MEMBER}>{t('roles.family_member')}</option>
                    </select>
                  )}
                </div>
              </div>

              {u.role !== ROLES.FAMILY_MEMBER && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
                  {PERM_KEYS.map((pk) => (
                    <label
                      key={pk}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 6,
                        fontSize: '0.82rem',
                        background: 'var(--color-bg-surface)',
                        padding: '6px 10px',
                        borderRadius: 8,
                        border: '1px solid var(--color-border-default)',
                        cursor: 'pointer',
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={Boolean(u.permissions?.[pk])}
                        onChange={() => handleTogglePerm(u, pk)}
                      />
                      {t(`governance.permKeys.${pk}`)}
                    </label>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      <section className="card">
        <div className="card-header">
          <h2 className="card-title">{t('governance.backupTitle')}</h2>
        </div>
        <p style={{ fontSize: '0.86rem', color: 'var(--color-text-secondary)', marginTop: 0 }}>
          {t('governance.backupDesc')}
        </p>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <Button variant="primary" onClick={handleExportBackup}>
            <Download size={15} />
            {t('governance.exportBackup')}
          </Button>
          <label className="btn btn-outline" style={{ cursor: 'pointer' }}>
            <Upload size={15} />
            {t('governance.restoreBackup')}
            <input type="file" accept="application/json" hidden onChange={handleImportBackup} />
          </label>
          <Button variant="secondary" onClick={() => { resetDemoData(); setToast(t('governance.backupRestored')); }}>
            <RotateCcw size={15} />
            {t('governance.resetDemo')}
          </Button>
        </div>
      </section>
    </>
  );
}
