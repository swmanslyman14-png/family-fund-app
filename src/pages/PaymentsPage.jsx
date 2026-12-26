import React, { useMemo, useState } from 'react';
import { Receipt as ReceiptIcon } from 'lucide-react';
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
import { Modal } from '../components/ui/Modal';

export function PaymentsPage() {
  const { data, can, getSuggestedRelatives, recordPayment } = useAppState();
  const { t, loc } = useI18n();

  const nonExempt = useMemo(() => data.members.filter((m) => !m.isExempt), [data.members]);
  const [mode, setMode] = useState('proxy'); // 'traditional' | 'proxy'
  const [projectId, setProjectId] = useState(data.projects[0]?.id || 'p1');
  const [payerMemberId, setPayerMemberId] = useState(nonExempt[0]?.id || 'm2');
  const [singleMemberId, setSingleMemberId] = useState(nonExempt[0]?.id || 'm2');
  const [totalAmount, setTotalAmount] = useState('300');
  const [splitType, setSplitType] = useState('equal');
  const [selectedRelatives, setSelectedRelatives] = useState(['m5', 'm8', 'm9']);
  const [customShares, setCustomShares] = useState({ m5: '100', m8: '100', m9: '100' });
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [previewReceipt, setPreviewReceipt] = useState(null);

  if (!can('view_payments_page')) return <AccessDeniedCard />;
  const canRecord = can('record_payments');

  const currency = t('app.currency');
  const suggestedRelatives = useMemo(
    () => getSuggestedRelatives(payerMemberId),
    [payerMemberId, getSuggestedRelatives]
  );

  const toggleRelative = (id) => {
    setSelectedRelatives((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const equalShare =
    selectedRelatives.length > 0 && Number(totalAmount) > 0
      ? Number((Number(totalAmount) / selectedRelatives.length).toFixed(2))
      : 0;

  const computedAllocations = useMemo(() => {
    if (mode === 'traditional') {
      return [{ memberId: singleMemberId, amount: Number(totalAmount || 0) }];
    }
    if (splitType === 'equal') {
      return selectedRelatives.map((id, idx) => {
        // Ensure exact rounding reconciliation on last relative (NFR-07)
        if (idx === selectedRelatives.length - 1) {
          const prevSum = equalShare * (selectedRelatives.length - 1);
          return {
            memberId: id,
            amount: Number((Number(totalAmount || 0) - prevSum).toFixed(2)),
          };
        }
        return { memberId: id, amount: equalShare };
      });
    }
    return selectedRelatives.map((id) => ({
      memberId: id,
      amount: Number(customShares[id] || 0),
    }));
  }, [mode, singleMemberId, totalAmount, splitType, selectedRelatives, equalShare, customShares]);

  const allocatedSum = Number(
    computedAllocations.reduce((s, a) => s + Number(a.amount || 0), 0).toFixed(2)
  );
  const diff = Number((Number(totalAmount || 0) - allocatedSum).toFixed(2));
  const isExact = Number(totalAmount) > 0 && computedAllocations.length > 0 && Math.abs(diff) < 0.005;

  const handleSubmit = (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');
    const res = recordPayment({
      projectId,
      payerMemberId: mode === 'traditional' ? singleMemberId : payerMemberId,
      mode,
      totalAmount: Number(totalAmount),
      allocations: computedAllocations,
    });
    if (!res.ok) {
      setErrorMsg(t(res.errorKey));
      return;
    }
    setSuccessMsg(t('payments.receiptIssued', { number: res.receiptNumber }));
    setPreviewReceipt(res.receipt);
  };

  return (
    <>
      {!canRecord && <SupervisorNote />}

      {canRecord && (
        <div className="split-layout">
          <section className="card">
            <div className="card-header">
              <h2 className="card-title">{t('payments.title')}</h2>
            </div>

            <div className="tabs" style={{ marginBottom: 16 }}>
              <button
                type="button"
                className={`tab-btn ${mode === 'traditional' ? 'active' : ''}`}
                onClick={() => {
                  setMode('traditional');
                  setErrorMsg('');
                }}
              >
                {t('payments.modeTraditional')}
              </button>
              <button
                type="button"
                className={`tab-btn ${mode === 'proxy' ? 'active' : ''}`}
                onClick={() => {
                  setMode('proxy');
                  setErrorMsg('');
                }}
              >
                {t('payments.modeProxy')}
              </button>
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
                <SelectField
                  label={t('payments.project')}
                  value={projectId}
                  onChange={(e) => setProjectId(e.target.value)}
                >
                  {data.projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {loc(p, 'title')}
                    </option>
                  ))}
                </SelectField>

                <InputField
                  label={t('payments.cashAmount')}
                  type="number"
                  min="1"
                  step="0.01"
                  value={totalAmount}
                  onChange={(e) => setTotalAmount(e.target.value)}
                />
              </div>

              {mode === 'traditional' ? (
                <SelectField
                  label={t('payments.singleMember')}
                  value={singleMemberId}
                  onChange={(e) => setSingleMemberId(e.target.value)}
                >
                  {nonExempt.map((m) => (
                    <option key={m.id} value={m.id}>
                      {loc(m, 'fullName')} — {m.nationalId}
                    </option>
                  ))}
                </SelectField>
              ) : (
                <>
                  <div className="form-grid-2">
                    <SelectField
                      label={t('payments.payer')}
                      value={payerMemberId}
                      onChange={(e) => {
                        const newPayer = e.target.value;
                        setPayerMemberId(newPayer);
                        const sugg = getSuggestedRelatives(newPayer).map((m) => m.id);
                        if (sugg.length > 0) setSelectedRelatives(sugg);
                      }}
                    >
                      {data.members.map((m) => (
                        <option key={m.id} value={m.id}>
                          {loc(m, 'fullName')}
                        </option>
                      ))}
                    </SelectField>

                    <SelectField
                      label={t('projects.distributionMode')}
                      value={splitType}
                      onChange={(e) => setSplitType(e.target.value)}
                    >
                      <option value="equal">{t('payments.splitEqual')}</option>
                      <option value="custom">{t('payments.splitCustom')}</option>
                    </SelectField>
                  </div>

                  {/* Closest Relatives Suggestions (FR-08) */}
                  <div>
                    <div style={{ fontSize: '0.82rem', fontWeight: 700, marginBottom: 6, color: 'var(--color-brand-primary)' }}>
                      {t('payments.suggestedRelatives')}
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                      {suggestedRelatives.map((rel) => {
                        const active = selectedRelatives.includes(rel.id);
                        return (
                          <Button
                            key={rel.id}
                            type="button"
                            size="sm"
                            variant={active ? 'primary' : 'outline'}
                            onClick={() => toggleRelative(rel.id)}
                          >
                            {loc(rel, 'fullName').split(' ').slice(0, 2).join(' ')}
                          </Button>
                        );
                      })}
                    </div>
                  </div>

                  <SelectField
                    label={t('payments.allEligible')}
                    value=""
                    onChange={(e) => {
                      if (e.target.value && !selectedRelatives.includes(e.target.value)) {
                        setSelectedRelatives((prev) => [...prev, e.target.value]);
                      }
                    }}
                  >
                    <option value="">-- {t('app.add')} --</option>
                    {nonExempt.map((m) => (
                      <option key={m.id} value={m.id}>
                        {loc(m, 'fullName')}
                      </option>
                    ))}
                  </SelectField>

                  <div className="table-wrap">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>{t('members.fullName')}</th>
                          <th>{t('app.amount')}</th>
                          <th>{t('app.actions')}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {computedAllocations.map((alloc) => {
                          const m = data.members.find((mm) => mm.id === alloc.memberId);
                          return (
                            <tr key={alloc.memberId}>
                              <td>{loc(m, 'fullName')}</td>
                              <td>
                                {splitType === 'equal' ? (
                                  <strong>{alloc.amount} {currency}</strong>
                                ) : (
                                  <input
                                    type="number"
                                    min="0"
                                    step="0.01"
                                    className="field-input"
                                    style={{ maxWidth: 120, padding: '6px 8px' }}
                                    value={customShares[alloc.memberId] ?? ''}
                                    onChange={(e) =>
                                      setCustomShares((prev) => ({
                                        ...prev,
                                        [alloc.memberId]: e.target.value,
                                      }))
                                    }
                                  />
                                )}
                              </td>
                              <td>
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="outline"
                                  onClick={() => toggleRelative(alloc.memberId)}
                                >
                                  ×
                                </Button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </>
              )}

              <Button type="submit" variant="primary">
                <ReceiptIcon size={16} />
                {t('payments.submitReceipt')}
              </Button>
            </form>
          </section>

          {/* Live DR-03 / NFR-07 Validator Card */}
          <aside className="card">
            <div className="card-header">
              <h3 className="card-title">{t('payments.previewReceipt')}</h3>
              <StatusBadge variant={isExact ? 'success' : 'danger'}>
                {isExact ? t('payments.exactMatch') : t('payments.mismatchError')}
              </StatusBadge>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: '0.9rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>{t('payments.cashAmount')}:</span>
                <strong>{Number(totalAmount || 0).toLocaleString()} {currency}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>{t('payments.allocatedSum')}:</span>
                <strong>{allocatedSum.toLocaleString()} {currency}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>{t('payments.difference')}:</span>
                <strong style={{ color: isExact ? 'var(--color-status-success)' : 'var(--color-status-danger)' }}>
                  {diff.toLocaleString()} {currency}
                </strong>
              </div>
              <div style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', marginTop: 6 }}>
                {t('payments.receiptNumber')}: <strong>REC-2026-{data.nextReceiptSeq}</strong>
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* Receipt Ledger */}
      <section className="card">
        <div className="card-header">
          <h2 className="card-title">{t('payments.receiptHistory')}</h2>
        </div>
        {data.receipts.length === 0 ? (
          <EmptyState />
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>{t('payments.receiptNumber')}</th>
                  <th>{t('payments.payer')}</th>
                  <th>{t('payments.project')}</th>
                  <th>{t('payments.mode')}</th>
                  <th>{t('app.amount')}</th>
                  <th>{t('app.date')}</th>
                  <th>{t('app.actions')}</th>
                </tr>
              </thead>
              <tbody>
                {data.receipts.map((r) => {
                  const payer = data.members.find((m) => m.id === r.payerMemberId);
                  const proj = data.projects.find((p) => p.id === r.projectId);
                  return (
                    <tr key={r.id}>
                      <td><strong>{r.receiptNumber}</strong></td>
                      <td>{loc(payer, 'fullName')}</td>
                      <td>{loc(proj, 'title')}</td>
                      <td>
                        <StatusBadge variant={r.mode === 'proxy' ? 'info' : 'success'}>
                          {t(`payments.${r.mode}`)}
                        </StatusBadge>
                      </td>
                      <td>{r.totalAmount.toLocaleString()} {currency}</td>
                      <td>{r.date.replace('T', ' ').slice(0, 16)}</td>
                      <td>
                        <Button size="sm" variant="outline" onClick={() => setPreviewReceipt(r)}>
                          {t('payments.previewReceipt')}
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <Modal
        open={Boolean(previewReceipt)}
        title={previewReceipt ? `${t('payments.receiptNumber')}: ${previewReceipt.receiptNumber}` : ''}
        onClose={() => setPreviewReceipt(null)}
      >
        {previewReceipt && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div>
              <strong>{t('app.date')}:</strong> {previewReceipt.date.replace('T', ' ').slice(0, 16)}
            </div>
            <div>
              <strong>{t('app.amount')}:</strong> {previewReceipt.totalAmount.toLocaleString()} {currency}
            </div>
            <table className="data-table">
              <thead>
                <tr>
                  <th>{t('members.fullName')}</th>
                  <th>{t('app.amount')}</th>
                </tr>
              </thead>
              <tbody>
                {previewReceipt.allocations.map((a) => {
                  const m = data.members.find((mm) => mm.id === a.memberId);
                  return (
                    <tr key={a.memberId}>
                      <td>{loc(m, 'fullName')}</td>
                      <td>{a.amount.toLocaleString()} {currency}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Modal>
    </>
  );
}
