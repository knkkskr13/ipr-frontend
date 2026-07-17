import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AppLayout } from '@/components/AppLayout';
import { Button } from '@/components/Button';
import { EmptyState } from '@/components/EmptyState';
import { Spinner } from '@/components/Spinner';
import { StatusBadge } from '@/components/StatusBadge';
import { useAuth } from '@/context/AuthContext';
import { employeeIprReturnApi, employeeMeApi, employeeNotificationApi } from '@/api/employee';
import type { IprReturnResponse } from '@/types/iprReturn';
import { formatDate } from '@/utils/format';
import { getErrorMessage } from '@/utils/getErrorMessage';

export function HistoryPage() {
  const { user } = useAuth();
  const [returns, setReturns] = useState<IprReturnResponse[]>([]);
  const [filingWindowOpen, setFilingWindowOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');

  useEffect(() => {
    let active = true;
    setIsLoading(true);

    employeeMeApi.getMe()
      .then((empData) => {
        if (!active) return;
        return Promise.all([
          employeeIprReturnApi.getAll(),
          empData.officeId ? employeeNotificationApi.getActive(empData.officeId)
            .then((n) => {
              const d = new Date();
              const today = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
              return n.active && today >= n.startDate && today <= n.endDate;
            })
            .catch(() => false) : Promise.resolve(false),
        ]);
      })
      .then((res) => {
        if (!active || !res) return;
        const [returnsData, isOpen] = res;
        setReturns(returnsData || []);
        const isExempt = user?.role === 'ROLE_HOD';
        setFilingWindowOpen(isOpen || isExempt);
      })
      .catch((err) => {
        if (active) setError(getErrorMessage(err, 'Could not load IPR returns.'));
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [user]);

  const filtered = useMemo(() => {
    const sorted = [...returns].sort((a, b) => b.reportingYear.localeCompare(a.reportingYear));
    if (!search.trim()) return sorted;
    const q = search.trim().toLowerCase();
    return sorted.filter((r) => r.reportingYear.toLowerCase().includes(q));
  }, [returns, search]);

  return (
    <AppLayout>
      <div className="p-4 lg:p-6 max-w-7xl mx-auto">
        <div className="mb-5">
          <h1 className="text-xl font-bold text-gray-900">
            IPR History
          </h1>
          <p className="text-sm text-gray-500">
            View the complete audit trail for each of your IPR returns.
          </p>
        </div>

        {error && (
          <div className="mb-5 bg-red-50 border border-red-300 text-red-700 text-sm rounded-lg px-4 py-3">
            {error}
          </div>
        )}

        <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-5">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by reporting year..."
            className="w-full sm:w-72 bg-gray-50 border border-gray-300 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-400 mb-4"
          />

          {isLoading ? (
            <div className="flex justify-center py-16">
              <Spinner className="text-blue-600" />
            </div>
          ) : filtered.length === 0 ? (
            <EmptyState
              title={returns.length === 0 ? 'No IPR returns found.' : 'No returns match your search.'}
              description={
                returns.length === 0 && filingWindowOpen
                  ? 'File your first IPR return to start tracking its history.'
                  : undefined
              }
              action={
                returns.length === 0 && filingWindowOpen ? (
                  <Link
                    to="/my-returns/new"
                    className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white text-sm font-semibold rounded-lg hover:bg-blue-700 transition"
                  >
                    File IPR Return
                  </Link>
                ) : undefined
              }
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left border-b border-gray-200">
                    <th className="pb-3 pr-6 text-xs font-bold text-gray-400 uppercase tracking-wide">
                      Reporting Year
                    </th>
                    <th className="pb-3 pr-6 text-xs font-bold text-gray-400 uppercase tracking-wide">
                      As On Date
                    </th>
                    <th className="pb-3 pr-6 text-xs font-bold text-gray-400 uppercase tracking-wide">
                      Status
                    </th>
                    <th className="pb-3 text-xs font-bold text-gray-400 uppercase tracking-wide">
                      Action
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((r) => (
                    <tr key={r.iprId} className="border-b border-gray-100 last:border-0">
                      <td className="py-3 pr-6 font-semibold text-gray-800">{r.reportingYear}</td>
                      <td className="py-3 pr-6 text-gray-600">{formatDate(r.asOnDate)}</td>
                      <td className="py-3 pr-6">
                        <StatusBadge status={r.status} />
                      </td>
                      <td className="py-3">
                        <Link to={`/history/${r.iprId}`}>
                          <Button variant="outline" size="sm" className="inline-flex items-center gap-1.5">
                            <svg
                              xmlns="http://www.w3.org/2000/svg"
                              className="w-4 h-4"
                              fill="none"
                              viewBox="0 0 24 24"
                              stroke="currentColor"
                              strokeWidth={2}
                            >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                            />
                          </svg>
                          View History
                        </Button>
                      </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </AppLayout>
  );
}