import React, { useMemo, useState } from 'react';
import { BellRing, Sparkles } from 'lucide-react';
import { useAppState } from '../context/AppStateContext';
import { useI18n } from '../i18n/I18nContext';
import { AccessDeniedCard, Button, KPIStatCard, StatusBadge } from '../components/ui/Common';

export function AIAnalyticsPage() {
  const { data, can, sendSmartReminder } = useAppState();
  const { t, loc } = useI18n();
  const [dispatchedMsg, setDispatchedMsg] = useState('');

  // DR-06: Strictly visible ONLY to Leader and Treasurer
  if (!can('view_ai')) return <AccessDeniedCard />;
  const currency = t('app.currency');

  const analytics = useMemo(() => {
    // 1. Defaulting / overdue members (highest unpaid balances)
    const memberBalances = data.members
      .filter((m) => !m.isExempt)
      .map((m) => {
        const list = data.contributions.filter((c) => c.memberId === m.id);
        const req = list.reduce((s, c) => s + c.requiredAmount, 0);
        const paid = list.reduce((s, c) => s + c.paidAmount, 0);
        return { member: m, required: req, paid, remaining: Math.max(0, req - paid) };
      });

    const defaulting = memberBalances.filter((x) => x.remaining > 0).sort((a, b) => b.remaining - a.remaining);
    const totalOpen = defaulting.reduce((s, x) => s + x.remaining, 0);
    const expectedNextMonth = Math.round(totalOpen * 0.65);

    // 2. Payment-day patterns (e.g. day 20 or 30 from salary cycles & receipts)
    const patternGroups = [
      { dayLabel: '20', count: data.members.filter((m) => m.salaryDay === 20).length + 1 },
      { dayLabel: '25', count: data.members.filter((m) => m.salaryDay === 25).length },
      { dayLabel: '28', count: data.members.filter((m) => m.salaryDay === 28).length },
      { dayLabel: '30', count: data.members.filter((m) => m.salaryDay === 30).length + 1 },
    ];

    // 3. Financial pressure from family tree dependents (children / university students)
    const pressureList = data.members.filter(
      (m) => !m.isExempt && (m.dependentsChildren >= 2 || m.dependentsStudents >= 1)
    );

    return { defaulting, expectedNextMonth, patternGroups, pressureList };
  }, [data.members, data.contributions]);

  const handleReminder = (member, remaining) => {
    sendSmartReminder(member, remaining);
    setDispatchedMsg(t('ai.reminderSent', { name: loc(member, 'fullName') }));
  };

  return (
    <>
      <div className="banner banner-info">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <Sparkles size={18} />
          <span>{t('ai.advisoryBanner')}</span>
        </div>
      </div>

      {dispatchedMsg && <div className="banner banner-success">{dispatchedMsg}</div>}

      <div className="kpi-grid">
        <KPIStatCard
          label={t('ai.nextMonthForecast')}
          value={`${analytics.expectedNextMonth.toLocaleString()} ${currency}`}
          sub={t('ai.forecastSub')}
          valueColor="var(--color-status-info)"
        />
        <KPIStatCard
          label={t('ai.defaultingMembers')}
          value={String(analytics.defaulting.length)}
          valueColor="var(--color-status-danger)"
        />
        <KPIStatCard
          label={t('ai.optimalReminder')}
          value="28–30"
          sub="18:00"
          valueColor="var(--color-brand-primary)"
        />
        <KPIStatCard
          label={t('ai.financialPressure')}
          value={String(analytics.pressureList.length)}
          valueColor="var(--color-brand-accent)"
        />
      </div>

      <div className="cards-grid-2">
        <section className="card">
          <div className="card-header">
            <h2 className="card-title">{t('ai.paymentPatterns')}</h2>
          </div>
          <p style={{ fontSize: '0.84rem', color: 'var(--color-text-secondary)', marginTop: 0 }}>
            {t('ai.patternDesc')}
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {analytics.patternGroups.map((g) => (
              <div key={g.dayLabel}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.84rem', marginBottom: 4 }}>
                  <span>{t('members.salaryDay')}: <strong>{g.dayLabel}</strong></span>
                  <strong>{g.count}</strong>
                </div>
                <div className="progress-track">
                  <div className="progress-fill" style={{ width: `${Math.min(100, g.count * 25)}%` }} />
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="card">
          <div className="card-header">
            <h2 className="card-title">{t('ai.financialPressure')}</h2>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {analytics.pressureList.map((m) => (
              <div
                key={m.id}
                style={{
                  padding: 12,
                  borderRadius: 10,
                  background: 'var(--color-bg-subtle)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 10,
                }}
              >
                <div>
                  <strong>{loc(m, 'fullName')}</strong>
                  <div style={{ fontSize: '0.78rem', color: 'var(--color-text-secondary)' }}>
                    {m.dependentsChildren > 0 && `${t('ai.pressureReasonChildren')} (${m.dependentsChildren})`}
                    {m.dependentsStudents > 0 && ` • ${t('ai.pressureReasonStudents')} (${m.dependentsStudents})`}
                  </div>
                </div>
                <StatusBadge variant="warning">{t('ai.financialPressure')}</StatusBadge>
              </div>
            ))}
          </div>
        </section>
      </div>

      <section className="card">
        <div className="card-header">
          <h2 className="card-title">{t('ai.defaultingMembers')}</h2>
        </div>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>{t('members.fullName')}</th>
                <th>{t('projects.required')}</th>
                <th>{t('projects.paid')}</th>
                <th>{t('dashboard.remaining')}</th>
                <th>{t('ai.optimalReminder')}</th>
                <th>{t('app.actions')}</th>
              </tr>
            </thead>
            <tbody>
              {analytics.defaulting.map((row) => (
                <tr key={row.member.id}>
                  <td><strong>{loc(row.member, 'fullName')}</strong></td>
                  <td>{row.required.toLocaleString()} {currency}</td>
                  <td>{row.paid.toLocaleString()} {currency}</td>
                  <td><strong style={{ color: 'var(--color-status-danger)' }}>{row.remaining.toLocaleString()} {currency}</strong></td>
                  <td>{row.member.salaryDay || 28}</td>
                  <td>
                    <Button size="sm" variant="secondary" onClick={() => handleReminder(row.member, row.remaining)}>
                      <BellRing size={14} />
                      {t('ai.sendReminder')}
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
