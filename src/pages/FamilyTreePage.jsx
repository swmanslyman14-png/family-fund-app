import React, { useMemo, useState } from 'react';
import { useAppState } from '../context/AppStateContext';
import { useI18n } from '../i18n/I18nContext';
import { StatusBadge } from '../components/ui/Common';

export function FamilyTreePage() {
  const { data } = useAppState();
  const { t, loc } = useI18n();
  const [selectedId, setSelectedId] = useState(data.members[0]?.id || 'm1');
  const [query, setQuery] = useState('');

  const generations = useMemo(() => {
    const groups = [1, 2, 3];
    return groups.map((g) => ({
      generation: g,
      members: data.members.filter((m) => (m.generation || 3) === g),
    }));
  }, [data.members]);

  const selectedMember = data.members.find((m) => m.id === selectedId) || data.members[0];

  const relatives = useMemo(() => {
    if (!selectedMember) return [];
    const list = [];
    data.kinships.forEach((k) => {
      if (k.memberId === selectedMember.id) {
        const other = data.members.find((m) => m.id === k.relatedMemberId);
        if (other) list.push({ member: other, type: k.type });
      } else if (k.relatedMemberId === selectedMember.id) {
        const other = data.members.find((m) => m.id === k.memberId);
        if (other) list.push({ member: other, type: k.type });
      }
    });
    return list;
  }, [data.kinships, data.members, selectedMember]);

  return (
    <>
      <div className="split-layout">
        <section className="card">
          <div className="card-header">
            <h2 className="card-title">{t('tree.heading')}</h2>
            <input
              className="field-input"
              style={{ maxWidth: 260 }}
              placeholder={t('app.search')}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <p style={{ fontSize: '0.84rem', color: 'var(--color-text-secondary)', marginTop: 0 }}>
            {t('tree.selectHint')}
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
            {generations.map((g) => (
              <div key={g.generation} className="tree-level">
                <StatusBadge variant="info">{t('tree.generation', { n: g.generation })}</StatusBadge>
                <div className="tree-row">
                  {g.members.map((m) => {
                    const name = loc(m, 'fullName');
                    const highlighted =
                      query.trim() &&
                      (name.toLowerCase().includes(query.toLowerCase()) ||
                        m.nationalId.includes(query.trim()));
                    return (
                      <div
                        key={m.id}
                        role="button"
                        tabIndex={0}
                        onClick={() => setSelectedId(m.id)}
                        onKeyDown={(e) => e.key === 'Enter' && setSelectedId(m.id)}
                        className={`tree-node ${selectedMember?.id === m.id ? 'selected' : ''} ${
                          m.isExempt ? 'exempt' : ''
                        }`}
                        style={highlighted ? { boxShadow: '0 0 0 3px var(--color-brand-accent)' } : undefined}
                      >
                        <div style={{ fontWeight: 700, fontSize: '0.9rem', marginBottom: 4 }}>
                          {name}
                        </div>
                        <div style={{ fontSize: '0.78rem', color: 'var(--color-text-muted)', marginBottom: 6 }}>
                          {loc(m, 'occupation')}
                        </div>
                        <StatusBadge variant={m.isExempt ? 'warning' : 'success'}>
                          {m.isExempt ? t('members.exempt') : t('members.activeContributor')}
                        </StatusBadge>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </section>

        <aside className="card">
          <div className="card-header">
            <h3 className="card-title">{t('tree.profileDetails')}</h3>
          </div>
          {selectedMember && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: '0.9rem' }}>
              <div>
                <strong>{t('members.fullName')}:</strong> {loc(selectedMember, 'fullName')}
              </div>
              <div>
                <strong>{t('members.occupation')}:</strong> {loc(selectedMember, 'occupation')}
              </div>
              <div>
                <strong>{t('members.birthDate')}:</strong> {selectedMember.birthDate}
              </div>
              {selectedMember.deathDate && (
                <div>
                  <strong>{t('members.deathDate')}:</strong> {selectedMember.deathDate}
                </div>
              )}
              <div>
                <strong>{t('members.exemptStatus')}:</strong>{' '}
                <StatusBadge variant={selectedMember.isExempt ? 'warning' : 'success'}>
                  {selectedMember.isExempt ? t('members.exempt') : t('members.activeContributor')}
                </StatusBadge>
              </div>

              <div style={{ borderTop: '1px solid var(--color-border-default)', paddingTop: 12, marginTop: 6 }}>
                <strong style={{ display: 'block', marginBottom: 8 }}>{t('tree.relatives')}</strong>
                {relatives.length === 0 ? (
                  <div style={{ color: 'var(--color-text-muted)', fontSize: '0.84rem' }}>
                    {t('tree.noRelatives')}
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {relatives.map((r, idx) => (
                      <div
                        key={`${r.member.id}_${idx}`}
                        onClick={() => setSelectedId(r.member.id)}
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          padding: '8px 10px',
                          borderRadius: 8,
                          background: 'var(--color-bg-subtle)',
                          cursor: 'pointer',
                        }}
                      >
                        <span>{loc(r.member, 'fullName')}</span>
                        <StatusBadge variant="info">{t(`members.relations.${r.type}`)}</StatusBadge>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </aside>
      </div>
    </>
  );
}
