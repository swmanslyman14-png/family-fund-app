import React from 'react';
import { Bell, CheckCheck } from 'lucide-react';
import { useAppState } from '../context/AppStateContext';
import { useI18n } from '../i18n/I18nContext';
import { Button, EmptyState, StatusBadge } from '../components/ui/Common';

export function NotificationsPage() {
  const { data, currentUser, markNotificationRead, markAllNotificationsRead } = useAppState();
  const { t, loc } = useI18n();

  const myNotifs = data.notifications.filter((n) => n.recipientMemberId === currentUser?.memberId);

  return (
    <section className="card">
      <div className="card-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <Bell size={18} color="var(--color-brand-primary)" />
          <h2 className="card-title">{t('notifications.title')}</h2>
        </div>
        {myNotifs.some((n) => !n.isRead) && (
          <Button size="sm" variant="secondary" onClick={markAllNotificationsRead}>
            <CheckCheck size={14} />
            {t('notifications.markAllRead')}
          </Button>
        )}
      </div>

      {myNotifs.length === 0 ? (
        <EmptyState />
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {myNotifs.map((n) => (
            <div
              key={n.id}
              style={{
                padding: 14,
                borderRadius: 12,
                border: '1px solid var(--color-border-default)',
                background: n.isRead ? 'var(--color-bg-surface)' : 'var(--color-brand-primary-soft)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 12,
                flexWrap: 'wrap',
              }}
            >
              <div style={{ flex: 1 }}>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 6 }}>
                  <StatusBadge variant={n.type === 'proxy_payment' ? 'success' : n.type === 'due_reminder' ? 'warning' : 'info'}>
                    {t(`notifications.types.${n.type}`)}
                  </StatusBadge>
                  <StatusBadge variant={n.isRead ? 'neutral' : 'danger'}>
                    {n.isRead ? t('notifications.read') : t('notifications.unread')}
                  </StatusBadge>
                </div>
                <div style={{ fontSize: '0.9rem' }}>{loc(n, 'message')}</div>
                <div style={{ fontSize: '0.76rem', color: 'var(--color-text-muted)', marginTop: 4 }}>
                  {n.createdAt.replace('T', ' ').slice(0, 16)}
                </div>
              </div>
              {!n.isRead && (
                <Button size="sm" variant="outline" onClick={() => markNotificationRead(n.id)}>
                  {t('notifications.markRead')}
                </Button>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
