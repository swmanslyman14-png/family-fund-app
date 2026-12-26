import React, { useMemo, useState } from 'react';
import { UserPlus } from 'lucide-react';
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

const emptyForm = {
  fullNameAr: '',
  fullNameEn: '',
  nationalId: '',
  birthDate: '',
  deathDate: '',
  occupationAr: '',
  occupationEn: '',
  salaryDay: '28',
  generation: '3',
  isExempt: false,
  exemptionReasonAr: '',
  exemptionReasonEn: '',
};

export function MembersPage() {
  const { data, can, saveMember, updateExemption, addKinship } = useAppState();
  const { t, loc } = useI18n();

  const [tab, setTab] = useState('directory'); // 'directory' | 'exemptions' | 'kinship'
  const [search, setSearch] = useState('');
  const [occFilter, setOccFilter] = useState('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [formError, setFormError] = useState('');
  const [toast, setToast] = useState('');

  // Kinship form state (FR-03)
  const [kinA, setKinA] = useState(data.members[0]?.id || 'm1');
  const [kinB, setKinB] = useState(data.members[1]?.id || 'm2');
  const [kinType, setKinType] = useState('parent');

  if (!can('view_members_directory')) return <AccessDeniedCard />;
  const canEditMembers = can('manage_members');
  const canEditExemptions = can('manage_exemptions');
  const canEditKinship = can('manage_kinship');

  const occupations = useMemo(() => {
    const set = new Set(data.members.map((m) => loc(m, 'occupation')).filter(Boolean));
    return ['all', ...Array.from(set)];
  }, [data.members, loc]);

  const filteredMembers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return data.members.filter((m) => {
      const matchOcc = occFilter === 'all' || loc(m, 'occupation') === occFilter;
      if (!matchOcc) return false;
      if (!q) return true;
      return (
        m.fullNameAr.toLowerCase().includes(q) ||
        m.fullNameEn.toLowerCase().includes(q) ||
        m.nationalId.toLowerCase().includes(q) ||
        loc(m, 'occupation').toLowerCase().includes(q)
      );
    });
  }, [data.members, search, occFilter, loc]);

  const openAdd = () => {
    setEditingId(null);
    setForm(emptyForm);
    setFormError('');
    setModalOpen(true);
  };

  const openEdit = (m) => {
    setEditingId(m.id);
    setForm({
      fullNameAr: m.fullNameAr,
      fullNameEn: m.fullNameEn,
      nationalId: m.nationalId,
      birthDate: m.birthDate || '',
      deathDate: m.deathDate || '',
      occupationAr: m.occupationAr || '',
      occupationEn: m.occupationEn || '',
      salaryDay: m.salaryDay ? String(m.salaryDay) : '',
      generation: String(m.generation || 3),
      isExempt: Boolean(m.isExempt),
      exemptionReasonAr: m.exemptionReasonAr || '',
      exemptionReasonEn: m.exemptionReasonEn || '',
    });
    setFormError('');
    setModalOpen(true);
  };

  const handleSave = (e) => {
    e.preventDefault();
    setFormError('');
    const nameStr = form.fullNameAr.trim() || form.fullNameEn.trim();
    if (nameStr.split(/\s+/).length < 4) {
      setFormError(t('members.validationName'));
      return;
    }
    if (!form.nationalId.trim() || form.nationalId.trim().length < 5) {
      setFormError(t('members.validationId'));
      return;
    }
    if (form.birthDate && form.deathDate && form.deathDate < form.birthDate) {
      setFormError(t('members.validationDates'));
      return;
    }
    const res = saveMember(
      {
        ...form,
        fullNameEn: form.fullNameEn.trim() || form.fullNameAr.trim(),
        occupationEn: form.occupationEn.trim() || form.occupationAr.trim(),
        salaryDay: form.salaryDay ? Number(form.salaryDay) : null,
      },
      editingId
    );
    if (!res.ok) {
      setFormError(t(res.errorKey));
      return;
    }
    setModalOpen(false);
    setToast(t('members.savedSuccess'));
  };

  const handleAddKinship = (e) => {
    e.preventDefault();
    if (addKinship(kinA, kinB, kinType)) {
      setToast(t('members.savedSuccess'));
    }
  };

  return (
    <>
      {!canEditMembers && <SupervisorNote />}

      {toast && <div className="banner banner-success">{toast}</div>}

      <div className="tabs">
        <button
          type="button"
          className={`tab-btn ${tab === 'directory' ? 'active' : ''}`}
          onClick={() => setTab('directory')}
        >
          {t('members.directoryTab')}
        </button>
        <button
          type="button"
          className={`tab-btn ${tab === 'exemptions' ? 'active' : ''}`}
          onClick={() => setTab('exemptions')}
        >
          {t('members.exemptionsTab')}
        </button>
        <button
          type="button"
          className={`tab-btn ${tab === 'kinship' ? 'active' : ''}`}
          onClick={() => setTab('kinship')}
        >
          {t('members.kinshipTab')}
        </button>
      </div>

      {tab === 'directory' && (
        <section className="card">
          <div className="card-header">
            <div style={{ display: 'flex', gap: 10, flex: 1, flexWrap: 'wrap' }}>
              <input
                className="field-input"
                style={{ maxWidth: 340 }}
                placeholder={t('members.searchPlaceholder')}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              <select
                className="field-select"
                style={{ maxWidth: 230 }}
                value={occFilter}
                onChange={(e) => setOccFilter(e.target.value)}
              >
                {occupations.map((o) => (
                  <option key={o} value={o}>
                    {o === 'all' ? `${t('members.filterOccupation')}: ${t('app.all')}` : o}
                  </option>
                ))}
              </select>
            </div>
            {canEditMembers && (
              <Button variant="primary" onClick={openAdd}>
                <UserPlus size={16} />
                {t('members.addMember')}
              </Button>
            )}
          </div>

          {filteredMembers.length === 0 ? (
            <EmptyState />
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>{t('members.fullName')}</th>
                    <th>{t('members.nationalId')}</th>
                    <th>{t('members.birthDate')}</th>
                    <th>{t('members.occupation')}</th>
                    <th>{t('members.salaryDay')}</th>
                    <th>{t('members.exemptStatus')}</th>
                    {canEditMembers && <th>{t('app.actions')}</th>}
                  </tr>
                </thead>
                <tbody>
                  {filteredMembers.map((m) => (
                    <tr key={m.id}>
                      <td>
                        <strong>{loc(m, 'fullName')}</strong>
                        {m.deathDate && (
                          <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>
                            {t('members.deceased')}: {m.deathDate}
                          </div>
                        )}
                      </td>
                      <td>{m.nationalId}</td>
                      <td>{m.birthDate}</td>
                      <td>{loc(m, 'occupation')}</td>
                      <td>{m.salaryDay || '—'}</td>
                      <td>
                        <StatusBadge variant={m.isExempt ? 'warning' : 'success'}>
                          {m.isExempt ? t('members.exempt') : t('members.activeContributor')}
                        </StatusBadge>
                      </td>
                      {canEditMembers && (
                        <td>
                          <Button size="sm" variant="outline" onClick={() => openEdit(m)}>
                            {t('app.edit')}
                          </Button>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {tab === 'exemptions' && (
        <section className="card">
          <div className="card-header">
            <h2 className="card-title">{t('members.exemptionsTab')}</h2>
          </div>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>{t('members.fullName')}</th>
                  <th>{t('members.occupation')}</th>
                  <th>{t('members.exemptStatus')}</th>
                  <th>{t('members.exemptionReason')}</th>
                  {canEditExemptions && <th>{t('app.actions')}</th>}
                </tr>
              </thead>
              <tbody>
                {data.members.map((m) => (
                  <tr key={m.id}>
                    <td>{loc(m, 'fullName')}</td>
                    <td>{loc(m, 'occupation')}</td>
                    <td>
                      <StatusBadge variant={m.isExempt ? 'warning' : 'success'}>
                        {m.isExempt ? t('members.exempt') : t('members.activeContributor')}
                      </StatusBadge>
                    </td>
                    <td>{m.isExempt ? loc(m, 'exemptionReason') || '—' : '—'}</td>
                    {canEditExemptions && (
                      <td>
                        <Button
                          size="sm"
                          variant={m.isExempt ? 'outline' : 'secondary'}
                          onClick={() =>
                            updateExemption(
                              m.id,
                              !m.isExempt,
                              'إعفاء إداري من اللجنة',
                              'Committee-approved exemption'
                            )
                          }
                        >
                          {t('members.toggleExempt')}
                        </Button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {tab === 'kinship' && (
        <section className="card">
          <div className="card-header">
            <h2 className="card-title">{t('members.kinshipTab')}</h2>
          </div>

          {canEditKinship && (
            <form
              onSubmit={handleAddKinship}
              className="form-grid-2"
              style={{ marginBottom: 20, alignItems: 'end' }}
            >
              <SelectField
                label={t('members.memberA')}
                value={kinA}
                onChange={(e) => setKinA(e.target.value)}
              >
                {data.members.map((m) => (
                  <option key={m.id} value={m.id}>
                    {loc(m, 'fullName')}
                  </option>
                ))}
              </SelectField>
              <SelectField
                label={t('members.relationType')}
                value={kinType}
                onChange={(e) => setKinType(e.target.value)}
              >
                <option value="parent">{t('members.relations.parent')}</option>
                <option value="child">{t('members.relations.child')}</option>
                <option value="sibling">{t('members.relations.sibling')}</option>
                <option value="spouse">{t('members.relations.spouse')}</option>
              </SelectField>
              <SelectField
                label={t('members.memberB')}
                value={kinB}
                onChange={(e) => setKinB(e.target.value)}
              >
                {data.members.map((m) => (
                  <option key={m.id} value={m.id}>
                    {loc(m, 'fullName')}
                  </option>
                ))}
              </SelectField>
              <div>
                <Button type="submit" variant="primary">
                  {t('members.addKinship')}
                </Button>
              </div>
            </form>
          )}

          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>{t('members.memberA')}</th>
                  <th>{t('members.relationType')}</th>
                  <th>{t('members.memberB')}</th>
                </tr>
              </thead>
              <tbody>
                {data.kinships.map((k) => {
                  const a = data.members.find((m) => m.id === k.memberId);
                  const b = data.members.find((m) => m.id === k.relatedMemberId);
                  return (
                    <tr key={k.id}>
                      <td>{loc(a, 'fullName')}</td>
                      <td>
                        <StatusBadge variant="info">{t(`members.relations.${k.type}`)}</StatusBadge>
                      </td>
                      <td>{loc(b, 'fullName')}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <Modal
        open={modalOpen}
        title={editingId ? t('members.editMember') : t('members.addMember')}
        onClose={() => setModalOpen(false)}
      >
        {formError && (
          <div style={{ marginBottom: 12 }}>
            <ErrorBanner message={formError} />
          </div>
        )}
        <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <InputField
            label={`${t('members.fullName')} (AR)`}
            value={form.fullNameAr}
            onChange={(e) => setForm({ ...form, fullNameAr: e.target.value })}
          />
          <InputField
            label={`${t('members.fullName')} (EN)`}
            value={form.fullNameEn}
            onChange={(e) => setForm({ ...form, fullNameEn: e.target.value })}
          />
          <div className="form-grid-2">
            <InputField
              label={t('members.nationalId')}
              value={form.nationalId}
              onChange={(e) => setForm({ ...form, nationalId: e.target.value })}
            />
            <InputField
              label={t('members.salaryDay')}
              type="number"
              min="1"
              max="31"
              value={form.salaryDay}
              onChange={(e) => setForm({ ...form, salaryDay: e.target.value })}
            />
            <InputField
              label={t('members.birthDate')}
              type="date"
              value={form.birthDate}
              onChange={(e) => setForm({ ...form, birthDate: e.target.value })}
            />
            <InputField
              label={t('members.deathDate')}
              type="date"
              value={form.deathDate}
              onChange={(e) => setForm({ ...form, deathDate: e.target.value })}
            />
            <InputField
              label={`${t('members.occupation')} (AR)`}
              value={form.occupationAr}
              onChange={(e) => setForm({ ...form, occupationAr: e.target.value })}
            />
            <InputField
              label={`${t('members.occupation')} (EN)`}
              value={form.occupationEn}
              onChange={(e) => setForm({ ...form, occupationEn: e.target.value })}
            />
          </div>
          <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 600 }}>
            <input
              type="checkbox"
              checked={form.isExempt}
              onChange={(e) => setForm({ ...form, isExempt: e.target.checked })}
            />
            {t('members.exemptStatus')}
          </label>
          {form.isExempt && (
            <InputField
              label={t('members.exemptionReason')}
              value={form.exemptionReasonAr}
              onChange={(e) =>
                setForm({ ...form, exemptionReasonAr: e.target.value, exemptionReasonEn: e.target.value })
              }
            />
          )}
          <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 8 }}>
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
              {t('app.cancel')}
            </Button>
            <Button type="submit" variant="primary">
              {t('app.save')}
            </Button>
          </div>
        </form>
      </Modal>
    </>
  );
}
