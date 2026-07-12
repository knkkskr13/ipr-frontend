import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AppLayout } from '@/components/AppLayout';
import { Button } from '@/components/Button';
import { EmptyState } from '@/components/EmptyState';
import { Spinner } from '@/components/Spinner';
import { StatusBadge } from '@/components/StatusBadge';
import { useAuth } from '@/context/AuthContext';
import { iprReturnApi } from '@/api/iprReturn';
import { hodEmployeeApi } from '@/api/employee';
import { hodNotificationApi } from '@/api/notification';
import type { IprReturnResponse } from '@/types/iprReturn';
import type { IprNotificationResponse, OfficeResponse } from '@/types/notification';
import type { HodMeResponse } from '@/types/auth';
import { formatDateTime, todayIso } from '@/utils/format';
import { getErrorMessage } from '@/utils/getErrorMessage';

export function AdminDashboardPage() {
  const { user } = useAuth();
  const hodUser = user as HodMeResponse | null;

  const [returns, setReturns] = useState<IprReturnResponse[]>([]);
  const [employeeCount, setEmployeeCount] = useState(0);
  const [notification, setNotification] = useState<IprNotificationResponse | null>(null);
  const [activeWindowsCount, setActiveWindowsCount] = useState(0);
  const [offices, setOffices] = useState<OfficeResponse[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setIsLoading(true);

    Promise.all([
      iprReturnApi.getDepartmentReturns(),
      hodEmployeeApi.getAll(),
      hodNotificationApi.getActiveNotifications().catch(() => [] as IprNotificationResponse[]),
      hodNotificationApi.getAllOffices().catch(() => [] as OfficeResponse[]),
    ])
      .then(([returnsData, employees, activeNotifications, officesData]) => {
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
        setOffices(officesData);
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
    const approved = returns.filter((r) => r.status === 'APPROVED').length;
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
        .filter((r) => r.status === 'APPROVED')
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
            <div className="w-12 h-12 rounded-full bg-blue-600 flex items-center justify-center shrink-0">
              <span className="text-white font-bold text-base">{initials}</span>
            </div>
            <div>
              <h1 className="text-lg font-bold text-gray-900">
                Welcome back{hodUser?.name ? `, ${hodUser.name}` : ''}
              </h1>
              <p className="text-sm text-gray-500 font-medium">Head of Department</p>
              <p className="text-xs text-gray-400 mt-0.5">{hodUser?.departmentName ?? '—'}</p>
            </div>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200 rounded-lg px-3 py-1.5 tracking-wide uppercase">
              HOD
            </span>
            <span className="text-xs font-semibold bg-gray-50 text-gray-600 border border-gray-200 rounded-lg px-3 py-1.5 tracking-wide">
              {hodUser?.departmentName ?? '—'}
            </span>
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
              className={`w-5 h-5 shrink-0 mt-0.5 ${isFilingWindowOpen ? 'text-green-600' : 'text-yellow-600'}`}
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
            <Link to="/hod/notifications" className="shrink-0">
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
          <StatCard label="Total Returns" value={stats.total} icon="doc" color="blue" isLoading={isLoading} />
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
                Review Pending Returns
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
                Awaiting Your Review
              </h2>
              <Link to="/hod/returns">
                <Button variant="outline" size="sm">View all returns</Button>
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
                          <p className="text-xs text-gray-400">{r.employeeDepartment}</p>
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
                <span className="text-gray-500 shrink-0">Department</span>
                <span className="font-semibold text-gray-800 text-right text-xs leading-snug">
                  {hodUser?.departmentName ?? '—'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-gray-500">Total Offices</span>
                <span className="font-semibold text-gray-800">{isLoading ? '—' : offices.length}</span>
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
                Recent Approvals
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
                      <span className="text-xs bg-green-50 text-green-700 border border-green-200 rounded-full px-2 py-0.5 shrink-0">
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
        <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${c.badge}`}>
          <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d={statIconPaths[icon]} />
          </svg>
        </div>
      </div>
      <p className={`text-3xl font-bold ${c.value}`}>{isLoading ? '—' : value}</p>
    </div>
  );
}
