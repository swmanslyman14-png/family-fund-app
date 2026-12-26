import React from 'react';
import { Link, useParams } from 'react-router-dom';
import { useAppState } from '../context/AppStateContext';
import { useI18n } from '../i18n/I18nContext';
import { AccessDeniedCard, Button, EmptyState, KPIStatCard, StatusBadge } from '../components/ui/Common';

export function ProjectDetailPage() {
  const { id } = useParams();
  const { data, can } = useAppState();
  const { t, loc } = useI18n();

  if (!can('view_dashboard')) return <AccessDeniedCard />;

  const project = data.projects.find((p) => p.id === id);
  if (!project) {
    return (
      <EmptyState
        action={
          <Link to="/dashboard">
            <Button variant="primary">{t('nav.dashboard')}</Button>
          </Link>
        }
      />
    );
  }

  const currency = t('app.currency');
  const contribs = data.contributions.filter((c) => c.projectId === project.id);
  const collected = contribs.reduce((s, c) => s + c.paidAmount, 0);
  const expenses = data.expenses.filter((e) => e.projectId === project.id);
  const spent = expenses.reduce((s, e) => s + e.amount, 0);
  const remaining = Math.max(0, collected - spent);
  const receipts = data.receipts.filter((r) => r.projectId === project.id);

  return (
    <>
      <div className="card-header">
        <div>
          <h2 style={{ margin: 0 }}>{loc(project, 'title')}</h2>
          <div style={{ fontSize: '0.86rem', color: 'var(--color-text-secondary)' }}>
            {loc(project, 'description')}
          </div>
        </div>
        <Link to="/dashboard">
          <Button variant="outline" size="sm">{t('nav.dashboard')}</Button>
        </Link>
      </div>

      <div className="kpi-grid">
        <KPIStatCard label={t('projects.budget')} value={`${project.budget.toLocaleString()} ${currency}`} />
        <KPIStatCard label={t('dashboard.collected')} value={`${collected.toLocaleString()} ${currency}`} valueColor="var(--color-status-success)" />
        <KPIStatCard label={t('dashboard.spent')} value={`${spent.toLocaleString()} ${currency}`} valueColor="var(--color-brand-accent)" />
        <KPIStatCard label={t('dashboard.remaining')} value={`${remaining.toLocaleString()} ${currency}`} />
      </div>

      <section className="card">
        <div className="card-header">
          <h3 className="card-title">{t('projects.contributorsList')}</h3>
        </div>
        {contribs.length === 0 ? (
          <EmptyState />
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>{t('members.fullName')}</th>
                  <th>{t('projects.required')}</th>
                  <th>{t('projects.paid')}</th>
                  <th>{t('dashboard.remaining')}</th>
                  <th>{t('projects.dueDate')}</th>
                  <th>{t('app.status')}</th>
                </tr>
              </thead>
              <tbody>
                {contribs.map((c) => {
                  const m = data.members.find((mm) => mm.id === c.memberId);
                  const rem = Math.max(0, c.requiredAmount - c.paidAmount);
                  return (
                    <tr key={c.id}>
                      <td>{loc(m, 'fullName')}</td>
                      <td>{c.requiredAmount.toLocaleString()} {currency}</td>
                      <td>{c.paidAmount.toLocaleString()} {currency}</td>
                      <td>{rem.toLocaleString()} {currency}</td>
                      <td>{c.dueDate}</td>
                      <td>
                        <StatusBadge variant={rem === 0 ? 'success' : 'warning'}>
                          {rem === 0 ? t('projects.completed') : t('projects.active')}
                        </StatusBadge>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <div className="cards-grid-2">
        <section className="card">
          <div className="card-header">
            <h3 className="card-title">{t('projects.projectReceipts')}</h3>
          </div>
          {receipts.length === 0 ? (
            <EmptyState />
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>{t('payments.receiptNumber')}</th>
                    <th>{t('app.amount')}</th>
                    <th>{t('app.date')}</th>
                  </tr>
                </thead>
                <tbody>
                  {receipts.map((r) => (
                    <tr key={r.id}>
                      <td><strong>{r.receiptNumber}</strong></td>
                      <td>{r.totalAmount.toLocaleString()} {currency}</td>
                      <td>{r.date.slice(0, 10)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="card">
          <div className="card-header">
            <h3 className="card-title">{t('projects.projectExpenses')}</h3>
          </div>
          {expenses.length === 0 ? (
            <EmptyState />
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>{t('finance.reason')}</th>
                    <th>{t('app.amount')}</th>
                    <th>{t('app.date')}</th>
                  </tr>
                </thead>
                <tbody>
                  {expenses.map((ex) => (
                    <tr key={ex.id}>
                      <td>{loc(ex, 'reason')}</td>
                      <td>{ex.amount.toLocaleString()} {currency}</td>
                      <td>{ex.date}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </>
  );
}
