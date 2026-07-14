import { ACTION_META } from '@/utils/workflowMeta';
import type { IprWorkflowAction } from '@/utils/workflowMeta';
import type { IprWorkflowLogResponse } from '@/types/iprReturn';
import { formatDateTime } from '@/utils/format';

interface Props {
  log: IprWorkflowLogResponse[];
}

export function WorkflowLogTimeline({ log }: Props) {
  if (log.length === 0) {
    return (
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6 text-center">
        <p className="text-sm text-gray-400">No workflow history available yet.</p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6">
      <h2 className="text-sm font-bold text-gray-700 tracking-wide mb-4 uppercase">Workflow History</h2>
      <ol className="relative border-l-2 border-gray-200 ml-3 space-y-8">
        {log.map((entry, idx) => {
          const meta = ACTION_META[entry.action as IprWorkflowAction] || ACTION_META['CREATED'];
          return (
            <li key={entry.id} className="ml-6 relative">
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
                  <span className="font-semibold">
                    {entry.actionByUserName ? entry.actionByUserName : `User #${entry.actionByUserId}`}
                  </span>
                  <span className="ml-1.5 inline-flex items-center gap-1 text-xs font-medium text-gray-400 bg-white border border-gray-200 rounded px-1.5 py-0.5">
                    {entry.role === 'ROLE_EMPLOYEE' ? 'Employee' : 
                     entry.role === 'ROLE_HOD' ? 'Head of Department' : 
                     entry.role === 'ROLE_AUTHORITY' ? 'Authority' : 
                     entry.role.replace('ROLE_', '')}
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
  );
}
