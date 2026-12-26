import React, { useState } from 'react';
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

export function FinancePage() {
  const { data, can, recordExpense, recordDonation, createLoan, repayLoan } = useAppState();
  const { t, loc } = useI18n();

  const [tab, setTab] = useState('expenses'); // 'expenses' | 'donations' | 'loans'
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Expense form
  const [expFund, setExpFund] = useState('f1');
  const [expProj, setExpProj] = useState('');
  const [expCat, setExpCat] = useState('eid_gift');
  const [expAmt, setExpAmt] = useState('');
  const [expReason, setExpReason] = useState('');
  const [expDate, setExpDate] = useState('2026-12-16');

  // Donation form
  const [donFund, setDonFund] = useState('f1');
  const [donorName, setDonorName] = useState('');
  const [donAmt, setDonAmt] = useState('');
  const [donDate, setDonDate] = useState('2026-12-16');
  const [donNotes, setDonNotes] = useState('');

  // Loan form
  const [loanFund, setLoanFund] = useState('f1');
  const [borrowerId, setBorrowerId] = useState(data.members[1]?.id || 'm2');
  const [loanAmt, setLoanAmt] = useState('');
  const [loanDate, setLoanDate] = useState('2026-12-16');
  const [loanNotes, setLoanNotes] = useState('');
  const [repayInputs, setRepayInputs] = useState({});

  if (!can('view_finance_page')) return <AccessDeniedCard />;
  const canEdit = can('manage_finance');
  const currency = t('app.currency');

  const handleExpense = (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');
    const res = recordExpense({
      fundId: expFund,
      projectId: expProj || null,
      category: expCat,
      amount: expAmt,
      reasonAr: expReason || t(`finance.categories.${expCat}`),
      reasonEn: expReason || t(`finance.categories.${expCat}`),
      date: expDate,
    });
    if (!res.ok) return setErrorMsg(t(res.errorKey));
    setExpAmt('');
    setExpReason('');
    setSuccessMsg(t('members.savedSuccess'));
  };

  const handleDonation = (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');
    const res = recordDonation({
      fundId: donFund,
      donorNameAr: donorName || t('finance.donorName'),
      donorNameEn: donorName || t('finance.donorName'),
      amount: donAmt,
      date: donDate,
      notesAr: donNotes,
      notesEn: donNotes,
    });
    if (!res.ok) return setErrorMsg(t(res.errorKey));
    setDonorName('');
    setDonAmt('');
    setDonNotes('');
    setSuccessMsg(t('members.savedSuccess'));
  };

  const handleLoan = (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');
    const res = createLoan({
      fundId: loanFund,
      borrowerMemberId: borrowerId,
      principalAmount: loanAmt,
      issuedDate: loanDate,
      notesAr: loanNotes,
      notesEn: loanNotes,
    });
    if (!res.ok) return setErrorMsg(t(res.errorKey));
    setLoanAmt('');
    setLoanNotes('');
    setSuccessMsg(t('members.savedSuccess'));
  };

  const handleRepay = (loanId) => {
    setErrorMsg('');
    setSuccessMsg('');
    const res = repayLoan(loanId, repayInputs[loanId]);
    if (!res.ok) return setErrorMsg(t(res.errorKey));
    setRepayInputs((p) => ({ ...p, [loanId]: '' }));
    setSuccessMsg(t('members.savedSuccess'));
  };

  return (
    <>
      {!canEdit && <SupervisorNote />}

      <div className="tabs">
        <button
          type="button"
          className={`tab-btn ${tab === 'expenses' ? 'active' : ''}`}
          onClick={() => { setTab('expenses'); setErrorMsg(''); setSuccessMsg(''); }}
        >
          {t('finance.expensesTab')}
        </button>
        <button
          type="button"
          className={`tab-btn ${tab === 'donations' ? 'active' : ''}`}
          onClick={() => { setTab('donations'); setErrorMsg(''); setSuccessMsg(''); }}
        >
          {t('finance.donationsTab')}
        </button>
        <button
          type="button"
          className={`tab-btn ${tab === 'loans' ? 'active' : ''}`}
          onClick={() => { setTab('loans'); setErrorMsg(''); setSuccessMsg(''); }}
        >
          {t('finance.loansTab')}
        </button>
      </div>

      {errorMsg && <ErrorBanner message={errorMsg} />}
      {successMsg && <div className="banner banner-success">{successMsg}</div>}

      {tab === 'expenses' && (
        <>
          {canEdit && (
            <section className="card">
              <div className="card-header">
                <h2 className="card-title">{t('finance.addExpense')}</h2>
              </div>
              <form onSubmit={handleExpense} className="form-grid-2">
                <SelectField label={t('projects.fund')} value={expFund} onChange={(e) => setExpFund(e.target.value)}>
                  {data.funds.map((f) => (
                    <option key={f.id} value={f.id}>{loc(f, 'name')}</option>
                  ))}
                </SelectField>
                <SelectField label={t('finance.category')} value={expCat} onChange={(e) => setExpCat(e.target.value)}>
                  <option value="eid_gift">{t('finance.categories.eid_gift')}</option>
                  <option value="student_aid">{t('finance.categories.student_aid')}</option>
                  <option value="project_op">{t('finance.categories.project_op')}</option>
                  <option value="general">{t('finance.categories.general')}</option>
                </SelectField>
                <InputField
                  label={`${t('app.amount')} (${currency})`}
                  type="number"
                  min="1"
                  value={expAmt}
                  onChange={(e) => setExpAmt(e.target.value)}
                />
                <InputField label={t('app.date')} type="date" value={expDate} onChange={(e) => setExpDate(e.target.value)} />
                <SelectField label={t('finance.linkedProject')} value={expProj} onChange={(e) => setExpProj(e.target.value)}>
                  <option value="">—</option>
                  {data.projects.map((p) => (
                    <option key={p.id} value={p.id}>{loc(p, 'title')}</option>
                  ))}
                </SelectField>
                <InputField label={t('finance.reason')} value={expReason} onChange={(e) => setExpReason(e.target.value)} />
                <div>
                  <Button type="submit" variant="primary">{t('finance.addExpense')}</Button>
                </div>
              </form>
            </section>
          )}

          <section className="card">
            {data.expenses.length === 0 ? (
              <EmptyState />
            ) : (
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>{t('finance.category')}</th>
                      <th>{t('finance.reason')}</th>
                      <th>{t('app.amount')}</th>
                      <th>{t('app.date')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.expenses.map((ex) => (
                      <tr key={ex.id}>
                        <td><StatusBadge variant="neutral">{t(`finance.categories.${ex.category}`)}</StatusBadge></td>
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
        </>
      )}

      {tab === 'donations' && (
        <>
          {canEdit && (
            <section className="card">
              <div className="card-header">
                <h2 className="card-title">{t('finance.addDonation')}</h2>
              </div>
              <form onSubmit={handleDonation} className="form-grid-2">
                <SelectField label={t('projects.fund')} value={donFund} onChange={(e) => setDonFund(e.target.value)}>
                  {data.funds.map((f) => (
                    <option key={f.id} value={f.id}>{loc(f, 'name')}</option>
                  ))}
                </SelectField>
                <InputField label={t('finance.donorName')} value={donorName} onChange={(e) => setDonorName(e.target.value)} />
                <InputField
                  label={`${t('app.amount')} (${currency})`}
                  type="number"
                  min="1"
                  value={donAmt}
                  onChange={(e) => setDonAmt(e.target.value)}
                />
                <InputField label={t('app.date')} type="date" value={donDate} onChange={(e) => setDonDate(e.target.value)} />
                <InputField label={t('app.notes')} value={donNotes} onChange={(e) => setDonNotes(e.target.value)} />
                <div style={{ display: 'flex', alignItems: 'end' }}>
                  <Button type="submit" variant="primary">{t('finance.addDonation')}</Button>
                </div>
              </form>
            </section>
          )}

          <section className="card">
            {data.donations.length === 0 ? (
              <EmptyState />
            ) : (
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>{t('finance.donorName')}</th>
                      <th>{t('projects.fund')}</th>
                      <th>{t('app.amount')}</th>
                      <th>{t('app.date')}</th>
                      <th>{t('app.notes')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.donations.map((d) => {
                      const f = data.funds.find((ff) => ff.id === d.fundId);
                      return (
                        <tr key={d.id}>
                          <td><strong>{loc(d, 'donorName')}</strong></td>
                          <td>{loc(f, 'name')}</td>
                          <td>{d.amount.toLocaleString()} {currency}</td>
                          <td>{d.date}</td>
                          <td>{loc(d, 'notes')}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}

      {tab === 'loans' && (
        <>
          {canEdit && (
            <section className="card">
              <div className="card-header">
                <h2 className="card-title">{t('finance.addLoan')}</h2>
              </div>
              <form onSubmit={handleLoan} className="form-grid-2">
                <SelectField label={t('projects.fund')} value={loanFund} onChange={(e) => setLoanFund(e.target.value)}>
                  {data.funds.map((f) => (
                    <option key={f.id} value={f.id}>{loc(f, 'name')}</option>
                  ))}
                </SelectField>
                <SelectField label={t('finance.borrower')} value={borrowerId} onChange={(e) => setBorrowerId(e.target.value)}>
                  {data.members.map((m) => (
                    <option key={m.id} value={m.id}>{loc(m, 'fullName')}</option>
                  ))}
                </SelectField>
                <InputField
                  label={`${t('app.amount')} (${currency})`}
                  type="number"
                  min="1"
                  value={loanAmt}
                  onChange={(e) => setLoanAmt(e.target.value)}
                />
                <InputField label={t('app.date')} type="date" value={loanDate} onChange={(e) => setLoanDate(e.target.value)} />
                <InputField label={t('app.notes')} value={loanNotes} onChange={(e) => setLoanNotes(e.target.value)} />
                <div style={{ display: 'flex', alignItems: 'end' }}>
                  <Button type="submit" variant="primary">{t('finance.addLoan')}</Button>
                </div>
              </form>
            </section>
          )}

          <section className="card">
            {data.loans.length === 0 ? (
              <EmptyState />
            ) : (
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>{t('finance.borrower')}</th>
                      <th>{t('app.amount')}</th>
                      <th>{t('finance.repaid')}</th>
                      <th>{t('finance.remainingLoan')}</th>
                      <th>{t('app.status')}</th>
                      {canEdit && <th>{t('finance.repayAmount')}</th>}
                    </tr>
                  </thead>
                  <tbody>
                    {data.loans.map((l) => {
                      const borrower = data.members.find((m) => m.id === l.borrowerMemberId);
                      const rem = Math.max(0, l.principalAmount - l.repaidAmount);
                      return (
                        <tr key={l.id}>
                          <td><strong>{loc(borrower, 'fullName')}</strong></td>
                          <td>{l.principalAmount.toLocaleString()} {currency}</td>
                          <td>{l.repaidAmount.toLocaleString()} {currency}</td>
                          <td>{rem.toLocaleString()} {currency}</td>
                          <td>
                            <StatusBadge variant={rem === 0 ? 'success' : 'warning'}>
                              {rem === 0 ? t('finance.repaidStatus') : t('finance.activeLoan')}
                            </StatusBadge>
                          </td>
                          {canEdit && (
                            <td>
                              {rem > 0 && (
                                <div style={{ display: 'flex', gap: 6 }}>
                                  <input
                                    type="number"
                                    min="1"
                                    max={rem}
                                    className="field-input"
                                    style={{ maxWidth: 100, padding: '5px 8px' }}
                                    value={repayInputs[l.id] || ''}
                                    onChange={(e) =>
                                      setRepayInputs((p) => ({ ...p, [l.id]: e.target.value }))
                                    }
                                  />
                                  <Button size="sm" variant="secondary" onClick={() => handleRepay(l.id)}>
                                    {t('app.save')}
                                  </Button>
                                </div>
                              )}
                            </td>
                          )}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </>
  );
}
