import React from 'react';
import { useAppState } from '../context/AppStateContext';
import { useI18n } from '../i18n/I18nContext';
import { EmptyState, KPIStatCard, StatusBadge } from '../components/ui/Common';

export function MyPortalPage() {
  const { data, currentUser } = useAppState();
  const { t, loc } = useI18n();
  const currency = t('app.currency');

  const member = data.members.find((m) => m.id === currentUser?.memberId);
  const myContribs = data.contributions.filter((c) => c.memberId === currentUser?.memberId);
  const totalReq = myContribs.reduce((s, c) => s + c.requiredAmount, 0);
  const totalPaid = myContribs.reduce((s, c) => s + c.paidAmount, 0);
  const totalDue = Math.max(0, totalReq - totalPaid);

  const myReceipts = data.receipts.filter(
    (r) =>
      r.payerMemberId === currentUser?.memberId ||
      r.allocations.some((a) => a.memberId === currentUser?.memberId)
  );

  return (
    <>
      {member?.isExempt && <div className="banner banner-warning">{t('myPortal.exemptNotice')}</div>}

      <div className="kpi-grid">
        <KPIStatCard
          hero
          label={t('myPortal.totalDue')}
          value={`${totalDue.toLocaleString()} ${currency}`}
          sub={`${totalPaid.toLocaleString()} / ${totalReq.toLocaleString()} ${currency}`}
        />
        <KPIStatCard
          label={t('myPortal.totalPaid')}
          value={`${totalPaid.toLocaleString()} ${currency}`}
          valueColor="var(--color-status-success)"
        />
        <KPIStatCard
          label={t('myPortal.activeProjects')}
          value={String(myContribs.length)}
        />
        <KPIStatCard
          label={t('myPortal.myReceipts')}
          value={String(myReceipts.length)}
        />
      </div>

      <section className="card">
        <div className="card-header">
          <h2 className="card-title">{t('myPortal.activeProjects')}</h2>
        </div>
        {myContribs.length === 0 ? (
          <EmptyState />
        ) : (
          <div className="cards-grid-2">
            {myContribs.map((c) => {
              const proj = data.projects.find((p) => p.id === c.projectId);
              const rem = Math.max(0, c.requiredAmount - c.paidAmount);
              const pct = c.requiredAmount > 0 ? Math.round((c.paidAmount / c.requiredAmount) * 100) : 100;
              return (
                <div key={c.id} className="card" style={{ padding: 16, boxShadow: 'none' }}>
                  <div className="card-header" style={{ marginBottom: 8 }}>
                    <strong>{loc(proj, 'title')}</strong>
                    <StatusBadge variant={rem === 0 ? 'success' : 'warning'}>
                      {rem === 0 ? t('projects.completed') : t('projects.active')}
                    </StatusBadge>
                  </div>
                  <div style={{ fontSize: '0.84rem', color: 'var(--color-text-secondary)', marginBottom: 8 }}>
                    {t('projects.required')}: <strong>{c.requiredAmount.toLocaleString()} {currency}</strong> •{' '}
                    {t('projects.paid')}: <strong>{c.paidAmount.toLocaleString()} {currency}</strong> •{' '}
                    {t('dashboard.remaining')}: <strong>{rem.toLocaleString()} {currency}</strong>
                  </div>
                  <div className="progress-track">
                    <div className="progress-fill" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <section className="card">
        <div className="card-header">
          <h2 className="card-title">{t('myPortal.myReceipts')}</h2>
        </div>
        {myReceipts.length === 0 ? (
          <EmptyState />
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>{t('payments.receiptNumber')}</th>
                  <th>{t('payments.payer')}</th>
                  <th>{t('payments.mode')}</th>
                  <th>{t('app.amount')}</th>
                  <th>{t('app.date')}</th>
                </tr>
              </thead>
              <tbody>
                {myReceipts.map((r) => {
                  const payer = data.members.find((m) => m.id === r.payerMemberId);
                  const myAlloc = r.allocations.find((a) => a.memberId === currentUser?.memberId);
                  return (
                    <tr key={r.id}>
                      <td><strong>{r.receiptNumber}</strong></td>
                      <td>{loc(payer, 'fullName')}</td>
                      <td>
                        <StatusBadge variant={r.mode === 'proxy' ? 'info' : 'success'}>
                          {t(`payments.${r.mode}`)}
                        </StatusBadge>
                      </td>
                      <td>{(myAlloc?.amount ?? r.totalAmount).toLocaleString()} {currency}</td>
                      <td>{r.date.replace('T', ' ').slice(0, 16)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
