import { useState, useEffect } from 'react';
import type { ReactNode } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { Emblem } from './Emblem';
import { authorityIprReturnApi } from '@/api/authority';
import { hodIprReturnApi } from '@/api/hod';
import { employeeNotificationApi, employeeMeApi } from '@/api/employee';
import { formatDate } from '@/utils/format';

interface BellNotification {
  id: number;
  title: string;
  message: string;
  type: 'success' | 'warning' | 'info';
}

// ── Nav item type ──────────────────────────────────────────────────────────────

interface NavItem {
  to: string;
  label: string;
  icon: ReactNode;
}

interface Props {
  children: ReactNode;
}

// ── Shared icons ───────────────────────────────────────────────────────────────

const ICONS = {
  dashboard: (
    <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
    </svg>
  ),
  fileText: (
    <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
    </svg>
  ),
  users: (
    <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-2a4 4 0 00-3-3.87M9 20H4v-2a4 4 0 013-3.87m6-1.13a4 4 0 10-4-4 4 4 0 004 4zm6 0a4 4 0 10-4-4" />
    </svg>
  ),
  bell: (
    <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
    </svg>
  ),
  clipboardCheck: (
    <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-5 9l2 2 4-4" />
    </svg>
  ),
  clock: (
    <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  ),
  help: (
    <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  ),
  logout: (
    <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
    </svg>
  ),
  chevronDown: (
    <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
    </svg>
  ),
  profile: (
    <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M5.121 17.804A13.937 13.937 0 0112 16c2.5 0 4.847.655 6.879 1.804M15 10a3 3 0 11-6 0 3 3 0 016 0z" />
    </svg>
  ),
  office: (
    <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
    </svg>
  ),
  department: (
    <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M3 21v-4m22 4v-4m-3.1-3.1a2 2 0 00-2.828 0L9 17l-3-3 5-5a2 2 0 012.828 0l3 3 5-5" />
    </svg>
  ),
  key: (
    <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
    </svg>
  ),
};

// ── Nav definitions ────────────────────────────────────────────────────────────

const authorityNav: NavItem[] = [
  { to: '/authority/dashboard',    label: 'Dashboard',   icon: ICONS.dashboard },
  { to: '/authority/departments',  label: 'Departments', icon: ICONS.department },
  { to: '/authority/offices',      label: 'Offices',     icon: ICONS.office },
  { to: '/authority/employees',    label: 'Employees',   icon: ICONS.users },
  { to: '/authority/users',        label: 'User Credentials', icon: ICONS.key },
  { to: '/authority/ipr-returns',  label: 'Forwarded Returns', icon: ICONS.clipboardCheck },
];

const hodNav: NavItem[] = [
  { to: '/hod/dashboard',     label: 'Dashboard',    icon: ICONS.dashboard },
  { to: '/profile',           label: 'My Profile',   icon: ICONS.profile },
  { to: '/hod/returns',       label: 'IPR Returns',  icon: ICONS.clipboardCheck },
  { to: '/hod/employees',     label: 'Dept Employees', icon: ICONS.users },
  { to: '/hod/notifications', label: 'Filing Window', icon: ICONS.bell },
];

// Employee nav is split: top item(s) + collapsible IPR group
const employeeNavTop: NavItem[] = [
  { to: '/dashboard', label: 'Dashboard', icon: ICONS.dashboard },
  { to: '/profile',   label: 'My Profile', icon: ICONS.profile },
];

const employeeNavIpr: NavItem[] = [
  { to: '/my-returns', label: 'My IPR Returns', icon: ICONS.fileText },
  { to: '/history',    label: 'History',        icon: ICONS.clock },
];

// ── Breadcrumb helper ──────────────────────────────────────────────────────────

function buildBreadcrumbs(pathname: string): { label: string; path: string }[] {
  const home = { label: 'Home', path: '/' };

  // Authority routes
  if (pathname === '/authority/dashboard')  return [home];
  if (pathname === '/authority/departments') return [home, { label: 'Departments', path: '/authority/departments' }];
  if (pathname === '/authority/offices')     return [home, { label: 'Offices', path: '/authority/offices' }];
  if (pathname === '/authority/employees')   return [home, { label: 'Employees', path: '/authority/employees' }];
  if (pathname === '/authority/users')       return [home, { label: 'User Credentials', path: '/authority/users' }];
  if (pathname === '/authority/ipr-returns') return [home, { label: 'Forwarded Returns', path: '/authority/ipr-returns' }];
  
  if (pathname.startsWith('/authority/returns')) {
    const base = [home, { label: 'All Returns', path: '/authority/returns' }];
    const m = pathname.match(/^\/authority\/returns\/(\d+)/);
    if (m) return [...base, { label: `Return #${m[1]}`, path: pathname }];
    return base;
  }

  // Employee routes
  if (pathname === '/dashboard') return [home];

  if (pathname.startsWith('/my-returns')) {
    const base = [home, { label: 'My IPR Returns', path: '/my-returns' }];
    if (pathname === '/my-returns/new') return [...base, { label: 'New Return', path: '/my-returns/new' }];
    const m = pathname.match(/^\/my-returns\/(\d+)/);
    if (m) return [...base, { label: `Return #${m[1]}`, path: pathname }];
    return base;
  }

  if (pathname.startsWith('/history')) {
    const base = [home, { label: 'History', path: '/history' }];
    const m = pathname.match(/^\/history\/(\d+)/);
    if (m) return [...base, { label: `Return #${m[1]}`, path: pathname }];
    return base;
  }

  // HOD routes
  if (pathname === '/hod/dashboard') return [home];

  if (pathname.startsWith('/hod/returns')) {
    const base = [home, { label: 'IPR Returns', path: '/hod/returns' }];
    const m = pathname.match(/^\/hod\/returns\/(\d+)/);
    if (m) return [...base, { label: `Return #${m[1]}`, path: pathname }];
    return base;
  }

  if (pathname === '/hod/employees')     return [home, { label: 'Employees',     path: '/hod/employees' }];
  if (pathname === '/hod/notifications') return [home, { label: 'Filing Windows', path: '/hod/notifications' }];
  if (pathname === '/profile')           return [home, { label: 'My Profile', path: '/profile' }];

  return [home];
}

// ── NavLink helper ─────────────────────────────────────────────────────────────

function SideNavLink({ item, onClick }: { item: NavItem; onClick: () => void }) {
  return (
    <NavLink
      to={item.to}
      onClick={onClick}
      end={item.to === '/dashboard' || item.to === '/hod/dashboard' || item.to === '/authority/dashboard'}
      className={({ isActive }) =>
        `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition ${
          isActive
            ? 'bg-blue-600 text-white shadow-sm'
            : 'text-blue-100 hover:bg-white/10'
        }`
      }
    >
      {item.icon}
      {item.label}
    </NavLink>
  );
}

// ── Main component ─────────────────────────────────────────────────────────────

const AppLayout: React.FC<Props> = ({ children }) => {
  const { user, role, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [iprGroupOpen, setIprGroupOpen] = useState(true);
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);
  const [bellOpen, setBellOpen] = useState(false);
  const [bellNotifications, setBellNotifications] = useState<BellNotification[]>([]);

  useEffect(() => {
    if (!role) return;
    
    if (role === 'ROLE_EMPLOYEE') {
      // Get active filing window for employee's office
      // Need office ID. Fetch from me endpoint first.
      employeeMeApi.getMe().then((emp) => {
        if (emp?.officeId) {
          employeeNotificationApi.getActive(emp.officeId)
            .then((n) => {
              if (n && n.id) {
                const today = new Date().toISOString().slice(0, 10);
                const isOpen = n.active && today >= n.startDate && today <= n.endDate;
                setBellNotifications([{
                  id: n.id,
                  title: `Filing Window — ${n.session}`,
                  message: isOpen
                    ? `Open until ${formatDate(n.endDate)}`
                    : `Scheduled: ${formatDate(n.startDate)} – ${formatDate(n.endDate)}`,
                  type: isOpen ? 'success' : 'warning',
                }]);
              } else {
                setBellNotifications([]);
              }
            })
            .catch(() => setBellNotifications([]));
        }
      });
    } else if (role === 'ROLE_HOD') {
      // Get pending returns count for HOD
      hodIprReturnApi.getPending()
        .then((pending) => {
          const notifications: BellNotification[] = [];
          if (pending && pending.length > 0) {
            notifications.push({
              id: 1,
              title: 'Returns Awaiting Review',
              message: `${pending.length} return${pending.length > 1 ? 's' : ''} submitted and waiting for your approval`,
              type: 'warning',
            });
          }
          setBellNotifications(notifications);
        })
        .catch(() => setBellNotifications([]));
    } else if (role === 'ROLE_AUTHORITY') {
      authorityIprReturnApi.getHodPending()
        .then((pending) => {
          const notifications: BellNotification[] = [];
          if (pending && pending.length > 0) {
            notifications.push({
              id: 1,
              title: 'Forwarded Returns Awaiting Review',
              message: `${pending.length} return${pending.length > 1 ? 's' : ''} forwarded and waiting for your approval`,
              type: 'warning',
            });
          }
          setBellNotifications(notifications);
        })
        .catch(() => setBellNotifications([]));
    }
  }, [role, user]);

  const displayName = user?.name ?? 'User';
  
  const designationLine = role === 'ROLE_AUTHORITY'
    ? 'Super Admin'
    : role === 'ROLE_HOD'
    ? 'Head of Department'
    : 'Employee';

  const initials = displayName
    .split(' ')
    .map((p: string) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  const breadcrumbs = buildBreadcrumbs(location.pathname);
  const showBreadcrumb = breadcrumbs.length > 1;

  function handleLogout() {
    logout();
    navigate('/login', { replace: true });
  }

  function closeMobile() {
    setMobileOpen(false);
  }

  return (
    <div className="min-h-screen bg-gray-100 flex">

      {/* ── Sidebar ─────────────────────────────────────────────────────────── */}
      <aside
        className={`fixed lg:static inset-y-0 left-0 z-30 w-64 bg-[#10204d] text-white flex flex-col transition-transform duration-200 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        {/* Logo */}
        <div className="px-5 py-5 border-b border-white/10">
          <div className="flex items-center gap-3 mb-2">
            <Emblem className="w-10 h-10 flex-shrink-0" />
            <div className="leading-tight">
              <p className="text-xs font-bold text-blue-200 uppercase tracking-widest">IPRMS</p>
              <p className="text-xs text-white/60">Govt. of Tripura</p>
            </div>
          </div>
          <div className={`mt-2 px-3 py-1.5 rounded-lg text-xs font-bold uppercase tracking-widest text-center ${
            role === 'ROLE_AUTHORITY'
              ? 'bg-red-500/30 text-red-200 border border-red-400/30'
              : role === 'ROLE_HOD' 
              ? 'bg-blue-500/30 text-blue-200 border border-blue-400/30' 
              : 'bg-green-500/20 text-green-300 border border-green-400/30'
          }`}>
            {role === 'ROLE_AUTHORITY' ? '🛡 Authority Portal' : role === 'ROLE_HOD' ? '🏛 HOD Portal' : '👤 Employee Portal'}
          </div>
        </div>

        {/* Nav */}
        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {role === 'ROLE_AUTHORITY' && authorityNav.map((item) => (
            <SideNavLink key={item.to} item={item} onClick={closeMobile} />
          ))}

          {role === 'ROLE_HOD' && hodNav.map((item) => (
            <SideNavLink key={item.to} item={item} onClick={closeMobile} />
          ))}

          {(role === 'ROLE_EMPLOYEE' || role === 'ROLE_HOD') && (
            <>
              {/* For HOD, add a visual separator before Employee features */}
              {role === 'ROLE_HOD' && (
                <div className="py-2">
                  <div className="border-t border-white/10"></div>
                  <div className="px-3 pt-2 text-[10px] font-bold text-white/40 uppercase tracking-wider">
                    My IPR Return
                  </div>
                </div>
              )}

              {/* Dashboard — always visible, but for HOD they already have a dashboard. Let's not render employeeNavTop for HOD */}
              {role === 'ROLE_EMPLOYEE' && employeeNavTop.map((item) => (
                <SideNavLink key={item.to} item={item} onClick={closeMobile} />
              ))}

              {/* Collapsible IPR / Property group */}
              <div>
                <button
                  onClick={() => setIprGroupOpen((prev) => !prev)}
                  className="w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-blue-100 hover:bg-white/10 transition"
                >
                  <div className="flex items-center gap-3">
                    {ICONS.fileText}
                    <span>IPR / Property</span>
                  </div>
                  <span
                    className={`transition-transform duration-200 ${iprGroupOpen ? 'rotate-180' : ''}`}
                  >
                    {ICONS.chevronDown}
                  </span>
                </button>

                {iprGroupOpen && (
                  <div className="mt-1 ml-3 pl-3 border-l border-white/10 space-y-1">
                    {employeeNavIpr.map((item) => (
                      <SideNavLink key={item.to} item={item} onClick={closeMobile} />
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </nav>
      </aside>

      {/* ── Mobile overlay ────────────────────────────────────────────────────── */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-20 bg-black/40 lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* ── Main content ──────────────────────────────────────────────────────── */}
      <div className="flex-1 flex flex-col min-w-0">

        {/* Topbar */}
        <header className="bg-white border-b border-gray-200 px-4 lg:px-6 h-16 flex items-center justify-between flex-shrink-0">
          {/* Mobile menu button */}
          <button
            className="lg:hidden text-gray-500"
            onClick={() => setMobileOpen(true)}
            aria-label="Open navigation"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>

          {/* Title */}
          <p className="hidden lg:block text-sm font-semibold text-gray-400">
            Annual Immovable Property Returns (IPR) Management System
          </p>

          {/* Right side */}
          <div className="flex items-center gap-4">
            {/* Notification Bell */}
            <div className="relative">
              <button
                onClick={() => setBellOpen((prev) => !prev)}
                className="relative text-gray-400 hover:text-gray-600 transition p-1"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                </svg>
                {/* Red dot badge when there are notifications */}
                {bellNotifications.length > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 w-2 h-2 bg-red-500 rounded-full" />
                )}
              </button>

              {/* Bell dropdown */}
              {bellOpen && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setBellOpen(false)} />
                  <div className="absolute right-0 mt-2 w-80 bg-white rounded-xl shadow-lg border border-gray-200 z-20 overflow-hidden">
                    <div className="px-4 py-3 border-b border-gray-100">
                      <p className="text-sm font-bold text-gray-800">Notifications</p>
                    </div>
                    <div className="divide-y divide-gray-100 max-h-72 overflow-y-auto">
                      {bellNotifications.length === 0 ? (
                        <div className="px-4 py-8 text-center">
                          <svg xmlns="http://www.w3.org/2000/svg" className="w-8 h-8 text-gray-300 mx-auto mb-2" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                          </svg>
                          <p className="text-xs text-gray-400">No notifications</p>
                        </div>
                      ) : (
                        bellNotifications.map((n) => (
                          <div key={n.id} className="px-4 py-3 flex items-start gap-3">
                            <div className={`w-2 h-2 rounded-full flex-shrink-0 mt-1.5 ${
                              n.type === 'success' ? 'bg-green-500' :
                              n.type === 'warning' ? 'bg-yellow-500' : 'bg-blue-500'
                            }`} />
                            <div>
                              <p className="text-sm font-semibold text-gray-800">{n.title}</p>
                              <p className="text-xs text-gray-500 mt-0.5">{n.message}</p>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                    <div className="px-4 py-2.5 border-t border-gray-100 bg-gray-50">
                      <p className="text-xs text-gray-400 text-center">
                        {role === 'ROLE_AUTHORITY' || role === 'ROLE_HOD' ? 'Showing review alerts' : 'Showing filing window alerts'}
                      </p>
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* User dropdown */}
            <div className="relative">
              <button
                onClick={() => setProfileDropdownOpen((prev) => !prev)}
                className="flex items-center gap-3 hover:bg-gray-50 rounded-xl px-3 py-2 transition"
              >
                {/* Avatar */}
                <div className="w-9 h-9 rounded-full bg-blue-600 flex items-center justify-center text-white text-sm font-bold flex-shrink-0">
                  {initials || 'U'}
                </div>
                {/* Name + designation */}
                <div className="hidden sm:block text-left">
                  <p className="text-sm font-bold text-gray-900 leading-tight">{displayName}</p>
                  <p className={`mt-1 inline-block text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-md border shadow-sm ${
                    role === 'ROLE_AUTHORITY'
                      ? 'bg-purple-50 text-purple-700 border-purple-200'
                      : role === 'ROLE_HOD'
                      ? 'bg-amber-50 text-amber-700 border-amber-200'
                      : 'bg-teal-50 text-teal-700 border-teal-200'
                  }`}>
                    {designationLine}
                  </p>
                </div>
                {/* Chevron */}
                <svg xmlns="http://www.w3.org/2000/svg" className={`w-4 h-4 text-gray-400 transition-transform ${profileDropdownOpen ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                </svg>
              </button>

              {/* Dropdown menu */}
              {profileDropdownOpen && (
                <>
                  {/* Backdrop to close on outside click */}
                  <div
                    className="fixed inset-0 z-10"
                    onClick={() => setProfileDropdownOpen(false)}
                  />
                  <div className="absolute right-0 mt-2 w-56 bg-white rounded-xl shadow-lg border border-gray-200 z-20 overflow-hidden">
                    {/* User info header in dropdown */}
                    <div className="px-4 py-3 border-b border-gray-100">
                      <p className="text-sm font-bold text-gray-800">{displayName}</p>
                      <p className={`mt-1 inline-block text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-md border shadow-sm ${
                        role === 'ROLE_AUTHORITY'
                          ? 'bg-purple-50 text-purple-700 border-purple-200'
                          : role === 'ROLE_HOD'
                          ? 'bg-amber-50 text-amber-700 border-amber-200'
                          : 'bg-teal-50 text-teal-700 border-teal-200'
                      }`}>
                        {designationLine}
                      </p>
                    </div>

                    {/* Menu items */}
                    <div className="py-1">
                      {role !== 'ROLE_AUTHORITY' && (
                        <button
                          onClick={() => {
                            setProfileDropdownOpen(false);
                            navigate('/profile');
                          }}
                          className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 transition"
                        >
                          <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M5.121 17.804A13.937 13.937 0 0112 16c2.5 0 4.847.655 6.879 1.804M15 10a3 3 0 11-6 0 3 3 0 016 0z" />
                          </svg>
                          My Profile
                        </button>
                      )}

                      {role !== 'ROLE_AUTHORITY' && (
                        <div className="border-t border-gray-100 my-1" />
                      )}

                      <button
                        onClick={() => {
                          setProfileDropdownOpen(false);
                          handleLogout();
                        }}
                        className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 transition"
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                        </svg>
                        Log Out
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </header>

        {/* Breadcrumb */}
        {showBreadcrumb && (
          <nav
            aria-label="Breadcrumb"
            className="bg-white border-b border-gray-100 px-4 lg:px-6 py-2 flex items-center gap-1.5 text-xs text-gray-500 flex-shrink-0"
          >
            {breadcrumbs.map((crumb, idx) => (
              <span key={crumb.path} className="flex items-center gap-1.5">
                {idx > 0 && <span className="text-gray-300">/</span>}
                {idx === breadcrumbs.length - 1 ? (
                  <span className="text-gray-700 font-medium">{crumb.label}</span>
                ) : (
                  <Link
                    to={crumb.path}
                    className="hover:text-blue-600 transition"
                  >
                    {crumb.label}
                  </Link>
                )}
              </span>
            ))}
          </nav>
        )}

        <main className="flex-1 overflow-y-auto">{children}</main>
      </div>
    </div>
  );
};

export { AppLayout };
export default AppLayout;
