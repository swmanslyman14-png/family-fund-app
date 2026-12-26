import React, { useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { useAppState } from '../context/AppStateContext';
import { useI18n } from '../i18n/I18nContext';
import {
  AccessDeniedCard,
  Button,
  EmptyState,
  ErrorBanner,
  InputField,
  KPIStatCard,
  SelectField,
  StatusBadge,
  SupervisorNote,
} from '../components/ui/Common';

export function SubFundsPage() {
  const { data, currentUser, can, createSubFund, initiateTransfer, confirmTransfer } = useAppState();
  const { t, loc } = useI18n();

  const [newFundName, setNewFundName] = useState('');
  const [fromFundId, setFromFundId] = useState(data.funds[0]?.id || 'f1');
  const [toFundId, setToFundId] = useState(data.funds[1]?.id || 'f2');
  const [amount, setAmount] = useState('500');
  const [receiverUserId, setReceiverUserId] = useState(data.users[0]?.id || 'u1');
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  if (!can('view_subfunds_page')) return <AccessDeniedCard />;
  const canManage = can('manage_finance');
  const canConfirm = can('confirm_transfers');
  const currency = t('app.currency');

  const handleCreateSubFund = (e) => {
    e.preventDefault();
    if (!newFundName.trim()) return;
    createSubFund(newFundName.trim(), newFundName.trim(), 0);
    setNewFundName('');
    setSuccessMsg(t('members.savedSuccess'));
  };

  const handleTransfer = (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');
    const res = initiateTransfer({ fromFundId, toFundId, amount, receiverUserId });
    if (!res.ok) return setErrorMsg(t(res.errorKey));
    setSuccessMsg(t('subFunds.transferCreated'));
  };

  const handleConfirm = (transferId) => {
    confirmTransfer(transferId);
    setSuccessMsg(t('subFunds.transferConfirmed'));
  };

  return (
    <>
      {!canManage && <SupervisorNote />}

      <div className="cards-grid-3">
        {data.funds.map((f) => (
          <KPIStatCard
            key={f.id}
            label={`${loc(f, 'name')} (${f.type === 'main' ? t('subFunds.mainFund') : t('subFunds.subFund')})`}
            value={`${f.balance.toLocaleString()} ${currency}`}
            sub={t('subFunds.balance')}
            hero={f.type === 'main'}
          />
        ))}
      </div>

      {errorMsg && <ErrorBanner message={errorMsg} />}
      {successMsg && <div className="banner banner-success">{successMsg}</div>}

      {canManage && (
        <div className="cards-grid-2">
          <section className="card">
            <div className="card-header">
              <h2 className="card-title">{t('subFunds.createSubFund')}</h2>
            </div>
            <form onSubmit={handleCreateSubFund} style={{ display: 'flex', gap: 10, alignItems: 'end', flexWrap: 'wrap' }}>
              <div style={{ flex: 1, minWidth: 200 }}>
                <InputField
                  label={t('subFunds.fundName')}
                  value={newFundName}
                  onChange={(e) => setNewFundName(e.target.value)}
                />
              </div>
              <Button type="submit" variant="secondary">
                {t('app.add')}
              </Button>
            </form>
          </section>

          <section className="card">
            <div className="card-header">
              <h2 className="card-title">{t('subFunds.initiateTransfer')}</h2>
            </div>
            <form onSubmit={handleTransfer} className="form-grid-2">
              <SelectField label={t('subFunds.fromFund')} value={fromFundId} onChange={(e) => setFromFundId(e.target.value)}>
                {data.funds.map((f) => (
                  <option key={f.id} value={f.id}>{loc(f, 'name')}</option>
                ))}
              </SelectField>
              <SelectField label={t('subFunds.toFund')} value={toFundId} onChange={(e) => setToFundId(e.target.value)}>
                {data.funds.map((f) => (
                  <option key={f.id} value={f.id}>{loc(f, 'name')}</option>
                ))}
              </SelectField>
              <InputField
                label={`${t('app.amount')} (${currency})`}
                type="number"
                min="1"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />
              <SelectField
                label={t('subFunds.receiver')}
                value={receiverUserId}
                onChange={(e) => setReceiverUserId(e.target.value)}
              >
                {data.users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {loc(u, 'name')} ({t(`roles.${u.role}`)})
                  </option>
                ))}
              </SelectField>
              <div>
                <Button type="submit" variant="primary">
                  {t('subFunds.initiateTransfer')}
                </Button>
              </div>
            </form>
          </section>
        </div>
      )}

      <section className="card">
        <div className="card-header">
          <h2 className="card-title">{t('subFunds.pendingQueue')}</h2>
        </div>
        {data.transfers.length === 0 ? (
          <EmptyState />
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>{t('subFunds.fromFund')}</th>
                  <th>{t('subFunds.toFund')}</th>
                  <th>{t('app.amount')}</th>
                  <th>{t('subFunds.receiver')}</th>
                  <th>{t('app.status')}</th>
                  <th>{t('app.actions')}</th>
                </tr>
              </thead>
              <tbody>
                {data.transfers.map((tr) => {
                  const fromF = data.funds.find((f) => f.id === tr.fromFundId);
                  const toF = data.funds.find((f) => f.id === tr.toFundId);
                  const receiver = data.users.find((u) => u.id === tr.receiverUserId);
                  const isPending = tr.status === 'pending_confirmation';
                  return (
                    <tr key={tr.id}>
                      <td>{loc(fromF, 'name')}</td>
                      <td>{loc(toF, 'name')}</td>
                      <td><strong>{tr.amount.toLocaleString()} {currency}</strong></td>
                      <td>{loc(receiver, 'name')}</td>
                      <td>
                        <StatusBadge variant={isPending ? 'warning' : 'success'}>
                          {isPending ? t('subFunds.pendingBadge') : t('subFunds.confirmedBadge')}
                        </StatusBadge>
                      </td>
                      <td>
                        {isPending && canConfirm && (tr.receiverUserId === currentUser?.id || currentUser?.role === 'treasurer' || currentUser?.role === 'leader') ? (
                          <Button size="sm" variant="primary" onClick={() => handleConfirm(tr.id)}>
                            <CheckCircle2 size={14} />
                            {t('subFunds.confirmReceipt')}
                          </Button>
                        ) : (
                          <span>{tr.confirmedAt ? tr.confirmedAt.slice(0, 10) : '—'}</span>
                        )}
                      </td>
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
