import React from 'react';
import { Link } from 'react-router-dom';
import { useAppState } from '../context/AppStateContext';
import { useI18n } from '../i18n/I18nContext';
import { AccessDeniedCard, Button, KPIStatCard, StatusBadge } from '../components/ui/Common';

export function DashboardPage() {
  const { data, can } = useAppState();
  const { t, loc } = useI18n();

  if (!can('view_dashboard')) return <AccessDeniedCard />;

  const currency = t('app.currency');
  const totalCollected = data.receipts.reduce((s, r) => s + r.totalAmount, 0) +
    data.contributions.reduce((s, c) => s + c.paidAmount, 0) * 0; // Receipts are source of cash collected; also sum donations below
  const contribCollected = data.contributions.reduce((s, c) => s + c.paidAmount, 0);
  const totalSpent = data.expenses.reduce((s, e) => s + e.amount, 0);
  const totalFundsBalance = data.funds.reduce((s, f) => s + f.balance, 0);
  const pendingTransfers = data.transfers.filter((tr) => tr.status === 'pending_confirmation');
  const pendingAmount = pendingTransfers.reduce((s, tr) => s + tr.amount, 0);

  return (
    <>
      <div className="banner banner-info">{t('dashboard.cashOnlyNote')}</div>

      <div className="kpi-grid">
        <KPIStatCard
          label={t('dashboard.totalCollected')}
          value={`${contribCollected.toLocaleString()} ${currency}`}
          sub={t('dashboard.receiptsCount', { count: data.receipts.length })}
          valueColor="var(--color-status-success)"
        />
        <KPIStatCard
          label={t('dashboard.totalSpent')}
          value={`${totalSpent.toLocaleString()} ${currency}`}
          sub={`${data.expenses.length} ${t('finance.expensesTab')}`}
          valueColor="var(--color-brand-accent)"
        />
        <KPIStatCard
          label={t('dashboard.totalRemaining')}
          value={`${totalFundsBalance.toLocaleString()} ${currency}`}
          sub={`${data.funds.length} ${t('subFunds.subFund')}`}
        />
        <KPIStatCard
          label={t('dashboard.pendingTransfers')}
          value={`${pendingAmount.toLocaleString()} ${currency}`}
          sub={t('dashboard.transfersCount', { count: pendingTransfers.length })}
          valueColor="var(--color-status-warning)"
        />
      </div>

      {/* Separate Per-Project Dashboards (FR-13) */}
      <section className="card">
        <div className="card-header">
          <h2 className="card-title">{t('dashboard.perProjectTitle')}</h2>
          {can('manage_projects') && (
            <Link to="/projects">
              <Button size="sm" variant="primary">
                + {t('projects.newProject')}
              </Button>
            </Link>
          )}
        </div>

        <div className="cards-grid-3">
          {data.projects.map((proj) => {
            const projContribs = data.contributions.filter((c) => c.projectId === proj.id);
            const collected = projContribs.reduce((s, c) => s + c.paidAmount, 0);
            const spent = data.expenses
              .filter((e) => e.projectId === proj.id)
              .reduce((s, e) => s + e.amount, 0);
            const remaining = Math.max(0, collected - spent);
            const pct = proj.budget > 0 ? Math.min(100, Math.round((collected / proj.budget) * 100)) : 0;

            return (
              <div key={proj.id} className="card" style={{ padding: 16, boxShadow: 'none' }}>
                <div className="card-header" style={{ marginBottom: 8 }}>
                  <strong style={{ fontSize: '0.96rem' }}>{loc(proj, 'title')}</strong>
                  <StatusBadge variant={proj.status === 'active' ? 'success' : 'neutral'}>
                    {t(`projects.${proj.status}`)}
                  </StatusBadge>
                </div>
                <p style={{ fontSize: '0.82rem', color: 'var(--color-text-secondary)', margin: '0 0 10px' }}>
                  {loc(proj, 'description')}
                </p>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', marginBottom: 6 }}>
                  <span>{t('dashboard.collected')}: <strong>{collected.toLocaleString()} {currency}</strong></span>
                  <span>{t('dashboard.spent')}: <strong>{spent.toLocaleString()} {currency}</strong></span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', marginBottom: 10 }}>
                  <span>{t('dashboard.remaining')}: <strong>{remaining.toLocaleString()} {currency}</strong></span>
                  <span>{pct}%</span>
                </div>
                <div className="progress-track" style={{ marginBottom: 12 }}>
                  <div className="progress-fill" style={{ width: `${pct}%` }} />
                </div>
                <Link to={`/projects/${proj.id}`}>
                  <Button size="sm" variant="secondary" style={{ width: '100%' }}>
                    {t('dashboard.openProject')}
                  </Button>
                </Link>
              </div>
            );
          })}
        </div>
      </section>

      <div className="cards-grid-2">
        <section className="card">
          <div className="card-header">
            <h2 className="card-title">{t('dashboard.recentReceipts')}</h2>
            <Link to="/payments">
              <Button size="sm" variant="outline">{t('app.view')}</Button>
            </Link>
          </div>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>{t('payments.receiptNumber')}</th>
                  <th>{t('payments.mode')}</th>
                  <th>{t('app.amount')}</th>
                  <th>{t('app.date')}</th>
                </tr>
              </thead>
              <tbody>
                {data.receipts.slice(0, 5).map((r) => (
                  <tr key={r.id}>
                    <td><strong>{r.receiptNumber}</strong></td>
                    <td>
                      <StatusBadge variant={r.mode === 'proxy' ? 'info' : 'success'}>
                        {t(`payments.${r.mode}`)}
                      </StatusBadge>
                    </td>
                    <td>{r.totalAmount.toLocaleString()} {currency}</td>
                    <td>{r.date.slice(0, 10)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="card">
          <div className="card-header">
            <h2 className="card-title">{t('dashboard.recentTransfers')}</h2>
            <Link to="/sub-funds">
              <Button size="sm" variant="outline">{t('app.view')}</Button>
            </Link>
          </div>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>{t('subFunds.fromFund')}</th>
                  <th>{t('subFunds.toFund')}</th>
                  <th>{t('app.amount')}</th>
                  <th>{t('app.status')}</th>
                </tr>
              </thead>
              <tbody>
                {data.transfers.map((tr) => {
                  const fromF = data.funds.find((f) => f.id === tr.fromFundId);
                  const toF = data.funds.find((f) => f.id === tr.toFundId);
                  return (
                    <tr key={tr.id}>
                      <td>{loc(fromF, 'name')}</td>
                      <td>{loc(toF, 'name')}</td>
                      <td>{tr.amount.toLocaleString()} {currency}</td>
                      <td>
                        <StatusBadge variant={tr.status === 'confirmed' ? 'success' : 'warning'}>
                          {t(tr.status === 'confirmed' ? 'subFunds.confirmedBadge' : 'subFunds.pendingBadge')}
                        </StatusBadge>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </>
  );
}
