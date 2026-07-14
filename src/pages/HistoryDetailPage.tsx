import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AppLayout } from '@/components/AppLayout';
import { Spinner } from '@/components/Spinner';
import { useAuth } from '@/context/AuthContext';
import { employeeIprReturnApi, employeeWorkflowLogApi } from '@/api/employee';
import { hodIprReturnApi, hodWorkflowLogApi } from '@/api/hod';
import type { IprWorkflowLogResponse } from '@/types/iprReturn';
import { getErrorMessage } from '@/utils/getErrorMessage';
import { WorkflowLogTimeline } from '@/components/WorkflowLogTimeline';

// ─── Page component ───────────────────────────────────────────────────────────

export function HistoryDetailPage() {
  const { iprId } = useParams<{ iprId: string }>();
  const id = Number(iprId);
  const { role } = useAuth();

  const [log, setLog] = useState<IprWorkflowLogResponse[]>([]);
  const [iprYear, setIprYear] = useState<string>('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isNaN(id)) {
      setError('Invalid IPR return ID.');
      setIsLoading(false);
      return;
    }

    let active = true;
    setIsLoading(true);
    setError(null);

    const api = role === 'ROLE_HOD' ? hodIprReturnApi : employeeIprReturnApi;
    const logApi = role === 'ROLE_HOD' ? hodWorkflowLogApi : employeeWorkflowLogApi;

    // Fetch both the IPR metadata (for the year label) and the workflow log in parallel
    Promise.all([
      api.getById(id).catch(() => null),
      logApi.getByIprId(id),
    ])
      .then(([iprData, logData]) => {
        if (!active) return;
        if (iprData) setIprYear(iprData.reportingYear);
        setLog(logData);
      })
      .catch((err) => {
        if (!active) return;
        const msg = getErrorMessage(err, 'Could not load history.');
        // Detect access-denied / wrong-owner errors from the backend
        if (
          msg.toLowerCase().includes('access') ||
          msg.toLowerCase().includes('permission') ||
          msg.toLowerCase().includes('not found') ||
          msg.toLowerCase().includes('not authorized')
        ) {
          setError("You don't have access to this history.");
        } else {
          setError(msg);
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id, role]);

  return (
    <AppLayout>
      <div className="p-4 lg:p-6 max-w-3xl mx-auto">
        {/* Header */}
        <div className="mb-6">
          <Link
            to="/history"
            className="inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-700 mb-3 transition"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="w-4 h-4"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
            </svg>
            Back to History
          </Link>
          <h1 className="text-xl font-bold text-gray-900">
            IPR History
            {iprYear && (
              <span className="ml-2 text-base font-normal text-gray-500">
                — {iprYear}
              </span>
            )}
          </h1>
          <p className="text-sm text-gray-500">
            Complete audit trail for this IPR return.
          </p>
        </div>

        {/* Error state */}
        {error && (
          <div className="bg-red-50 border border-red-300 text-red-700 text-sm rounded-lg px-4 py-3">
            {error}
          </div>
        )}

        {/* Loading state */}
        {isLoading && (
          <div className="flex justify-center py-16">
            <Spinner className="text-blue-600" />
          </div>
        )}

        {/* Empty state & Timeline */}
        {!isLoading && !error && (
          <div className="mt-6">
            <WorkflowLogTimeline log={log} />
          </div>
        )}
      </div>
    </AppLayout>
  );
}