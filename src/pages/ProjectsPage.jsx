import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAppState } from '../context/AppStateContext';
import { useI18n } from '../i18n/I18nContext';
import {
  AccessDeniedCard,
  Button,
  EmptyState,
  ErrorBanner,
  InputField,
  SelectField,
  StatusBadge,
  SupervisorNote,
} from '../components/ui/Common';

export function ProjectsPage() {
  const { data, can, createProject } = useAppState();
  const { t, loc } = useI18n();

  const [title, setTitle] = useState('');
  const [fundId, setFundId] = useState(data.funds[0]?.id || 'f1');
  const [budget, setBudget] = useState('4000');
  const [description, setDescription] = useState('');
  const [dueDate, setDueDate] = useState('2027-01-30');
  const [occupationFilter, setOccupationFilter] = useState('all');
  const [distMode, setDistMode] = useState('equal');
  const [selectedIds, setSelectedIds] = useState(() =>
    data.members.filter((m) => !m.isExempt).map((m) => m.id)
  );
  const [customAmounts, setCustomAmounts] = useState({});
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  if (!can('view_projects_page')) return <AccessDeniedCard />;
  const canEdit = can('manage_projects');

  const currency = t('app.currency');
  const occupations = useMemo(() => {
    const set = new Set(data.members.map((m) => loc(m, 'occupation')).filter(Boolean));
    return ['all', ...Array.from(set)];
  }, [data.members, loc]);

  const nonExemptMembers = useMemo(
    () =>
      data.members.filter((m) => {
        if (m.isExempt) return false;
        if (occupationFilter === 'all') return true;
        return loc(m, 'occupation') === occupationFilter;
      }),
    [data.members, occupationFilter, loc]
  );

  const toggleMember = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const equalShare =
    selectedIds.length > 0 && Number(budget) > 0
      ? Number((Number(budget) / selectedIds.length).toFixed(2))
      : 0;

  const handleSubmit = (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');
    if (!title.trim() || Number(budget) <= 0) {
      setErrorMsg(t('projects.validationTitle'));
      return;
    }
    const eligibleSelected = selectedIds.filter((id) => {
      const m = data.members.find((mm) => mm.id === id);
      return m && !m.isExempt;
    });
    if (eligibleSelected.length === 0) {
      setErrorMsg(t('projects.validationContributors'));
      return;
    }

    const allocations = eligibleSelected.map((id) => ({
      memberId: id,
      amount: distMode === 'equal' ? equalShare : Number(customAmounts[id] || 0),
    }));
    if (allocations.some((a) => a.amount <= 0)) {
      setErrorMsg(t('projects.validationAmounts'));
      return;
    }

    createProject({
      fundId,
      titleAr: title.trim(),
      titleEn: title.trim(),
      descriptionAr: description.trim() || title.trim(),
      descriptionEn: description.trim() || title.trim(),
      budget: Number(budget),
      targetCategoryAr: occupationFilter === 'all' ? t('app.all') : occupationFilter,
      targetCategoryEn: occupationFilter === 'all' ? t('app.all') : occupationFilter,
      dueDate,
      allocations,
    });
    setTitle('');
    setDescription('');
    setSuccessMsg(t('projects.createdSuccess'));
  };

  return (
    <>
      {!canEdit && <SupervisorNote />}

      {canEdit && (
        <section className="card">
          <div className="card-header">
            <h2 className="card-title">{t('projects.newProject')} (FR-06)</h2>
            <StatusBadge variant="info">{t('projects.exemptExcluded')}</StatusBadge>
          </div>

          {errorMsg && (
            <div style={{ marginBottom: 14 }}>
              <ErrorBanner message={errorMsg} />
            </div>
          )}
          {successMsg && (
            <div className="banner banner-success" style={{ marginBottom: 14 }}>
              {successMsg}
            </div>
          )}

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="form-grid-2">
              <InputField
                label={t('projects.title')}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={t('projects.title')}
              />
              <SelectField
                label={t('projects.fund')}
                value={fundId}
                onChange={(e) => setFundId(e.target.value)}
              >
                {data.funds.map((f) => (
                  <option key={f.id} value={f.id}>
                    {loc(f, 'name')}
                  </option>
                ))}
              </SelectField>
              <InputField
                label={`${t('projects.budget')} (${currency})`}
                type="number"
                min="1"
                value={budget}
                onChange={(e) => setBudget(e.target.value)}
              />
              <InputField
                label={t('projects.dueDate')}
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
              />
            </div>

            <InputField
              label={t('projects.description')}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />

            <div className="form-grid-2">
              <SelectField
                label={t('projects.targetCategory')}
                value={occupationFilter}
                onChange={(e) => setOccupationFilter(e.target.value)}
              >
                {occupations.map((occ) => (
                  <option key={occ} value={occ}>
                    {occ === 'all' ? t('app.all') : occ}
                  </option>
                ))}
              </SelectField>

              <SelectField
                label={t('projects.distributionMode')}
                value={distMode}
                onChange={(e) => setDistMode(e.target.value)}
              >
                <option value="equal">{t('projects.equalSplit')}</option>
                <option value="custom">{t('projects.customSplit')}</option>
              </SelectField>
            </div>

            <div>
              <div style={{ fontWeight: 700, fontSize: '0.86rem', marginBottom: 8 }}>
                {t('projects.selectContributors')} ({selectedIds.length})
              </div>
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>{t('app.confirm')}</th>
                      <th>{t('members.fullName')}</th>
                      <th>{t('members.occupation')}</th>
                      <th>{t('projects.required')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {nonExemptMembers.map((m) => {
                      const checked = selectedIds.includes(m.id);
                      return (
                        <tr key={m.id}>
                          <td>
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleMember(m.id)}
                            />
                          </td>
                          <td>{loc(m, 'fullName')}</td>
                          <td>{loc(m, 'occupation')}</td>
                          <td>
                            {distMode === 'equal' ? (
                              <strong>
                                {checked ? `${equalShare} ${currency}` : `0 ${currency}`}
                              </strong>
                            ) : (
                              <input
                                type="number"
                                min="0"
                                className="field-input"
                                style={{ maxWidth: 130, padding: '6px 8px' }}
                                disabled={!checked}
                                value={customAmounts[m.id] ?? ''}
                                onChange={(e) =>
                                  setCustomAmounts((prev) => ({ ...prev, [m.id]: e.target.value }))
                                }
                              />
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            <div>
              <Button type="submit" variant="primary">
                {t('projects.createSubmit')}
              </Button>
            </div>
          </form>
        </section>
      )}

      <section className="card">
        <div className="card-header">
          <h2 className="card-title">{t('nav.projects')}</h2>
        </div>
        {data.projects.length === 0 ? (
          <EmptyState />
        ) : (
          <div className="cards-grid-3">
            {data.projects.map((p) => {
              const contribs = data.contributions.filter((c) => c.projectId === p.id);
              const collected = contribs.reduce((s, c) => s + c.paidAmount, 0);
              return (
                <div key={p.id} className="card" style={{ padding: 16, boxShadow: 'none' }}>
                  <div className="card-header" style={{ marginBottom: 8 }}>
                    <strong>{loc(p, 'title')}</strong>
                    <StatusBadge variant={p.status === 'active' ? 'success' : 'neutral'}>
                      {t(`projects.${p.status}`)}
                    </StatusBadge>
                  </div>
                  <div style={{ fontSize: '0.82rem', color: 'var(--color-text-secondary)', marginBottom: 8 }}>
                    {t('projects.targetCategory')}: {loc(p, 'targetCategory')}
                  </div>
                  <div style={{ fontSize: '0.84rem', marginBottom: 12 }}>
                    {t('projects.budget')}: <strong>{p.budget.toLocaleString()} {currency}</strong> •{' '}
                    {t('dashboard.collected')}: <strong>{collected.toLocaleString()} {currency}</strong>
                  </div>
                  <Link to={`/projects/${p.id}`}>
                    <Button size="sm" variant="secondary" style={{ width: '100%' }}>
                      {t('dashboard.openProject')}
                    </Button>
                  </Link>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </>
  );
}
