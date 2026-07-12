import { iprReturnApi } from '@/api/iprReturn'; // <-- Unified Import!
import { AppLayout } from '@/components/AppLayout';
import { Spinner } from '@/components/Spinner';
import { useAuth } from '@/context/AuthContext';
import type { IprWorkflowAction, IprWorkflowLog } from '@/types/iprReturn';
import { formatDateTime } from '@/utils/format';
import { getErrorMessage } from '@/utils/getErrorMessage';
import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';

// ─── Action metadata ─────────────────────────────────────────────────────────

const ACTION_META: Record<
  IprWorkflowAction,
  { label: string; dot: string; text: string; bg: string }
> = {
  CREATED: {
    label: 'Created',
    dot: 'bg-gray-400',
    text: 'text-gray-600',
    bg: 'bg-gray-50 border-gray-200',
  },
  UPDATED: {
    label: 'Updated',
    dot: 'bg-indigo-500',
    text: 'text-indigo-600',
    bg: 'bg-indigo-50 border-indigo-100',
  },
  SUBMITTED: {
    label: 'Submitted',
    dot: 'bg-blue-500',
    text: 'text-blue-600',
    bg: 'bg-blue-50 border-blue-100',
  },
  APPROVED: {
    label: 'Approved',
    dot: 'bg-green-500',
    text: 'text-green-600',
    bg: 'bg-green-50 border-green-100',
  },
  RETURNED: {
    label: 'Returned',
    dot: 'bg-amber-500',
    text: 'text-amber-600',
    bg: 'bg-amber-50 border-amber-100',
  },
  FORWARDED: {
    label: 'Forwarded',
    dot: 'bg-purple-500',
    text: 'text-purple-600',
    bg: 'bg-purple-50 border-purple-100',
  },
  DELETED: {
    label: 'Deleted',
    dot: 'bg-red-500',
    text: 'text-red-600',
    bg: 'bg-red-50 border-red-100',
  },
};

// ─── Page component ───────────────────────────────────────────────────────────

export function HistoryDetailPage() {
  const { iprId } = useParams<{ iprId: string }>();
  const id = Number(iprId);
  const { role } = useAuth();

  const location = useLocation();
  const isHodView = location.pathname.includes('/hod/');
  const backLink = isHodView ? `/hod/returns/${id}` : '/history';
  const backText = isHodView ? 'Back to Return Details' : 'Back to History';

  const [log, setLog] = useState<IprWorkflowLog[]>([]);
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

    // Fetch both the IPR metadata (for the year label) and the workflow log in parallel
    // using our unified API regardless of the user's role!
    Promise.all([
      iprReturnApi.getById(id).catch(() => null),
      iprReturnApi.getWorkflowLog(id),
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
            to={backLink}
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
            {backText}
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

        {/* Empty state */}
        {!isLoading && !error && log.length === 0 && (
          <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-10 text-center">
            <p className="text-sm text-gray-400">No history available yet.</p>
          </div>
        )}

        {/* Timeline */}
        {!isLoading && !error && log.length > 0 && (
          <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6">
            <ol className="relative border-l-2 border-gray-200 ml-3 space-y-8">
              {log.map((entry, idx) => {
                const meta = ACTION_META[entry.action];
                return (
                  <li key={entry.logId} className="ml-6 relative">
                    {/* Timeline dot */}
                    <span
                      className={`absolute -left-[9px] top-1 flex h-4 w-4 rounded-full ring-2 ring-white ${meta.dot}`}
                    />

                    {/* Connector line (hidden for last item) */}
                    {idx < log.length - 1 && (
                      <span className="absolute -left-[9px] top-5 w-0.5 h-full bg-gray-200 -translate-y-1" />
                    )}

                    {/* Card */}
                    <div
                      className={`rounded-lg border p-4 ${meta.bg}`}
                    >
                      <div className="flex items-center justify-between gap-3 flex-wrap">
                        <div className="flex items-center gap-2">
                          <span className={`text-sm font-bold uppercase tracking-wide ${meta.text}`}>
                            {meta.label}
                          </span>
                        </div>
                        <span className="text-xs text-gray-400">
                          {formatDateTime(entry.actionDate)}
                        </span>
                      </div>

                      <p className="mt-1.5 text-sm text-gray-700">
                        by{' '}
                        <span className="font-semibold">{entry.actionByUsername}</span>
                        <span className="ml-1.5 inline-flex items-center gap-1 text-xs font-medium text-gray-400 bg-white border border-gray-200 rounded px-1.5 py-0.5">
                          {entry.role}
                        </span>
                      </p>

                      {entry.remarks && (
                        <div className={`mt-3 text-sm rounded-lg p-3 ${
                          entry.action === 'RETURNED' 
                            ? 'bg-red-50 text-red-800 border border-red-200' 
                            : 'text-gray-600 italic border-t border-gray-200 pt-2'
                        }`}>
                          <span className={`font-semibold not-italic ${entry.action === 'RETURNED' ? 'text-red-900' : 'text-gray-500'}`}>Remarks: </span>
                          {entry.remarks}
                        </div>
                      )}
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>
        )}
      </div>
    </AppLayout>
  );
}