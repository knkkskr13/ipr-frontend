import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AppLayout } from '@/components/AppLayout';
import { Button } from '@/components/Button';
import { EmptyState } from '@/components/EmptyState';
import { SkeletonRow } from '@/components/Skeleton';
import { StatusBadge } from '@/components/StatusBadge';
import { authorityIprReturnApi } from '@/api/authority';
import type { IprReturnResponse } from '@/types/iprReturn';
import { formatDateTime } from '@/utils/format';
import { getErrorMessage } from '@/utils/getErrorMessage';

type Tab = 'PENDING' | 'ALL';


export function AuthorityIprReturnsPage() {
  const [activeTab, setActiveTab] = useState<Tab>('PENDING');
  const [returns, setReturns] = useState<IprReturnResponse[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadData();
  }, [activeTab]);

  function loadData() {
    setIsLoading(true);
    setError(null);
    
    const request = activeTab === 'PENDING' 
      ? authorityIprReturnApi.getHodPending()
      : authorityIprReturnApi.getAll();

    request
      .then(setReturns)
      .catch((err) => setError(getErrorMessage(err, 'Could not load IPR returns.')))
      .finally(() => setIsLoading(false));
  }

  const sortedReturns = useMemo(() => {
    return [...returns].sort(
      (a, b) => new Date(b.submittedAt || 0).getTime() - new Date(a.submittedAt || 0).getTime()
    );
  }, [returns]);

  return (
    <AppLayout>
      <div className="p-4 lg:p-6 max-w-7xl mx-auto">
        <div className="mb-5 flex items-center justify-between flex-wrap gap-3">
          <div>
            <h1 className="text-xl font-bold text-gray-900">Forwarded IPR Returns</h1>
            <p className="text-sm text-gray-500">Review and approve IPR returns forwarded by HODs and direct submissions.</p>
          </div>
        </div>

        {error && (
          <div className="mb-5 bg-red-50 border border-red-300 text-red-700 text-sm rounded-lg px-4 py-3">
            {error}
          </div>
        )}

        <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden mb-5">
          <div className="flex border-b border-gray-200">
            <button
              onClick={() => setActiveTab('PENDING')}
              className={`flex-1 py-3 px-4 text-sm font-medium transition ${
                activeTab === 'PENDING'
                  ? 'bg-blue-50 text-blue-700 border-b-2 border-blue-600'
                  : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'
              }`}
            >
              Pending Approval
            </button>
            <button
              onClick={() => setActiveTab('ALL')}
              className={`flex-1 py-3 px-4 text-sm font-medium transition ${
                activeTab === 'ALL'
                  ? 'bg-blue-50 text-blue-700 border-b-2 border-blue-600'
                  : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'
              }`}
            >
              All Returns
            </button>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-5">
          {isLoading ? (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left border-b border-gray-200">
                    <th className="pb-3 pr-6 text-xs font-bold text-gray-400 uppercase tracking-wide">Employee</th>
                    <th className="pb-3 pr-6 text-xs font-bold text-gray-400 uppercase tracking-wide">Department</th>
                    <th className="pb-3 pr-6 text-xs font-bold text-gray-400 uppercase tracking-wide">Year</th>
                    <th className="pb-3 pr-6 text-xs font-bold text-gray-400 uppercase tracking-wide">Submitted At</th>
                    <th className="pb-3 pr-6 text-xs font-bold text-gray-400 uppercase tracking-wide">Status</th>
                    <th className="pb-3 text-xs font-bold text-gray-400 uppercase tracking-wide">Action</th>
                  </tr>
                </thead>
                <tbody>
                  <SkeletonRow cols={6} />
                  <SkeletonRow cols={6} />
                  <SkeletonRow cols={6} />
                </tbody>
              </table>
            </div>
          ) : sortedReturns.length === 0 ? (
            <EmptyState title="No IPR returns found." />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left border-b border-gray-200">
                    <th className="pb-3 pr-6 text-xs font-bold text-gray-400 uppercase tracking-wide">Employee Name</th>
                    <th className="pb-3 pr-6 text-xs font-bold text-gray-400 uppercase tracking-wide">Department</th>
                    <th className="pb-3 pr-6 text-xs font-bold text-gray-400 uppercase tracking-wide">Reporting Year</th>
                    <th className="pb-3 pr-6 text-xs font-bold text-gray-400 uppercase tracking-wide">Submitted At</th>
                    <th className="pb-3 pr-6 text-xs font-bold text-gray-400 uppercase tracking-wide">Status</th>
                    <th className="pb-3 text-xs font-bold text-gray-400 uppercase tracking-wide">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {sortedReturns.map((r) => (
                    <tr key={r.iprId} className="border-b border-gray-100 last:border-0">
                      <td className="py-3 pr-6 font-semibold text-gray-800">{r.employeeName}</td>
                      <td className="py-3 pr-6 text-gray-600">
                        <p className="max-w-[200px] truncate" title={r.departmentName}>{r.departmentName}</p>
                      </td>
                      <td className="py-3 pr-6 text-gray-600">{r.reportingYear}</td>
                      <td className="py-3 pr-6 text-gray-600">{formatDateTime(r.submittedAt)}</td>
                      <td className="py-3 pr-6">
                        <StatusBadge status={r.status} />
                      </td>
                      <td className="py-3">
                        <Link to={`/authority/ipr-returns/${r.iprId}`}>
                          <Button size="sm" variant="outline">Review</Button>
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
