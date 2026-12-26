import React, { useMemo, useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowLeftRight,
  Bell,
  BrainCircuit,
  FileBarChart,
  FolderKanban,
  GitFork,
  Globe,
  Landmark,
  LayoutDashboard,
  LogOut,
  Menu,
  Receipt,
  RefreshCw,
  ShieldCheck,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { useAppState } from '../../context/AppStateContext';
import { useI18n } from '../../i18n/I18nContext';
import { getDefaultRouteForRole, ROLES } from '../../data/permissions';
import { Button, ErrorBanner, LoadingSkeleton } from './Common';

export function AppShell({ pageTitleKey, children }) {
  const {
    currentUser,
    can,
    data,
    switchDemoRole,
    logout,
    isLoading,
    simulatedError,
    setSimulatedError,
    triggerSimulatedLoading,
  } = useAppState();
  const { t, loc, toggleLang } = useI18n();
  const navigate = useNavigate();
  const location = useLocation();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const unreadCount = useMemo(() => {
    if (!currentUser) return 0;
    return data.notifications.filter(
      (n) => n.recipientMemberId === currentUser.memberId && !n.isRead
    ).length;
  }, [data.notifications, currentUser]);

  const navItems = useMemo(() => {
    const all = [
      { to: '/dashboard', key: 'nav.dashboard', icon: LayoutDashboard, visible: can('view_dashboard') },
      { to: '/projects', key: 'nav.projects', icon: FolderKanban, visible: can('view_projects_page') },
      { to: '/payments', key: 'nav.payments', icon: Receipt, visible: can('view_payments_page') },
      { to: '/members', key: 'nav.members', icon: Users, visible: can('view_members_directory') },
      { to: '/family-tree', key: 'nav.familyTree', icon: GitFork, visible: can('view_family_tree') },
      { to: '/finance', key: 'nav.finance', icon: Wallet, visible: can('view_finance_page') },
      { to: '/sub-funds', key: 'nav.subFunds', icon: ArrowLeftRight, visible: can('view_subfunds_page') },
      { to: '/reports', key: 'nav.reports', icon: FileBarChart, visible: can('view_reports') },
      { to: '/ai-analytics', key: 'nav.aiAnalytics', icon: BrainCircuit, visible: can('view_ai') },
      { to: '/my-portal', key: 'nav.myPortal', icon: Landmark, visible: can('view_personal_portal') },
      {
        to: '/notifications',
        key: 'nav.notifications',
        icon: Bell,
        visible: can('view_notifications'),
        badge: unreadCount,
      },
      { to: '/governance', key: 'nav.governance', icon: ShieldCheck, visible: can('manage_governance') },
    ];
    return all.filter((item) => item.visible);
  }, [can, unreadCount]);

  const handleRoleChange = (e) => {
    const newRole = e.target.value;
    switchDemoRole(newRole);
    navigate(getDefaultRouteForRole(newRole));
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const renderLinks = (onSelect) =>
    navItems.map((item) => {
      const Icon = item.icon;
      return (
        <NavLink
          key={item.to}
          to={item.to}
          onClick={onSelect}
          className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
        >
          <Icon size={18} />
          <span style={{ flex: 1 }}>{t(item.key)}</span>
          {item.badge > 0 && <span className="badge badge-danger">{item.badge}</span>}
        </NavLink>
      );
    });

  const mobileQuickLinks = navItems.slice(0, 4);

  return (
    <div className="app-shell">
      {/* Desktop Sidebar */}
      <aside className="app-sidebar">
        <div className="sidebar-brand">
          <div className="sidebar-logo">
            <Landmark size={20} />
          </div>
          <div>
            <h2 className="sidebar-title">{t('app.title')}</h2>
            <p className="sidebar-subtitle">
              {currentUser?.role === ROLES.FAMILY_MEMBER
                ? t('app.memberPortal')
                : t('app.committeePortal')}
            </p>
          </div>
        </div>

        <nav className="sidebar-nav" aria-label={t('app.menu')}>
          {renderLinks(undefined)}
        </nav>

        <div
          style={{
            borderTop: '1px solid var(--color-border-default)',
            paddingTop: 12,
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
          }}
        >
          <div style={{ fontSize: '0.82rem', fontWeight: 700 }}>{loc(currentUser, 'name')}</div>
          <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>
            {t(`roles.${currentUser?.role}`)}
          </div>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            <Button size="sm" variant="outline" onClick={() => triggerSimulatedLoading(500)}>
              <RefreshCw size={13} />
              {t('app.simulateLoading')}
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => setSimulatedError((v) => !v)}
            >
              {t('app.simulateError')}
            </Button>
          </div>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {drawerOpen && (
        <div className="mobile-drawer-overlay" onClick={() => setDrawerOpen(false)}>
          <div className="mobile-drawer" onClick={(e) => e.stopPropagation()}>
            <div className="card-header" style={{ marginBottom: 4 }}>
              <strong style={{ color: 'var(--color-brand-primary)' }}>{t('app.title')}</strong>
              <Button size="sm" variant="outline" onClick={() => setDrawerOpen(false)}>
                <X size={16} />
              </Button>
            </div>
            <nav className="sidebar-nav">{renderLinks(() => setDrawerOpen(false))}</nav>
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="app-main">
        <header className="app-topbar">
          <div className="topbar-left">
            <Button
              size="sm"
              variant="outline"
              className="mobile-menu-btn"
              onClick={() => setDrawerOpen(true)}
              aria-label={t('app.menu')}
            >
              <Menu size={18} />
            </Button>
            <h1 className="topbar-page-title">{t(pageTitleKey)}</h1>
          </div>

          <div className="topbar-controls">
            <div className="demo-switcher">
              <label htmlFor="demo-role-select">{t('app.demoRole')}:</label>
              <select
                id="demo-role-select"
                value={currentUser?.role || ROLES.FAMILY_MEMBER}
                onChange={handleRoleChange}
              >
                <option value={ROLES.LEADER}>{t('roles.leader')}</option>
                <option value={ROLES.TREASURER}>{t('roles.treasurer')}</option>
                <option value={ROLES.FUND_MEMBER}>{t('roles.fund_member')}</option>
                <option value={ROLES.FAMILY_MEMBER}>{t('roles.family_member')}</option>
              </select>
            </div>

            <Button size="sm" variant="outline" onClick={toggleLang} data-testid="lang-toggle">
              <Globe size={15} />
              {t('app.switchLang')}
            </Button>

            <Button size="sm" variant="secondary" onClick={handleLogout} data-testid="logout-btn">
              <LogOut size={15} />
              {t('app.logout')}
            </Button>
          </div>
        </header>

        <main className="page-content">
          {simulatedError ? (
            <ErrorBanner onRetry={() => setSimulatedError(false)} />
          ) : isLoading ? (
            <LoadingSkeleton rows={4} />
          ) : (
            children
          )}
        </main>
      </div>

      {/* Mobile Bottom Nav */}
      <nav className="mobile-bottom-nav" aria-label={t('app.menu')}>
        {mobileQuickLinks.map((item) => {
          const Icon = item.icon;
          const active = location.pathname === item.to;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                fontSize: '0.7rem',
                fontWeight: active ? 700 : 500,
                color: active ? 'var(--color-brand-primary)' : 'var(--color-text-secondary)',
              }}
            >
              <Icon size={18} />
              <span>{t(item.key).split(' ')[0]}</span>
            </NavLink>
          );
        })}
      </nav>
    </div>
  );
}
