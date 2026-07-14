import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AppLayout } from '@/components/AppLayout';
import { Button } from '@/components/Button';
import { EmptyState } from '@/components/EmptyState';
import { Spinner } from '@/components/Spinner';
import { StatusBadge } from '@/components/StatusBadge';
import { useAuth } from '@/context/AuthContext';
import { hodIprReturnApi, hodEmployeeApi, hodNotificationApi } from '@/api/hod';
import { employeeMeApi } from '@/api/employee';
import type { IprReturnResponse } from '@/types/iprReturn';
import type { EmployeeResponse } from '@/types/employee';
import type { IprNotificationResponse } from '@/types/notification';
import { formatDateTime, todayIso } from '@/utils/format';
import { getErrorMessage } from '@/utils/getErrorMessage';

export function AdminDashboardPage() {
  const { user } = useAuth();
  const hodUser = user;

  const [returns, setReturns] = useState<IprReturnResponse[]>([]);
  const [employeeCount, setEmployeeCount] = useState(0);
  const [notification, setNotification] = useState<IprNotificationResponse | null>(null);
  const [emp, setEmp] = useState<EmployeeResponse | null>(null);
  const [activeWindowsCount, setActiveWindowsCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setIsLoading(true);

    Promise.all([
      hodIprReturnApi.getAll(),
      hodEmployeeApi.getAll(),
      hodNotificationApi.getAll().catch(() => [] as IprNotificationResponse[]),
      employeeMeApi.getMe().catch(() => null),
    ])
      .then(([returnsData, employees, activeNotifications, empData]) => {
        if (!active) return;
        setReturns(returnsData);
        setEmployeeCount(employees.length);
        const notifs: IprNotificationResponse[] = Array.isArray(activeNotifications)
          ? activeNotifications
          : activeNotifications
            ? [activeNotifications as IprNotificationResponse]
            : [];
        setNotification(notifs[0] ?? null);
        setActiveWindowsCount(notifs.length);
        if (empData) setEmp(empData);
      })
      .catch((err) => {
        if (active) setError(getErrorMessage(err, 'Could not load HOD dashboard.'));
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const stats = useMemo(() => {
    const total = returns.length;
    const draft = returns.filter((r) => r.status === 'DRAFT').length;
    const submitted = returns.filter((r) => r.status === 'SUBMITTED').length;
    const approved = returns.filter((r) => r.status === 'APPROVED' || r.status === 'FORWARDED').length;
    const returned = returns.filter((r) => r.status === 'RETURNED').length;
    return { total, draft, submitted, approved, returned };
  }, [returns]);

  const pendingReview = useMemo(
    () =>
      returns
        .filter((r) => r.status === 'SUBMITTED')
        .sort((a, b) => new Date(b.submittedAt ?? 0).getTime() - new Date(a.submittedAt ?? 0).getTime())
        .slice(0, 6),
    [returns],
  );

  const recentApproved = useMemo(
    () =>
      returns
        .filter((r) => r.status === 'APPROVED' || r.status === 'FORWARDED')
        .sort((a, b) => new Date(b.approvedAt ?? 0).getTime() - new Date(a.approvedAt ?? 0).getTime())
        .slice(0, 3),
    [returns],
  );

  const isFilingWindowOpen = isNotificationWindowOpen(notification);

  const initials = hodUser?.name
    ? hodUser.name
      .split(' ')
      .map((p) => p[0])
      .slice(0, 2)
      .join('')
      .toUpperCase()
    : 'H';

  return (
    <AppLayout>
      <div className="p-4 lg:p-6 max-w-7xl mx-auto">

        {/* ── Welcome card ────────────────────────────────────────────────── */}
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-5 mb-5 flex items-center justify-between flex-wrap gap-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-full bg-blue-600 flex items-center justify-center flex-shrink-0">
              <span className="text-white font-bold text-base">{initials}</span>
            </div>
            <div>
              <h1 className="text-lg font-bold text-gray-900 mb-1.5">
                Welcome back{hodUser?.name ? `, ${hodUser.name}` : ''}
              </h1>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold text-teal-800 bg-teal-50 border border-teal-200 rounded-md px-2.5 py-1 shadow-sm flex items-center gap-1.5 uppercase tracking-wide">
                  <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                  </svg>
                  {emp?.presentPostHeld ?? 'Head of Department'}
                </span>
                <span className="text-xs font-bold text-indigo-800 bg-indigo-50 border border-indigo-200 rounded-md px-2.5 py-1 shadow-sm flex items-center gap-1.5 uppercase tracking-wide">
                  <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                  </svg>
                  {emp?.departmentName ?? '—'}
                </span>
                <span className="text-xs font-bold text-purple-800 bg-purple-50 border border-purple-200 rounded-md px-2.5 py-1 shadow-sm flex items-center gap-1.5 uppercase tracking-wide">
                  <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M10 6H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V8a2 2 0 00-2-2h-5m-4 0V5a2 2 0 114 0v1m-4 0a2 2 0 104 0m-5 8a2 2 0 100-4 2 2 0 000 4zm0 0c1.306 0 2.417.835 2.83 2M9 14a3.001 3.001 0 00-2.83 2M15 11h3m-3 4h2" />
                  </svg>
                  ID: {emp?.id ? `EMP${emp.id}` : '—'}
                </span>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs font-bold bg-amber-100 text-amber-800 border border-amber-300 rounded-lg px-3 py-1.5 shadow-sm flex items-center gap-1.5 uppercase tracking-wide">
              <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 text-amber-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M5.121 17.804A13.937 13.937 0 0112 16c2.5 0 4.847.655 6.879 1.804M15 10a3 3 0 11-6 0 3 3 0 016 0zm6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              HOD USER
            </span>
            {emp?.service && (
              <span className="text-xs font-bold text-blue-800 bg-blue-100 border border-blue-300 rounded-lg px-3 py-1.5 shadow-sm flex items-center gap-1.5 uppercase tracking-wide">
                <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" />
                </svg>
                Service: {emp.service}
              </span>
            )}
            {emp?.placeOfPosting && (
              <span className="text-xs font-bold text-slate-800 bg-slate-100 border border-slate-300 rounded-lg px-3 py-1.5 shadow-sm flex items-center gap-1.5 uppercase tracking-wide">
                <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
                Posting: {emp.placeOfPosting}
              </span>
            )}
          </div>
        </div>

        {error && (
          <div className="mb-5 bg-red-50 border border-red-300 text-red-700 text-sm rounded-lg px-4 py-3">
            {error}
          </div>
        )}

        {/* ── Filing window banner ─────────────────────────────────────────── */}
        {notification && (
          <div
            className={`mb-5 rounded-xl border p-4 flex items-start gap-3 ${isFilingWindowOpen ? 'bg-green-50 border-green-200' : 'bg-yellow-50 border-yellow-300'
              }`}
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className={`w-5 h-5 flex-shrink-0 mt-0.5 ${isFilingWindowOpen ? 'text-green-600' : 'text-yellow-600'}`}
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"
              />
            </svg>
            <div className="flex-1">
              <p className={`text-sm font-bold ${isFilingWindowOpen ? 'text-green-800' : 'text-yellow-800'}`}>
                {notification.session}{' '}
                {isFilingWindowOpen ? '— Filing window is OPEN' : '— Filing window is CLOSED'}
              </p>
              <p className={`text-sm mt-0.5 ${isFilingWindowOpen ? 'text-green-700' : 'text-yellow-700'}`}>
                {notification.message}
              </p>
            </div>
            <Link to="/hod/notifications" className="flex-shrink-0">
              <Button variant="outline" size="sm">Manage</Button>
            </Link>
          </div>
        )}

        {!notification && !isLoading && (
          <div className="mb-5 rounded-xl border border-gray-200 bg-white p-4 flex items-center justify-between gap-3">
            <p className="text-sm text-gray-500">No active filing window has been configured.</p>
            <Link to="/hod/notifications">
              <Button variant="outline" size="sm">Set up filing window</Button>
            </Link>
          </div>
        )}

        {/* ── Stat cards ──────────────────────────────────────────────────── */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-5">
          <StatCard label="Total Employees" value={employeeCount} icon="users" color="blue" isLoading={isLoading} />
          <StatCard label="Employee Returns" value={stats.total} icon="doc" color="blue" isLoading={isLoading} />
          <StatCard label="Draft" value={stats.draft} icon="draft" color="gray" isLoading={isLoading} />
          <StatCard label="Awaiting Review" value={stats.submitted} icon="clock" color="yellow" isLoading={isLoading} />
          <StatCard label="Approved" value={stats.approved} icon="check" color="green" isLoading={isLoading} />
          <StatCard label="Returned" value={stats.returned} icon="x" color="red" isLoading={isLoading} />
        </div>

        {/* ── Quick Actions ────────────────────────────────────────────────── */}
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-5 mb-5">
          <h2 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-4">
            Quick Actions
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Link to="/hod/returns">
              <Button
                fullWidth
                icon={
                  <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-5 9l2 2 4-4" />
                  </svg>
                }
              >
                Review Pending Employee Returns
              </Button>
            </Link>
            <Link to="/hod/notifications">
              <Button
                variant="outline"
                fullWidth
                icon={
                  <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                  </svg>
                }
              >
                Manage Filing Windows
              </Button>
            </Link>
            <Link to="/hod/employees">
              <Button
                variant="outline"
                fullWidth
                icon={
                  <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-2a4 4 0 00-3-3.87M9 20H4v-2a4 4 0 013-3.87m6-1.13a4 4 0 10-4-4 4 4 0 004 4zm6 0a4 4 0 10-4-4" />
                  </svg>
                }
              >
                Manage Employees
              </Button>
            </Link>
          </div>
        </div>

        {/* ── Bottom two-column layout ─────────────────────────────────────── */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">

          {/* Pending review table — 2/3 width */}
          <div className="lg:col-span-2 bg-white rounded-xl border border-gray-200 shadow-sm p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xs font-bold text-gray-400 uppercase tracking-widest">
                Employee Submissions Awaiting Review
              </h2>
              <Link to="/hod/returns">
                <Button variant="outline" size="sm">View all employee returns</Button>
              </Link>
            </div>

            {isLoading ? (
              <div className="flex justify-center py-16">
                <Spinner className="text-blue-600" />
              </div>
            ) : pendingReview.length === 0 ? (
              <EmptyState title="No submissions are awaiting review." />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left border-b border-gray-200">
                      <th className="pb-3 pr-6 text-xs font-bold text-gray-400 uppercase tracking-wide">Employee</th>
                      <th className="pb-3 pr-6 text-xs font-bold text-gray-400 uppercase tracking-wide">Year</th>
                      <th className="pb-3 pr-6 text-xs font-bold text-gray-400 uppercase tracking-wide">Submitted</th>
                      <th className="pb-3 pr-4 text-xs font-bold text-gray-400 uppercase tracking-wide">Status</th>
                      <th className="pb-3 text-xs font-bold text-gray-400 uppercase tracking-wide">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pendingReview.map((r) => (
                      <tr key={r.iprId} className="border-b border-gray-100 last:border-0">
                        <td className="py-3 pr-6">
                          <Link to={`/hod/returns/${r.iprId}`} className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200 hover:bg-blue-100 hover:border-blue-300 transition-colors shadow-sm">
                            {r.employeeName}
                          </Link>
                          <p className="text-xs text-gray-400">{r.departmentName}</p>
                        </td>
                        <td className="py-3 pr-6 text-gray-600">{r.reportingYear}</td>
                        <td className="py-3 pr-6 text-gray-600">{formatDateTime(r.submittedAt)}</td>
                        <td className="py-3 pr-4">
                          <StatusBadge status={r.status} />
                        </td>
                        <td className="py-3">
                          <Link to={`/hod/returns/${r.iprId}`}>
                            <Button variant="outline" size="sm">Review</Button>
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Department Overview — 1/3 width */}
          <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-5">
            <div className="flex items-center gap-2 mb-4">
              <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
              </svg>
              <h2 className="text-xs font-bold text-gray-400 uppercase tracking-widest">
                Department Overview
              </h2>
            </div>

            <div className="space-y-3 text-sm border-b border-gray-100 pb-4 mb-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-gray-500 flex-shrink-0">Role</span>
                <span className="font-semibold text-gray-800 text-right text-xs leading-snug">
                  HOD
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-gray-500">Employee Returns</span>
                <span className="font-semibold text-gray-800">{isLoading ? '—' : stats.total}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-gray-500">Active Windows</span>
                <span className="font-semibold text-gray-800">{isLoading ? '—' : activeWindowsCount}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-gray-500">Employees</span>
                <span className="font-semibold text-gray-800">{isLoading ? '—' : employeeCount}</span>
              </div>
            </div>

            <div>
              <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-3">
                Recent Employee Approvals
              </p>
              {isLoading ? (
                <div className="flex justify-center py-4">
                  <Spinner className="text-blue-600" />
                </div>
              ) : recentApproved.length === 0 ? (
                <p className="text-sm text-gray-400 text-center py-4">No approved returns yet.</p>
              ) : (
                <div className="space-y-1">
                  {recentApproved.map((r) => (
                    <Link
                      key={r.iprId}
                      to={`/hod/returns/${r.iprId}`}
                      className="flex items-center justify-between py-2 px-2 hover:bg-gray-50 rounded-lg transition group"
                    >
                      <div>
                        <p className="text-sm font-semibold text-gray-800 group-hover:text-blue-600 transition leading-tight">
                          {r.employeeName}
                        </p>
                        <p className="text-xs text-gray-400">{r.reportingYear}</p>
                      </div>
                      <span className="text-xs bg-green-50 text-green-700 border border-green-200 rounded-full px-2 py-0.5 flex-shrink-0">
                        Approved
                      </span>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>

        </div>
      </div>
    </AppLayout>
  );
}

// ── Helpers ────────────────────────────────────────────────────────────────────

function isNotificationWindowOpen(notification: IprNotificationResponse | null): boolean {
  if (!notification || !notification.active) return false;
  const today = todayIso();
  return today >= notification.startDate && today <= notification.endDate;
}

// ── StatCard ───────────────────────────────────────────────────────────────────

type StatIcon = 'users' | 'doc' | 'draft' | 'clock' | 'check' | 'x';
type StatColor = 'blue' | 'gray' | 'yellow' | 'green' | 'red';

const statColorMap: Record<StatColor, { badge: string; value: string }> = {
  blue: { badge: 'bg-blue-50 text-blue-600', value: 'text-blue-600' },
  gray: { badge: 'bg-gray-50 text-gray-500', value: 'text-gray-600' },
  yellow: { badge: 'bg-yellow-50 text-yellow-500', value: 'text-yellow-600' },
  green: { badge: 'bg-green-50 text-green-500', value: 'text-green-600' },
  red: { badge: 'bg-red-50 text-red-500', value: 'text-red-600' },
};

const statIconPaths: Record<StatIcon, string> = {
  users: 'M17 20h5v-2a4 4 0 00-3-3.87M9 20H4v-2a4 4 0 013-3.87m6-1.13a4 4 0 10-4-4 4 4 0 004 4zm6 0a4 4 0 10-4-4',
  doc: 'M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z',
  draft: 'M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z',
  clock: 'M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z',
  check: 'M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z',
  x: 'M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z',
};

function StatCard({
  label,
  value,
  icon,
  color,
  isLoading,
}: {
  label: string;
  value: number;
  icon: StatIcon;
  color: StatColor;
  isLoading: boolean;
}) {
  const c = statColorMap[color];
  return (
    <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-4">
      <div className="flex items-center justify-between mb-3">
        <p className="text-xs font-bold text-gray-500 uppercase tracking-wide leading-tight">{label}</p>
        <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${c.badge}`}>
          <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d={statIconPaths[icon]} />
          </svg>
        </div>
      </div>
      <p className={`text-3xl font-bold ${c.value}`}>{isLoading ? '—' : value}</p>
    </div>
  );
}
