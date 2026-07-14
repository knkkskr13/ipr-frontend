import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { AppLayout } from '@/components/AppLayout';
import { Button } from '@/components/Button';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { Spinner } from '@/components/Spinner';
import { StatusBadge } from '@/components/StatusBadge';
import { TextAreaField } from '@/components/FormFields';
import { useToast } from '@/context/ToastContext';
import { authorityIprReturnApi as iprReturnApi, authorityPropertyApi, authorityDeclarationApi } from '@/api/authority';
import type { IprReturnResponse } from '@/types/iprReturn';
import type { PropertyResponse } from '@/types/property';
import type { IprDeclarationResponse } from '@/types/declaration';
import type { IprWorkflowLogResponse } from '@/types/iprReturn';
import { formatCurrency, formatDate, formatDateTime } from '@/utils/format';
import { getErrorMessage } from '@/utils/getErrorMessage';
import { authorityWorkflowLogApi } from '@/api/authority';
import { WorkflowLogTimeline } from '@/components/WorkflowLogTimeline';

export function AuthorityReturnDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [iprReturn, setIprReturn] = useState<IprReturnResponse | null>(null);
  const [properties, setProperties] = useState<PropertyResponse[]>([]);
  const [declaration, setDeclaration] = useState<IprDeclarationResponse | null>(null);
  const [workflowLog, setWorkflowLog] = useState<IprWorkflowLogResponse[]>([]);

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

  useEffect(() => {
    if (!id) return;
    let active = true;
    setIsLoading(true);

    const iprId = Number(id);
    Promise.all([
      iprReturnApi.getById(iprId).catch((err) => {
        throw err;
      }),
      authorityPropertyApi.getByIprId(iprId).catch(() => []),
      authorityDeclarationApi.getByIprId(iprId).catch(() => null),
      authorityWorkflowLogApi.getByIprId(iprId).catch(() => []),
    ])
      .then(([returnData, propertiesData, declarationData, logData]) => {
        if (!active) return;
        setIprReturn(returnData);
        setProperties(propertiesData);
        setDeclaration(declarationData);
        setWorkflowLog(logData);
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
          <Spinner size="lg" className="text-purple-600" />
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
            <p className="text-sm text-gray-500">
              {iprReturn.departmentName}
            </p>
          </div>
          <StatusBadge status={iprReturn.status} />
        </div>

        {/* Summary */}
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6 mb-2">
          <h2 className="text-sm font-bold text-purple-700 tracking-wide mb-5">RETURN SUMMARY</h2>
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
          <h2 className="text-sm font-bold text-purple-700 tracking-wide mb-4">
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
          <h2 className="text-sm font-bold text-purple-700 tracking-wide mb-4">DECLARATION</h2>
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

        {/* Workflow Log */}
        <div className="mt-6">
          <WorkflowLogTimeline log={workflowLog} />
        </div>

        {/* Action bar */}
        <div className="mt-4 flex items-center justify-between flex-wrap gap-3 pb-8">
          <Button variant="outline" onClick={() => navigate('/authority/ipr-returns')} icon={
            <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
          }>
            Back to HOD Returns
          </Button>

          {(iprReturn.status === 'SUBMITTED' || iprReturn.status === 'FORWARDED') && (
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
                Return to Employee
              </Button>

              <Button variant="success" onClick={() => setApproveConfirmOpen(true)} icon={
                <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              }>
                Approve Return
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
