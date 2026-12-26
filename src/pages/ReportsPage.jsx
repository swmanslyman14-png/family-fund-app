import React, { useMemo, useState } from 'react';
import { Download, Printer } from 'lucide-react';
import { useAppState } from '../context/AppStateContext';
import { useI18n } from '../i18n/I18nContext';
import { AccessDeniedCard, Button, EmptyState, KPIStatCard, StatusBadge } from '../components/ui/Common';

export function ReportsPage() {
  const { data, can } = useAppState();
  const { t, loc } = useI18n();

  const [mode, setMode] = useState('member'); // 'member' | 'project' | 'receipt'
  const [scope, setScope] = useState('cumulative'); // 'detailed' | 'cumulative'
  const [filterId, setFilterId] = useState('all');

  if (!can('view_reports')) return <AccessDeniedCard />;
  const currency = t('app.currency');

  const memberRows = useMemo(() => {
    return data.members
      .filter((m) => filterId === 'all' || m.id === filterId)
      .map((m) => {
        const list = data.contributions.filter((c) => c.memberId === m.id);
        const req = list.reduce((s, c) => s + c.requiredAmount, 0);
        const paid = list.reduce((s, c) => s + c.paidAmount, 0);
        return { id: m.id, name: loc(m, 'fullName'), required: req, paid, remaining: Math.max(0, req - paid), items: list };
      });
  }, [data.members, data.contributions, filterId, loc]);

  const projectRows = useMemo(() => {
    return data.projects
      .filter((p) => filterId === 'all' || p.id === filterId)
      .map((p) => {
        const list = data.contributions.filter((c) => c.projectId === p.id);
        const req = list.reduce((s, c) => s + c.requiredAmount, 0);
        const paid = list.reduce((s, c) => s + c.paidAmount, 0);
        const spent = data.expenses.filter((e) => e.projectId === p.id).reduce((s, e) => s + e.amount, 0);
        return { id: p.id, title: loc(p, 'title'), budget: p.budget, required: req, paid, spent, remaining: Math.max(0, paid - spent) };
      });
  }, [data.projects, data.contributions, data.expenses, filterId, loc]);

  const receiptRows = useMemo(() => {
    return data.receipts.filter((r) => filterId === 'all' || r.id === filterId);
  }, [data.receipts, filterId]);

  const totals = useMemo(() => {
    const req = data.contributions.reduce((s, c) => s + c.requiredAmount, 0);
    const paid = data.contributions.reduce((s, c) => s + c.paidAmount, 0);
    return { req, paid, rem: Math.max(0, req - paid) };
  }, [data.contributions]);

  const handleExport = () => {
    const payload =
      mode === 'member' ? memberRows : mode === 'project' ? projectRows : receiptRows;
    const blob = new Blob([JSON.stringify({ mode, scope, generatedAt: new Date().toISOString(), rows: payload }, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `family-fund-report-${mode}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <>
      <div className="kpi-grid">
        <KPIStatCard label={t('reports.totalRequired')} value={`${totals.req.toLocaleString()} ${currency}`} />
        <KPIStatCard label={t('reports.totalPaid')} value={`${totals.paid.toLocaleString()} ${currency}`} valueColor="var(--color-status-success)" />
        <KPIStatCard label={t('reports.totalBalance')} value={`${totals.rem.toLocaleString()} ${currency}`} valueColor="var(--color-brand-accent)" />
        <KPIStatCard label={t('payments.receiptHistory')} value={String(data.receipts.length)} />
      </div>

      <section className="card">
        <div className="card-header">
          <div className="tabs">
            <button
              type="button"
              className={`tab-btn ${mode === 'member' ? 'active' : ''}`}
              onClick={() => { setMode('member'); setFilterId('all'); }}
            >
              {t('reports.modeMember')}
            </button>
            <button
              type="button"
              className={`tab-btn ${mode === 'project' ? 'active' : ''}`}
              onClick={() => { setMode('project'); setFilterId('all'); }}
            >
              {t('reports.modeProject')}
            </button>
            <button
              type="button"
              className={`tab-btn ${mode === 'receipt' ? 'active' : ''}`}
              onClick={() => { setMode('receipt'); setFilterId('all'); }}
            >
              {t('reports.modeReceipt')}
            </button>
          </div>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <select
              className="field-select"
              style={{ width: 'auto' }}
              value={scope}
              onChange={(e) => setScope(e.target.value)}
            >
              <option value="cumulative">{t('reports.cumulative')}</option>
              <option value="detailed">{t('reports.detailed')}</option>
            </select>
            <Button size="sm" variant="outline" onClick={handleExport}>
              <Download size={15} />
              {t('reports.exportJson')}
            </Button>
            <Button size="sm" variant="secondary" onClick={() => window.print()}>
              <Printer size={15} />
              {t('reports.printReport')}
            </Button>
          </div>
        </div>

        {mode === 'member' && (
          memberRows.length === 0 ? <EmptyState /> : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>{t('members.fullName')}</th>
                    <th>{t('projects.required')}</th>
                    <th>{t('projects.paid')}</th>
                    <th>{t('dashboard.remaining')}</th>
                    {scope === 'detailed' && <th>{t('nav.projects')}</th>}
                  </tr>
                </thead>
                <tbody>
                  {memberRows.map((row) => (
                    <tr key={row.id}>
                      <td><strong>{row.name}</strong></td>
                      <td>{row.required.toLocaleString()} {currency}</td>
                      <td>{row.paid.toLocaleString()} {currency}</td>
                      <td>{row.remaining.toLocaleString()} {currency}</td>
                      {scope === 'detailed' && (
                        <td>{row.items.length}</td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        )}

        {mode === 'project' && (
          projectRows.length === 0 ? <EmptyState /> : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>{t('projects.title')}</th>
                    <th>{t('projects.budget')}</th>
                    <th>{t('dashboard.collected')}</th>
                    <th>{t('dashboard.spent')}</th>
                    <th>{t('dashboard.remaining')}</th>
                  </tr>
                </thead>
                <tbody>
                  {projectRows.map((row) => (
                    <tr key={row.id}>
                      <td><strong>{row.title}</strong></td>
                      <td>{row.budget.toLocaleString()} {currency}</td>
                      <td>{row.paid.toLocaleString()} {currency}</td>
                      <td>{row.spent.toLocaleString()} {currency}</td>
                      <td>{row.remaining.toLocaleString()} {currency}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        )}

        {mode === 'receipt' && (
          receiptRows.length === 0 ? <EmptyState /> : (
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
                  {receiptRows.map((r) => {
                    const payer = data.members.find((m) => m.id === r.payerMemberId);
                    return (
                      <tr key={r.id}>
                        <td><strong>{r.receiptNumber}</strong></td>
                        <td>{loc(payer, 'fullName')}</td>
                        <td>
                          <StatusBadge variant={r.mode === 'proxy' ? 'info' : 'success'}>
                            {t(`payments.${r.mode}`)}
                          </StatusBadge>
                        </td>
                        <td>{r.totalAmount.toLocaleString()} {currency}</td>
                        <td>{r.date.replace('T', ' ').slice(0, 16)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )
        )}
      </section>
    </>
  );
}
