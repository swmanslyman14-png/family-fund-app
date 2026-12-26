import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Globe, Landmark, Lock } from 'lucide-react';
import { useAppState } from '../context/AppStateContext';
import { useI18n } from '../i18n/I18nContext';
import { getDefaultRouteForRole, ROLES } from '../data/permissions';
import { Button, ErrorBanner, InputField, StatusBadge } from '../components/ui/Common';

export function LoginPage() {
  const { loginWithCredentials, switchDemoRole } = useAppState();
  const { t, toggleLang } = useI18n();
  const navigate = useNavigate();

  const [email, setEmail] = useState('treasurer@familyfund.ps');
  const [password, setPassword] = useState('123456');
  const [errorKey, setErrorKey] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!email.trim() || !password.trim()) {
      setErrorKey('login.requiredFields');
      return;
    }
    const res = loginWithCredentials(email, password);
    if (!res.ok) {
      setErrorKey(res.errorKey);
      return;
    }
    navigate(getDefaultRouteForRole(res.user.role));
  };

  const handleQuickDemo = (role) => {
    switchDemoRole(role);
    navigate(getDefaultRouteForRole(role));
  };

  return (
    <div className="login-shell">
      <div className="card login-card">
        <div className="card-header">
          <StatusBadge variant="success">
            <Lock size={13} />
            {t('login.badge')}
          </StatusBadge>
          <Button size="sm" variant="outline" onClick={toggleLang} data-testid="login-lang-toggle">
            <Globe size={15} />
            {t('app.switchLang')}
          </Button>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8 }}>
          <div className="sidebar-logo">
            <Landmark size={20} />
          </div>
          <div>
            <h1 style={{ margin: 0, fontSize: '1.45rem', color: 'var(--color-brand-primary)' }}>
              {t('app.title')}
            </h1>
            <div style={{ fontSize: '0.82rem', color: 'var(--color-text-muted)' }}>
              {t('app.subtitle')}
            </div>
          </div>
        </div>

        <p style={{ fontSize: '0.9rem', color: 'var(--color-text-secondary)', marginBottom: 18 }}>
          {t('login.description')}
        </p>

        {errorKey && (
          <div style={{ marginBottom: 14 }}>
            <ErrorBanner message={t(errorKey)} />
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <InputField
            label={t('login.email')}
            type="email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              setErrorKey('');
            }}
            placeholder="leader@familyfund.ps"
          />
          <InputField
            label={t('login.password')}
            type="password"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              setErrorKey('');
            }}
          />
          <Button type="submit" variant="primary" style={{ width: '100%' }}>
            {t('login.submit')}
          </Button>
        </form>

        <div
          style={{
            marginTop: 20,
            padding: 14,
            borderRadius: 'var(--radius-md)',
            background: 'var(--color-bg-subtle)',
          }}
        >
          <div style={{ fontWeight: 700, fontSize: '0.84rem', marginBottom: 4 }}>
            {t('login.demoTitle')}
          </div>
          <div style={{ fontSize: '0.78rem', color: 'var(--color-text-secondary)', marginBottom: 10 }}>
            {t('login.demoHint')}
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            <Button size="sm" variant="secondary" onClick={() => handleQuickDemo(ROLES.LEADER)}>
              {t('roles.leader')}
            </Button>
            <Button size="sm" variant="secondary" onClick={() => handleQuickDemo(ROLES.TREASURER)}>
              {t('roles.treasurer')}
            </Button>
            <Button size="sm" variant="secondary" onClick={() => handleQuickDemo(ROLES.FUND_MEMBER)}>
              {t('roles.fund_member')}
            </Button>
            <Button size="sm" variant="outline" onClick={() => handleQuickDemo(ROLES.FAMILY_MEMBER)}>
              {t('roles.family_member')}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
