import { useEffect, useMemo, useState } from 'react';
import { AppLayout } from '@/components/AppLayout';
import { Button } from '@/components/Button';
import { EmptyState } from '@/components/EmptyState';
import { SkeletonRow } from '@/components/Skeleton';
import { hodEmployeeApi } from '@/api/hod';
import type { EmployeeResponse } from '@/types/employee';
import { getErrorMessage } from '@/utils/getErrorMessage';

export function AdminEmployeesPage() {
  const [employees, setEmployees] = useState<EmployeeResponse[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');

  const [officeFilter, setOfficeFilter] = useState('ALL');
  const [viewTarget, setViewTarget] = useState<EmployeeResponse | null>(null);

  useEffect(() => {
    loadEmployees();
  }, []);

  function loadEmployees() {
    setIsLoading(true);
    setError(null);
    hodEmployeeApi
      .getAll()
      .then(setEmployees)
      .catch((err) => setError(getErrorMessage(err, 'Could not load employee records.')))
      .finally(() => setIsLoading(false));
  }

  const uniqueOffices = useMemo(() => {
    return Array.from(new Set(employees.map(e => e.officeName).filter(Boolean))).sort();
  }, [employees]);

  const filtered = useMemo(() => {
    let sorted = [...employees].sort((a, b) => a.name.localeCompare(b.name));
    
    if (officeFilter !== 'ALL') {
      sorted = sorted.filter((e) => e.officeName === officeFilter);
    }

    if (!search.trim()) return sorted;
    const q = search.trim().toLowerCase();
    return sorted.filter(
      (e) =>
        e.name.toLowerCase().includes(q) ||
        e.email.toLowerCase().includes(q) ||
        e.presentPostHeld.toLowerCase().includes(q),
    );
  }, [employees, search, officeFilter]);

  return (
    <AppLayout>
      <div className="p-4 lg:p-6 max-w-7xl mx-auto">
        <div className="flex items-center justify-between flex-wrap gap-3 mb-5">
          <div>
            <h1 className="text-xl font-bold text-gray-900">Employees</h1>
            <p className="text-sm text-gray-500">
              View employee records in your department.
            </p>
          </div>
        </div>

        {error && (
          <div className="mb-5 bg-red-50 border border-red-300 text-red-700 text-sm rounded-lg px-4 py-3">
            {error}
          </div>
        )}

        <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-5">
          <div className="flex flex-col sm:flex-row gap-4 mb-4">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name, email, or post..."
              className="w-full sm:max-w-xs bg-gray-50 border border-gray-300 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-400"
            />
            <select
              value={officeFilter}
              onChange={(e) => setOfficeFilter(e.target.value)}
              className="w-full sm:max-w-xs bg-gray-50 border border-gray-300 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-400"
            >
              <option value="ALL">All Offices</option>
              {uniqueOffices.map(officeName => (
                <option key={officeName} value={officeName}>{officeName}</option>
              ))}
            </select>
          </div>

          {isLoading ? (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left border-b border-gray-200">
                    <th className="pb-3 pr-6 text-xs font-bold text-gray-400 uppercase tracking-wide">Name</th>
                    <th className="pb-3 pr-6 text-xs font-bold text-gray-400 uppercase tracking-wide">Email</th>
                    <th className="pb-3 pr-6 text-xs font-bold text-gray-400 uppercase tracking-wide">Department</th>
                    <th className="pb-3 pr-6 text-xs font-bold text-gray-400 uppercase tracking-wide">Office</th>
                    <th className="pb-3 pr-6 text-xs font-bold text-gray-400 uppercase tracking-wide">Present Post</th>
                    <th className="pb-3 pr-6 text-xs font-bold text-gray-400 uppercase tracking-wide">Place of Posting</th>
                    <th className="pb-3 pr-6 text-xs font-bold text-gray-400 uppercase tracking-wide">Action</th>
                  </tr>
                </thead>
                <tbody>
                  <SkeletonRow cols={7} />
                  <SkeletonRow cols={7} />
                  <SkeletonRow cols={7} />
                  <SkeletonRow cols={7} />
                  <SkeletonRow cols={7} />
                </tbody>
              </table>
            </div>
          ) : filtered.length === 0 ? (
            <EmptyState
              title={employees.length === 0 ? 'No employee records found.' : 'No employees match your search.'}
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left border-b border-gray-200">
                    <th className="pb-3 pr-6 text-xs font-bold text-gray-400 uppercase tracking-wide">Name</th>
                    <th className="pb-3 pr-6 text-xs font-bold text-gray-400 uppercase tracking-wide">Email</th>
                    <th className="pb-3 pr-6 text-xs font-bold text-gray-400 uppercase tracking-wide">Department</th>
                    <th className="pb-3 pr-6 text-xs font-bold text-gray-400 uppercase tracking-wide">Office</th>
                    <th className="pb-3 pr-6 text-xs font-bold text-gray-400 uppercase tracking-wide">Present Post</th>
                    <th className="pb-3 pr-6 text-xs font-bold text-gray-400 uppercase tracking-wide">Place of Posting</th>
                    <th className="pb-3 text-xs font-bold text-gray-400 uppercase tracking-wide">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((emp) => (
                    <tr key={emp.id} className="border-b border-gray-100 last:border-0">
                      <td className="py-3 pr-6 font-semibold text-gray-800">{emp.name}</td>
                      <td className="py-3 pr-6 text-gray-600">{emp.email}</td>
                      <td className="py-3 pr-6 text-gray-600">{emp.departmentName || '—'}</td>
                      <td className="py-3 pr-6 text-gray-600">{emp.officeName || '—'}</td>
                      <td className="py-3 pr-6 text-gray-600">{emp.presentPostHeld}</td>
                      <td className="py-3 pr-6 text-gray-600">{emp.placeOfPosting}</td>
                      <td className="py-3">
                        <Button size="sm" variant="outline" onClick={() => setViewTarget(emp)}>
                          View
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {viewTarget && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/40 px-4 py-8 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl my-auto">
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
              <h3 className="text-lg font-bold text-gray-900">
                Employee Details
              </h3>
              <button
                onClick={() => setViewTarget(null)}
                className="text-gray-400 hover:text-gray-600"
                aria-label="Close"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="p-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-y-4 gap-x-8">
                <div>
                  <p className="text-xs text-gray-500 uppercase tracking-wide font-bold">Name</p>
                  <p className="text-sm text-gray-900 font-medium mt-1">{viewTarget.name}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-500 uppercase tracking-wide font-bold">Email</p>
                  <p className="text-sm text-gray-900 font-medium mt-1">{viewTarget.email}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-500 uppercase tracking-wide font-bold">Department</p>
                  <p className="text-sm text-gray-900 font-medium mt-1">{viewTarget.departmentName || '—'}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-500 uppercase tracking-wide font-bold">Office</p>
                  <p className="text-sm text-gray-900 font-medium mt-1">{viewTarget.officeName || '—'}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-500 uppercase tracking-wide font-bold">Service Category</p>
                  <p className="text-sm text-gray-900 font-medium mt-1">{viewTarget.service || '—'}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-500 uppercase tracking-wide font-bold">Length of Service</p>
                  <p className="text-sm text-gray-900 font-medium mt-1">{viewTarget.lengthOfService || '—'}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-500 uppercase tracking-wide font-bold">Present Post</p>
                  <p className="text-sm text-gray-900 font-medium mt-1">{viewTarget.presentPostHeld || '—'}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-500 uppercase tracking-wide font-bold">Place of Posting</p>
                  <p className="text-sm text-gray-900 font-medium mt-1">{viewTarget.placeOfPosting || '—'}</p>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-3 px-6 py-4 border-t border-gray-200">
              <Button variant="secondary" onClick={() => setViewTarget(null)}>
                Close
              </Button>
            </div>
          </div>
        </div>
      )}
    </AppLayout>
  );
}
