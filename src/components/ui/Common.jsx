import React from 'react';
import { AlertCircle, Inbox, ShieldAlert } from 'lucide-react';
import { useI18n } from '../../i18n/I18nContext';

export function Button({ variant = 'primary', size = 'md', className = '', children, ...props }) {
  const sizeClass = size === 'sm' ? 'btn-sm' : '';
  return (
    <button className={`btn btn-${variant} ${sizeClass} ${className}`.trim()} {...props}>
      {children}
    </button>
  );
}

export function StatusBadge({ variant = 'neutral', children }) {
  return <span className={`badge badge-${variant}`}>{children}</span>;
}

export function KPIStatCard({ label, value, sub, valueColor, hero = false }) {
  return (
    <div className={`card ${hero ? 'card-hero' : ''}`}>
      <div className="kpi-label" style={hero ? { color: 'rgba(255,255,255,0.85)' } : undefined}>
        {label}
      </div>
      <div
        className="kpi-value"
        style={hero ? { color: '#FFFFFF' } : valueColor ? { color: valueColor } : undefined}
      >
        {value}
      </div>
      {sub && (
        <div className="kpi-sub" style={hero ? { color: 'rgba(255,255,255,0.82)' } : undefined}>
          {sub}
        </div>
      )}
    </div>
  );
}

export function InputField({ label, error, className = '', ...props }) {
  return (
    <div className={`field ${className}`}>
      {label && <label className="field-label">{label}</label>}
      <input className={`field-input ${error ? 'error' : ''}`} {...props} />
      {error && <span className="field-error">{error}</span>}
    </div>
  );
}

export function SelectField({ label, error, children, className = '', ...props }) {
  return (
    <div className={`field ${className}`}>
      {label && <label className="field-label">{label}</label>}
      <select className={`field-select ${error ? 'error' : ''}`} {...props}>
        {children}
      </select>
      {error && <span className="field-error">{error}</span>}
    </div>
  );
}

export function LoadingSkeleton({ rows = 3 }) {
  const { t } = useI18n();
  return (
    <div className="card" aria-busy="true" aria-label={t('app.loading')}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div className="skeleton" style={{ height: 22, width: '40%' }} />
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="skeleton" style={{ height: 52, width: '100%' }} />
        ))}
      </div>
    </div>
  );
}

export function EmptyState({ title, hint, action }) {
  const { t } = useI18n();
  return (
    <div className="card empty-state">
      <Inbox size={36} color="var(--color-text-muted)" />
      <div style={{ fontWeight: 700, color: 'var(--color-text-primary)' }}>
        {title || t('app.emptyTitle')}
      </div>
      <div style={{ fontSize: '0.86rem' }}>{hint || t('app.emptyHint')}</div>
      {action}
    </div>
  );
}

export function ErrorBanner({ message, onRetry }) {
  const { t } = useI18n();
  return (
    <div className="banner banner-danger" role="alert">
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <AlertCircle size={18} />
        <span>{message || t('app.errorOccurred')}</span>
      </div>
      {onRetry && (
        <Button size="sm" variant="outline" onClick={onRetry}>
          {t('app.retry')}
        </Button>
      )}
    </div>
  );
}

export function AccessDeniedCard() {
  const { t } = useI18n();
  return (
    <div className="card empty-state">
      <ShieldAlert size={40} color="var(--color-status-danger)" />
      <div style={{ fontWeight: 800, fontSize: '1.05rem' }}>{t('app.accessDeniedTitle')}</div>
      <div>{t('app.accessDeniedBody')}</div>
    </div>
  );
}

export function SupervisorNote() {
  const { t } = useI18n();
  return <div className="banner banner-info">{t('app.readOnlySupervisor')}</div>;
}
