import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { AppLayout } from '@/components/AppLayout';
import { Button } from '@/components/Button';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { Spinner } from '@/components/Spinner';
import { StatusBadge } from '@/components/StatusBadge';
import { TextAreaField } from '@/components/FormFields';
import { useToast } from '@/context/ToastContext';
import { hodIprReturnApi as iprReturnApi } from '@/api/hod';
import { employeePropertyApi } from '@/api/employee';
import { employeeDeclarationApi } from '@/api/employee';
import type { IprReturnResponse, IprWorkflowLogResponse } from '@/types/iprReturn';
import type { PropertyResponse } from '@/types/property';
import type { IprDeclarationResponse } from '@/types/declaration';
import { formatCurrency, formatDate, formatDateTime } from '@/utils/format';
import { getErrorMessage } from '@/utils/getErrorMessage';
import { hodWorkflowLogApi } from '@/api/hod';
import { ACTION_META } from '@/utils/workflowMeta';
import type { IprWorkflowAction } from '@/utils/workflowMeta';

export function AdminReturnDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [iprReturn, setIprReturn] = useState<IprReturnResponse | null>(null);
  const [properties, setProperties] = useState<PropertyResponse[]>([]);
  const [declaration, setDeclaration] = useState<IprDeclarationResponse | null>(null);

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [approveConfirmOpen, setApproveConfirmOpen] = useState(false);
  const [isApproving, setIsApproving] = useState(false);

  // Return to Employee state
  const [returnModalOpen, setReturnModalOpen] = useState(false);
  const [returnRemarks, setReturnRemarks] = useState('');
  const [isReturning, setIsReturning] = useState(false);
  const [returnError, setReturnError] = useState<string | null>(null);

  // Property Detail Modal state
  const [selectedProperty, setSelectedProperty] = useState<PropertyResponse | null>(null);

  // Workflow History Modal state
  const [workflowLogOpen, setWorkflowLogOpen] = useState(false);
  const [workflowLog, setWorkflowLog] = useState<IprWorkflowLogResponse[]>([]);
  const [workflowLogLoading, setWorkflowLogLoading] = useState(false);
  const [workflowLogGridError, setWorkflowLogGridError] = useState<string | null>(null);

  function openWorkflowLog() {
    if (!iprReturn) return;
    setWorkflowLogOpen(true);
    setWorkflowLogLoading(true);
    setWorkflowLogGridError(null);
    setWorkflowLog([]);
    hodWorkflowLogApi.getByIprId(iprReturn.iprId)
      .then(data => setWorkflowLog(data))
      .catch((err) => {
        console.error('Workflow log fetch failed:', err);
        setWorkflowLogGridError(getErrorMessage(err, 'Could not load workflow log history.'));
      })
      .finally(() => setWorkflowLogLoading(false));
  }

  useEffect(() => {
    if (!id) return;
    let active = true;
    setIsLoading(true);

    const iprId = Number(id);
    Promise.all([
      iprReturnApi.getById(iprId),
      employeePropertyApi.getByIprId(iprId).catch(() => []),
      employeeDeclarationApi.getByIprId(iprId).catch(() => null),
    ])
      .then(([returnData, propertiesData, declarationData]) => {
        if (!active) return;
        setIprReturn(returnData);
        setProperties(propertiesData);
        setDeclaration(declarationData);
      })
      .catch((err) => {
        if (active) setError(getErrorMessage(err, 'Could not load this IPR return.'));
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id]);

  async function handleApprove() {
    if (!iprReturn) return;
    setIsApproving(true);
    try {
      const updated = await iprReturnApi.approve(iprReturn.iprId, {});
      setIprReturn(updated);
      showToast('IPR return approved.', 'success');
      setApproveConfirmOpen(false);
    } catch (err) {
      showToast(getErrorMessage(err, 'Could not approve this return.'), 'error');
    } finally {
      setIsApproving(false);
    }
  }

  async function handleReturn() {
    if (!iprReturn) return;

    if (returnRemarks.trim().length < 10) {
      setReturnError('Remarks must be at least 10 characters long.');
      return;
    }

    setIsReturning(true);
    setReturnError(null);
    try {
      const updated = await iprReturnApi.return(iprReturn.iprId, { remarks: returnRemarks });
      setIprReturn(updated);
      showToast('IPR return sent back to employee.', 'success');
      setReturnModalOpen(false);
      setReturnRemarks('');
    } catch (err) {
      setReturnError(getErrorMessage(err, 'Could not return this filing.'));
    } finally {
      setIsReturning(false);
    }
  }

  if (isLoading) {
    return (
      <AppLayout>
        <div className="flex justify-center py-24">
          <Spinner size="lg" className="text-blue-600" />
        </div>
      </AppLayout>
    );
  }

  if (error || !iprReturn) {
    return (
      <AppLayout>
        <div className="p-6 max-w-3xl mx-auto">
          <div className="bg-red-50 border border-red-300 text-red-700 text-sm rounded-lg px-4 py-3">
            {error ?? 'IPR return not found.'}
          </div>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div className="p-4 lg:p-6 max-w-5xl mx-auto">
        <div className="flex items-start justify-between flex-wrap gap-3 mb-5">
          <div>
            <h1 className="text-xl font-bold text-gray-900">
              {iprReturn.employeeName} — {iprReturn.reportingYear}
            </h1>
            <div className="flex items-center gap-3 mt-1">
              <p className="text-sm text-gray-500">
                {iprReturn.officeName}, {iprReturn.departmentName}
              </p>
              <button
                onClick={openWorkflowLog}
                className="flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:text-blue-800 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-full px-3 py-1 transition-all shadow-sm hover:shadow"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                See Workflow History
              </button>
            </div>
          </div>
          <StatusBadge status={iprReturn.status} />
        </div>

        {/* Summary */}
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6 mb-2">
          <h2 className="text-sm font-bold text-blue-700 tracking-wide mb-5">RETURN SUMMARY</h2>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <SummaryField label="Reporting Year" value={iprReturn.reportingYear} />
            <SummaryField label="As On Date" value={formatDate(iprReturn.asOnDate)} />
            <SummaryField label="Total Annual Income" value={formatCurrency(iprReturn.totalAnnualIncome)} />
            <SummaryField label="No Property Declared" value={iprReturn.isNoProperty ? 'Yes' : 'No'} />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-5">

            <SummaryField label="Submitted" value={formatDateTime(iprReturn.submittedAt)} />
            <SummaryField label="Approved" value={formatDateTime(iprReturn.approvedAt)} />
          </div>
        </div>

        {/* Properties */}
        <div className="mt-2 bg-white rounded-xl border border-gray-200 shadow-sm p-6">
          <h2 className="text-sm font-bold text-blue-700 tracking-wide mb-4">
            DECLARED IMMOVABLE PROPERTY ({properties.length})
          </h2>

          {properties.length === 0 ? (
            <p className="text-sm text-gray-400 py-6 text-center">No properties declared.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[900px] text-sm border-collapse">
                <thead>
                  <tr className="bg-gray-50 text-left text-gray-700">
                    <th className="px-3 py-3 border-b border-gray-200 font-semibold w-12">Sr. No.</th>
                    <th className="px-3 py-3 border-b border-gray-200 font-semibold min-w-[180px]">Location</th>
                    <th className="px-3 py-3 border-b border-gray-200 font-semibold min-w-[140px]">Property</th>
                    <th className="px-3 py-3 border-b border-gray-200 font-semibold min-w-[120px]">Cost / Year</th>
                    <th className="px-3 py-3 border-b border-gray-200 font-semibold min-w-[110px]">Present Value</th>
                    <th className="px-3 py-3 border-b border-gray-200 font-semibold min-w-[140px]">Owner & Relation</th>
                    <th className="px-3 py-3 border-b border-gray-200 font-semibold min-w-[100px]">Annual Income</th>
                    <th className="px-3 py-3 border-b border-gray-200 font-semibold min-w-[80px]">Details</th>
                  </tr>
                </thead>
                <tbody>
                  {properties.map((p, idx) => (
                    <tr key={p.id} className="border-b border-gray-200 align-top hover:bg-gray-50">
                      <td className="px-3 py-3 text-gray-700">{idx + 1}</td>
                      <td className="px-3 py-3 text-gray-700 max-w-[150px] truncate" title={p.locationAddress}>{p.locationAddress}</td>
                      <td className="px-3 py-3 text-gray-700 max-w-[150px] truncate" title={p.propertyType}>{p.propertyType}</td>
                      <td className="px-3 py-3 text-gray-700">
                        {formatCurrency(p.acquisitionCost)}
                        {p.acquisitionYear ? ` (${p.acquisitionYear})` : ''}
                      </td>
                      <td className="px-3 py-3 text-gray-700">{formatCurrency(p.presentValue)}</td>
                      <td className="px-3 py-3 text-gray-700">{p.ownerName} ({p.ownerRelation})</td>
                      <td className="px-3 py-3 text-gray-700">{formatCurrency(p.annualIncome)}</td>
                      <td className="px-3 py-3">
                        <Button size="sm" variant="outline" onClick={() => setSelectedProperty(p)}>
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

        {/* Declaration */}
        <div className="mt-2 bg-white rounded-xl border border-gray-200 shadow-sm p-6">
          <h2 className="text-sm font-bold text-blue-700 tracking-wide mb-4">DECLARATION</h2>
          {declaration ? (
            <div className="grid grid-cols-1 lg:grid-cols-[2fr_1fr_1fr_1.2fr] gap-4">
              <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                <p className="text-sm text-gray-700 leading-relaxed">{declaration.declarationText}</p>
              </div>
              <SummaryField label="Date" value={formatDate(declaration.declarationDate)} />
              <SummaryField label="Place" value={declaration.place} />
              <SummaryField label="Signature" value={declaration.employeeSignature} italic />
            </div>
          ) : (
            <p className="text-sm text-gray-400">No declaration submitted yet.</p>
          )}
        </div>
        {/* Action bar */}
        <div className="mt-4 flex items-center justify-between flex-wrap gap-3 pb-8">
          <Button variant="outline" onClick={() => navigate('/hod/returns')} icon={
            <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
          }>
            Back to All Returns
          </Button>

          {iprReturn.status === 'SUBMITTED' && (
            <div className="flex items-center gap-3 ml-auto">
              <Button variant="danger" onClick={() => {
                setReturnError(null);
                setReturnRemarks('');
                setReturnModalOpen(true);
              }} icon={
                <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                </svg>
              }>
                Reject
              </Button>

              <Button variant="success" onClick={() => setApproveConfirmOpen(true)} icon={
                <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              }>
                Approve
              </Button>
            </div>
          )}

          {iprReturn.status === 'APPROVED' && (
            <span className="text-sm text-green-700 font-semibold flex items-center gap-2">
              <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              Approved on {formatDateTime(iprReturn.approvedAt)}
            </span>
          )}
        </div>

      </div>

      <ConfirmDialog
        open={approveConfirmOpen}
        title="Approve this IPR Return?"
        message={`This will mark ${iprReturn.employeeName}'s ${iprReturn.reportingYear} return as approved. This action cannot be undone.`}
        confirmLabel="Approve"
        variant="success"
        isLoading={isApproving}
        onConfirm={handleApprove}
        onCancel={() => setApproveConfirmOpen(false)}
      />

      {/* Return to Employee Modal */}
      {returnModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-900/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg p-6">
            <h2 className="text-lg font-bold text-gray-900 mb-2">Return to Employee</h2>
            <p className="text-sm text-gray-500 mb-5">
              Please provide the reason for sending this IPR return back. The employee will see these remarks and be able to resubmit.
            </p>

            {returnError && (
              <div className="mb-4 bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-3 py-2">
                {returnError}
              </div>
            )}

            <div className="mb-6">
              <TextAreaField
                label="Remarks / Reason for Return"
                required
                value={returnRemarks}
                onChange={(e) => setReturnRemarks(e.target.value)}
                placeholder="E.g., Property value is missing, Please attach details..."
                rows={4}
              />
              <p className="text-xs text-gray-400 mt-1">Minimum 10 characters.</p>
            </div>

            <div className="flex justify-end gap-3">
              <Button variant="secondary" onClick={() => setReturnModalOpen(false)} disabled={isReturning}>
                Cancel
              </Button>
              <Button variant="danger" onClick={handleReturn} disabled={isReturning || returnRemarks.trim().length < 10}>
                {isReturning ? 'Returning...' : 'Confirm Return'}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Property Details Modal */}
      {selectedProperty && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/40 px-4 py-8" onClick={(e) => {
          if (e.target === e.currentTarget) setSelectedProperty(null);
        }}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl flex flex-col max-h-full">
            <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
              <h2 className="text-lg font-bold text-gray-900">Property Details</h2>
              <button
                onClick={() => setSelectedProperty(null)}
                className="text-gray-400 hover:text-gray-600 rounded-full p-1 transition-colors"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="p-6 overflow-y-auto">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="md:col-span-2">
                  <SummaryField label="Location & Postal Address" value={selectedProperty.locationAddress || '—'} />
                </div>
                <SummaryField label="Property Type" value={selectedProperty.propertyType || '—'} />
                <SummaryField label="Property Description" value={selectedProperty.propertyDescription || '—'} />
                <SummaryField label="Acquisition Cost" value={formatCurrency(selectedProperty.acquisitionCost)} />
                <SummaryField label="Acquisition Year" value={selectedProperty.acquisitionYear ? String(selectedProperty.acquisitionYear) : '—'} />
                <SummaryField label="Present Value" value={formatCurrency(selectedProperty.presentValue)} />
                <SummaryField label="Annual Income from Property" value={formatCurrency(selectedProperty.annualIncome)} />
                <SummaryField label="Owner Name" value={selectedProperty.ownerName || '—'} />
                <SummaryField label="Owner Relation" value={selectedProperty.ownerRelation || '—'} />
                <SummaryField label="Acquisition Mode" value={selectedProperty.acquisitionMode || '—'} />
                <SummaryField label="Acquisition Details" value={selectedProperty.acquisitionDetails || '—'} />

                {selectedProperty.remarks && (
                  <div className="md:col-span-2 mt-2 bg-gray-50 p-4 rounded-lg border border-gray-100">
                    <SummaryField label="Additional Remarks" value={selectedProperty.remarks} />
                  </div>
                )}
              </div>
            </div>

            <div className="px-6 py-4 border-t border-gray-100 flex justify-end bg-gray-50 rounded-b-2xl">
              <Button variant="secondary" onClick={() => setSelectedProperty(null)}>
                Close
              </Button>
            </div>
          </div>
        </div>
      )}
      {/* Workflow History Modal - centered with backdrop blur */}
      {workflowLogOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm"
          onClick={(e) => { if (e.target === e.currentTarget) setWorkflowLogOpen(false); }}
        >
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-xl flex flex-col max-h-[85vh]">
            {/* Header */}
            <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-gray-900">Workflow History</h2>
                <p className="text-xs text-gray-500 mt-0.5">Filing tracking logs for {iprReturn.employeeName}</p>
              </div>
              <button
                onClick={() => setWorkflowLogOpen(false)}
                className="text-gray-400 hover:text-gray-600 rounded-full p-1.5 hover:bg-gray-100 transition-colors"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto p-6">
              {workflowLogLoading ? (
                <div className="flex justify-center py-12">
                  <Spinner size="lg" className="text-blue-600" />
                </div>
              ) : workflowLogGridError ? (
                <div className="flex flex-col items-center justify-center py-12 text-center text-red-600">
                  <svg xmlns="http://www.w3.org/2000/svg" className="w-10 h-10 mb-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                  </svg>
                  <p className="text-sm font-medium">{workflowLogGridError}</p>
                </div>
              ) : workflowLog.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 text-center text-gray-400">
                  <svg xmlns="http://www.w3.org/2000/svg" className="w-10 h-10 mb-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                  <p className="text-sm">No workflow log history recorded for this return.</p>
                </div>
              ) : (
                <ol className="relative border-l-2 border-gray-200 ml-3 space-y-6">
                  {workflowLog.map((entry, idx) => {
                    const meta = ACTION_META[entry.action as IprWorkflowAction] || ACTION_META['CREATED'];
                    return (
                      <li key={entry.id} className="ml-6 relative">
                        {/* Timeline dot */}
                        <span
                          className={`absolute -left-[9px] top-1 flex h-4 w-4 rounded-full ring-2 ring-white ${meta.dot}`}
                        />

                        {/* Connector line (hidden for last item) */}
                        {idx < workflowLog.length - 1 && (
                          <span className="absolute -left-[9px] top-5 w-0.5 h-full bg-gray-200 -translate-y-1" />
                        )}

                        {/* Card */}
                        <div className={`rounded-xl border p-4 ${meta.bg}`}>
                          <div className="flex items-center justify-between gap-3 flex-wrap">
                            <span className={`text-xs font-bold uppercase tracking-wider ${meta.text}`}>
                              {meta.label}
                            </span>
                            <span className="text-xs text-gray-400">
                              {formatDateTime(entry.actionDate)}
                            </span>
                          </div>

                          <p className="mt-1.5 text-xs text-gray-600">
                            by <span className="font-semibold text-gray-800">{entry.actionByUserName || `User #${entry.actionByUserId}`}</span>
                            <span className="ml-1.5 inline-flex items-center gap-1 text-[10px] font-medium text-gray-400 bg-white border border-gray-200 rounded px-1.5 py-0.5">
                              {entry.role === 'ROLE_EMPLOYEE' ? 'Employee' : entry.role === 'ROLE_HOD' ? 'HOD' : entry.role.replace('ROLE_', '')}
                            </span>
                          </p>

                          {entry.remarks && (
                            <div className={`mt-2 text-xs rounded-lg p-2.5 ${
                              entry.action === 'RETURNED'
                                ? 'bg-red-50 text-red-800 border border-red-200'
                                : 'text-gray-600 bg-gray-50 border border-gray-100 italic'
                            }`}>
                              <span className="font-semibold not-italic text-gray-500">Remarks: </span>
                              {entry.remarks}
                            </div>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ol>
              )}
            </div>

            <div className="px-6 py-4 border-t border-gray-100 bg-gray-50 rounded-b-2xl flex justify-end">
              <button
                onClick={() => setWorkflowLogOpen(false)}
                className="text-sm text-gray-500 hover:text-gray-700 font-semibold px-4 py-2 rounded-xl hover:bg-gray-100 transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </AppLayout>
  );
}

function SummaryField({ label, value, italic = false }: { label: string; value: string; italic?: boolean }) {
  return (
    <div>
      <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">{label}</p>
      <p className={`text-sm text-gray-800 ${italic ? 'italic font-serif' : 'font-medium'}`}>{value}</p>
    </div>
  );
}
