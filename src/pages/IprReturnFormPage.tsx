import { useEffect, useRef, useState, useMemo } from 'react';
import type { FormEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { AppLayout } from '@/components/AppLayout';
import { Button } from '@/components/Button';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { Spinner } from '@/components/Spinner';
import { StatusBadge } from '@/components/StatusBadge';
import { TextField, SelectField } from '@/components/FormFields';
import { PropertyFormModal } from '@/components/PropertyFormModal';

import { useToast } from '@/context/ToastContext';
import {
  employeeIprReturnApi as iprReturnApi,
  employeePropertyApi,
  employeeDeclarationApi,
  employeeNotificationApi,
  employeeMeApi,
  employeeWorkflowLogApi
} from '@/api/employee';
import type { IprReturnResponse, IprWorkflowLogResponse } from '@/types/iprReturn';
import type { PropertyRequest, PropertyResponse } from '@/types/property';
import type { IprDeclarationResponse } from '@/types/declaration';
import type { IprNotificationResponse } from '@/types/notification';
import type { EmployeeResponse } from '@/types/employee';
import { DEFAULT_DECLARATION_TEXT } from '@/types/declaration';
import { formatCurrency, formatDate, todayIso, currentReportingYear, getReportingYearOptions } from '@/utils/format';
import { getErrorMessage } from '@/utils/getErrorMessage';
import { useAuth } from '@/context/AuthContext';

export function IprReturnFormPage() {
  const { id } = useParams<{ id: string }>();
  const isNew = !id;
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { user } = useAuth();
  const [emp, setEmp] = useState<EmployeeResponse | null>(null);

  const [iprReturn, setIprReturn] = useState<IprReturnResponse | null>(null);
  const [properties, setProperties] = useState<PropertyResponse[]>([]);
  const [declaration, setDeclaration] = useState<IprDeclarationResponse | null>(null);

  const [isLoading, setIsLoading] = useState(!isNew);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Top-level form fields (employee details are read-only / from profile)
  const [reportingYear, setReportingYear] = useState(currentReportingYear());
  const [asOnDate, setAsOnDate] = useState(todayIso());
  const [totalAnnualIncome, setTotalAnnualIncome] = useState('');
  const [isNoProperty, setIsNoProperty] = useState(false);

  const [isSavingDraft, setIsSavingDraft] = useState(false);

  // Declaration fields
  const [declDate, setDeclDate] = useState(todayIso());
  const [declPlace, setDeclPlace] = useState('');
  const [declSignature, setDeclSignature] = useState(emp?.name ?? '');
  const [declAgreed, setDeclAgreed] = useState(false);

  // Property modal state
  const [propertyModalOpen, setPropertyModalOpen] = useState(false);
  const [editingProperty, setEditingProperty] = useState<PropertyResponse | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<PropertyResponse | null>(null);
  const [isDeletingProperty, setIsDeletingProperty] = useState(false);

  const [submitConfirmOpen, setSubmitConfirmOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [returnRemarks, setReturnRemarks] = useState<string | null>(null);
  const [guidelinesModalOpen, setGuidelinesModalOpen] = useState(false);

  const isReadOnly = iprReturn ? (iprReturn.status !== 'DRAFT' && iprReturn.status !== 'RETURNED') : false;

  const [propertySearch, setPropertySearch] = useState('');
  const [propertyPage, setPropertyPage] = useState(1);
  const PROPERTIES_PER_PAGE = 10;

  const filteredProperties = useMemo(() => {
    if (!propertySearch.trim()) return properties;
    const q = propertySearch.trim().toLowerCase();
    return properties.filter(
      (p) =>
        p.locationAddress.toLowerCase().includes(q) ||
        p.propertyType.toLowerCase().includes(q) ||
        p.ownerName.toLowerCase().includes(q) ||
        (p.acquisitionMode ?? '').toLowerCase().includes(q),
    );
  }, [properties, propertySearch]);

  const totalPages = Math.max(1, Math.ceil(filteredProperties.length / PROPERTIES_PER_PAGE));
  const paginatedProperties = filteredProperties.slice(
    (propertyPage - 1) * PROPERTIES_PER_PAGE,
    propertyPage * PROPERTIES_PER_PAGE,
  );

  useEffect(() => {
    setPropertyPage(1);
  }, [propertySearch, properties.length]);

  const [filingNotification, setFilingNotification] = useState<IprNotificationResponse | null>(null);

  useEffect(() => {
    employeeMeApi.getMe().then((empData) => {
      setEmp(empData);
      if (empData.officeId) {
        employeeNotificationApi
          .getActive(empData.officeId)
          .catch(() => null)
          .then((n) => setFilingNotification(n));
      }
    });
  }, [user]);

  // When notification loads, set reportingYear to notification session
  useEffect(() => {
    if (filingNotification && isNew) {
      setReportingYear(filingNotification.session);
    }
  }, [filingNotification, isNew]);

  const isFilingWindowOpen = useMemo(() => {
    if (!filingNotification || !filingNotification.active) return false;
    const d = new Date();
    const today = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    return today >= filingNotification.startDate && today <= filingNotification.endDate;
  }, [filingNotification]);

  const isExempt = user?.role === 'ROLE_HOD';
  const canCreateReturn = isNew ? (isFilingWindowOpen || isExempt) : true;

  // Load existing IPR return + properties + declaration if editing
  useEffect(() => {
    if (isNew) return;
    let active = true;
    setIsLoading(true);

    const iprId = Number(id);
    Promise.all([
      iprReturnApi.getById(iprId),
      employeePropertyApi.getByIprId(iprId),
      employeeDeclarationApi.getByIprId(iprId).catch(() => null),
    ])
      .then(([returnData, propertiesData, declarationData]) => {
        if (!active) return;
        setIprReturn(returnData);
        setProperties(propertiesData);
        setReportingYear(returnData.reportingYear);
        setAsOnDate(returnData.asOnDate);
        setTotalAnnualIncome(returnData.totalAnnualIncome?.toString() ?? '');
        setIsNoProperty(returnData.isNoProperty);

        if (declarationData) {
          setDeclaration(declarationData);
          setDeclDate(declarationData.declarationDate);
          setDeclPlace(declarationData.place);
          setDeclSignature(declarationData.employeeSignature);
          setDeclAgreed(declarationData.agreed);
        }

        if (returnData.status === 'RETURNED') {
          employeeWorkflowLogApi.getByIprId(iprId)
            .then((logs: IprWorkflowLogResponse[]) => {
              if (!active) return;
              const returnedLog = [...logs]
                .sort((a, b) => new Date(b.actionDate).getTime() - new Date(a.actionDate).getTime())
                .find((l) => l.action === 'RETURNED');
              if (returnedLog && returnedLog.remarks) {
                setReturnRemarks(returnedLog.remarks);
              }
            })
            .catch(console.error);
        }
      })
      .catch((err) => {
        if (active) setLoadError(getErrorMessage(err, 'Could not load this IPR return.'));
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id, isNew]);

  // --- Save / create the IprReturn record (draft) ---
  // Fix 2: ref guard to prevent concurrent save-draft calls
  const isSavingDraftInProgress = useRef(false);

  async function handleSaveDraft(): Promise<IprReturnResponse | null> {
    // Fix 2: bail out immediately if a save is already in-flight
    if (isSavingDraftInProgress.current) return null;

    if (!reportingYear.trim()) {
      showToast('Reporting year is required.', 'error');
      return null;
    }
    if (!asOnDate) {
      showToast('As-on date is required.', 'error');
      return null;
    }
    if (!totalAnnualIncome.trim()) {
      showToast('Total annual income must be disclosed.', 'error');
      return null;
    }
    if (Number(totalAnnualIncome) < 0) {
      showToast('Total annual income cannot be negative.', 'error');
      return null;
    }

    isSavingDraftInProgress.current = true;
    setIsSavingDraft(true);
    try {
      if (iprReturn) {
        const updated = await iprReturnApi.update(iprReturn.iprId, {
          reportingYear: reportingYear.trim(),
          asOnDate,
          totalAnnualIncome: Number(totalAnnualIncome),
          isNoProperty,
        });
        setIprReturn(updated);
        showToast('Draft saved.', 'success');
        return updated;
      } else {
        if (!emp?.id) {
          showToast('Your account is not linked to an employee record.', 'error');
          return null;
        }
        const created = await iprReturnApi.add({
          reportingYear: reportingYear.trim(),
          asOnDate,
          totalAnnualIncome: Number(totalAnnualIncome),
          isNoProperty,
        });
        setIprReturn(created);
        showToast('Draft created.', 'success');
        navigate(`/my-returns/${created.iprId}`, { replace: true });
        return created;
      }
    } catch (err) {
      showToast(getErrorMessage(err, 'Could not save your IPR return.'), 'error');
      return null;
    } finally {
      isSavingDraftInProgress.current = false;
      setIsSavingDraft(false);
    }
  }

  async function handleSaveDraftClick(e: FormEvent) {
    e.preventDefault();
    await handleSaveDraft();
  }

  // --- Property CRUD ---
  function openAddProperty() {
    setEditingProperty(null);
    setPropertyModalOpen(true);
  }

  function openEditProperty(property: PropertyResponse) {
    setEditingProperty(property);
    setPropertyModalOpen(true);
  }

  async function handlePropertySubmit(data: PropertyRequest) {
    let activeIprId = iprReturn?.iprId;

    if (!activeIprId) {
      // Close the modal FIRST before saving draft
      // because navigate() inside handleSaveDraft will remount the page
      setPropertyModalOpen(false);
      showToast('Saving your IPR details first...', 'info');

      const saved = await handleSaveDraft();
      if (!saved) {
        // handleSaveDraft already shows the specific error toast — don't show a second confusing one
        return;
      }

      // Now navigate has happened, page has the new iprId
      // Add the property using the freshly created IPR id
      try {
        const created = await employeePropertyApi.add({ ...data, iprReturnId: saved.iprId });
        setProperties((prev) => [...prev, created]);
        showToast('Property added successfully.', 'success');
      } catch (err) {
        showToast(getErrorMessage(err, 'Could not add property. Please try again.'), 'error');
      }
      return;
    }

    // IPR already exists — normal flow
    if (editingProperty) {
      const updated = await employeePropertyApi.update(editingProperty.id, {
        ...data,
        iprReturnId: activeIprId,
      });
      setProperties((prev) =>
        prev.map((p) => (p.id === updated.id ? updated : p)),
      );
      showToast('Property updated.', 'success');
    } else {
      const created = await employeePropertyApi.add({ ...data, iprReturnId: activeIprId });
      setProperties((prev) => [...prev, created]);
      showToast('Property added.', 'success');
    }
    setPropertyModalOpen(false);
  }

  async function handleDeleteProperty() {
    if (!deleteTarget) return;
    setIsDeletingProperty(true);
    try {
      await employeePropertyApi.delete(deleteTarget.id);
      setProperties((prev) => prev.filter((p) => p.id !== deleteTarget.id));
      showToast('Property removed.', 'success');
      setDeleteTarget(null);
    } catch (err) {
      showToast(getErrorMessage(err, 'Could not remove this property.'), 'error');
    } finally {
      setIsDeletingProperty(false);
    }
  }

  // --- Declaration + Submit ---
  async function handleSubmitReturn() {
    if (!declAgreed) {
      showToast('You must agree to the declaration before submitting.', 'error');
      setSubmitConfirmOpen(false);
      return;
    }
    if (!declPlace.trim() || !declSignature.trim()) {
      showToast('Place and signature are required for the declaration.', 'error');
      setSubmitConfirmOpen(false);
      return;
    }

    setIsSubmitting(true);
    try {
      const saved = await handleSaveDraft();
      if (!saved) {
        setIsSubmitting(false);
        return;
      }

      const declarationPayload = {
        iprReturnId: saved.iprId,
        declarationText: DEFAULT_DECLARATION_TEXT,
        agreed: declAgreed,
        declarationDate: declDate,
        place: declPlace.trim(),
        employeeSignature: declSignature.trim(),
      };

      // Fix 1: wrap the declaration save in its own try-catch; abort if it fails
      try {
        if (declaration) {
          await employeeDeclarationApi.update(declaration.id, declarationPayload);
        } else {
          await employeeDeclarationApi.add(declarationPayload);
        }
      } catch (declErr) {
        showToast(getErrorMessage(declErr, 'Could not save the declaration. Please try again.'), 'error');
        return;
      }

      const submitted = await iprReturnApi.submit(saved.iprId);
      setIprReturn(submitted);
      if (user?.role === 'ROLE_HOD') {
        showToast('IPR return submitted and forwarded successfully.', 'success');
      } else {
        showToast('IPR return submitted successfully.', 'success');
      }
      setSubmitConfirmOpen(false);
      navigate(`/my-returns/${submitted.iprId}`, { replace: true });
    } catch (err) {
      showToast(getErrorMessage(err, 'Could not submit your IPR return.'), 'error');
    } finally {
      setIsSubmitting(false);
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

  if (loadError) {
    return (
      <AppLayout>
        <div className="p-6 max-w-3xl mx-auto">
          <div className="bg-red-50 border border-red-300 text-red-700 text-sm rounded-lg px-4 py-3">
            {loadError}
          </div>
        </div>
      </AppLayout>
    );
  }

  if (!canCreateReturn) {
    return (
      <AppLayout>
        <div className="p-6 max-w-xl mx-auto text-center py-16">
          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-8 shadow-sm flex flex-col items-center">
            <div className="w-16 h-16 bg-amber-100 rounded-full flex items-center justify-center mb-4">
              <svg xmlns="http://www.w3.org/2000/svg" className="w-8 h-8 text-amber-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
              </svg>
            </div>
            <h2 className="text-lg font-bold text-gray-800 mb-2">Filing Window Closed</h2>
            <p className="text-sm text-gray-500 max-w-sm mb-6 leading-relaxed">
              The filing window for immovable property returns is currently closed for your office. You cannot create a new IPR return at this time.
            </p>
            <Button onClick={() => navigate('/my-returns')} variant="outline">
              Back to My Returns
            </Button>
          </div>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div className="p-4 lg:p-6 max-w-7xl mx-auto">
        {/* Title */}
        <div className="flex items-start justify-between gap-3 mb-4">
          <div className="flex items-start gap-3">
            <div className="flex-shrink-0 w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center">
              <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            </div>
            <div>
              <h1 className="text-xl font-bold text-gray-900">
                Annual Return on Immovable Property Returns (IPR)
              </h1>
              <p className="text-sm text-gray-500 mt-0.5">
                (As on {formatDate(asOnDate)}) &nbsp;·&nbsp; Rule-18, Tripura Civil Services (Conduct) Rules, 1988
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3 flex-shrink-0">
            {iprReturn && <StatusBadge status={iprReturn.status} />}
            <Button variant="outline" size="sm" onClick={() => setGuidelinesModalOpen(true)} icon={
              <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            }>
              Guidelines
            </Button>
          </div>
        </div>

        {iprReturn?.status === 'RETURNED' && returnRemarks && (
          <div className="mb-4 bg-amber-50 border border-amber-300 text-amber-800 rounded-xl p-4">
            <div className="flex items-start gap-3">
              <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5 mt-0.5 flex-shrink-0 text-amber-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
              <div>
                <p className="font-bold text-sm">⚠ This return was sent back by the HOD</p>
                <p className="text-sm mt-1 mb-2"><strong>Reason:</strong> "{returnRemarks}"</p>
                <p className="text-sm">Please review the feedback and resubmit.</p>
              </div>
            </div>
          </div>
        )}

        {isReadOnly && (
          <div className="mb-4 bg-blue-50 border border-blue-200 text-blue-700 text-sm rounded-lg px-4 py-3">
            This return has been {iprReturn?.status.toLowerCase()} and can no longer be edited.
          </div>
        )}

        {/* Employee details */}
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden mb-3">
          {/* Section header with left accent */}
          <div className="border-l-4 border-l-blue-600 bg-blue-50 px-5 py-3">
            <h2 className="text-sm font-bold text-blue-800 tracking-wide">1. EMPLOYEE DETAILS</h2>
          </div>
          <div className="p-5">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
              <ReadOnlyField label="Name of the Employee (in full)" value={emp?.name} />
              <ReadOnlyField label="Service" value={emp?.service} />
              <ReadOnlyField label="Department" value={emp?.departmentName} />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
              <ReadOnlyField label="Total Length of Services" value={emp?.lengthOfService} />
              <ReadOnlyField label="Present Post Held" value={emp?.presentPostHeld} />
              <ReadOnlyField label="Place of Posting" value={emp?.placeOfPosting} />
            </div>

            <form onSubmit={handleSaveDraftClick}>
              <div className="grid grid-cols-1 md:grid-cols-[2fr_1fr_1fr] gap-4 mb-4">
                <TextField
                  label="Total Annual Income from all sources during the calendar year (₹)"
                  required
                  type="number"
                  min="0"
                  prefix="₹"
                  value={totalAnnualIncome}
                  onChange={(e) => setTotalAnnualIncome(e.target.value)}
                  disabled={isReadOnly}
                />
                {/* If active notification exists, show locked session — not a dropdown */}
                {filingNotification ? (
                  <div>
                    <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">
                      Reporting Year <span className="text-red-500">*</span>
                    </label>
                    <div className="w-full bg-gray-100 rounded-lg px-3 py-2.5 text-gray-800 text-sm border border-gray-200 cursor-not-allowed">
                      {filingNotification.session}
                    </div>
                    <p className="text-xs text-gray-400 mt-1">Determined by the active filing window</p>
                  </div>
                ) : (
                  <SelectField
                    label="Reporting Year"
                    required
                    value={reportingYear}
                    onChange={(e) => setReportingYear(e.target.value)}
                    disabled={isReadOnly}
                    options={getReportingYearOptions(iprReturn?.reportingYear)}
                  />
                )}
                <TextField
                  label="As on Date"
                  required
                  type="date"
                  value={asOnDate}
                  disabled
                />
              </div>

              <label className="flex items-center gap-2 mt-5 text-sm text-gray-700">
                <input
                  type="checkbox"
                  checked={isNoProperty}
                  onChange={(e) => setIsNoProperty(e.target.checked)}
                  disabled={isReadOnly}
                  className="w-4 h-4 accent-blue-600"
                />
                I have no immovable property to declare this year
              </label>


            </form>
          </div>
        </div>

        {/* Property details — always shown; Add button disabled when isNoProperty is checked */}
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden mb-3">
          <div className="border-l-4 border-l-blue-600 bg-blue-50 px-5 py-3">
            <h2 className="text-sm font-bold text-blue-800 tracking-wide">2. DETAILS OF IMMOVABLE PROPERTY</h2>
          </div>
          <div className="p-5">
            <div className="flex items-center justify-between gap-3 mb-4 flex-wrap">
              {!isReadOnly && (
                <Button
                  onClick={openAddProperty}
                  disabled={isNoProperty}
                  title={isNoProperty ? 'Uncheck "No immovable property" above to add properties' : undefined}
                  icon={<span className="text-lg leading-none">+</span>}
                >
                  Add Property
                </Button>
              )}
              {properties.length > 0 && (
                <div className="flex items-center gap-2 ml-auto">
                  <div className="relative">
                    <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                    </svg>
                    <input
                      type="text"
                      value={propertySearch}
                      onChange={(e) => setPropertySearch(e.target.value)}
                      placeholder="Search in table..."
                      className="pl-9 pr-3 py-2 text-sm border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-blue-400 w-52"
                    />
                  </div>
                </div>
              )}
            </div>


          {properties.length === 0 ? (
            <p className="text-sm text-gray-400 py-8 text-center">
              {isNoProperty
                ? 'You have declared no immovable property for this year.'
                : isReadOnly
                  ? 'No properties were declared.'
                  : 'No properties added yet. Click "Add Property" to declare your first one.'}
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr className="bg-gray-50 text-left text-gray-700">
                    <th className="px-3 py-3 border-b border-gray-200 font-semibold align-top w-12">Sr. No.</th>
                    <th className="px-3 py-3 border-b border-gray-200 font-semibold align-top min-w-[180px]">Location & Postal Address</th>
                    <th className="px-3 py-3 border-b border-gray-200 font-semibold align-top min-w-[140px]">Property Details</th>
                    <th className="px-3 py-3 border-b border-gray-200 font-semibold align-top min-w-[140px]">Cost / Year</th>
                    <th className="px-3 py-3 border-b border-gray-200 font-semibold align-top min-w-[110px]">Present Value</th>
                    <th className="px-3 py-3 border-b border-gray-200 font-semibold align-top min-w-[150px]">Owner & Relation</th>
                    <th className="px-3 py-3 border-b border-gray-200 font-semibold align-top min-w-[160px]">How Acquired</th>
                    <th className="px-3 py-3 border-b border-gray-200 font-semibold align-top min-w-[100px]">Annual Income</th>
                    <th className="px-3 py-3 border-b border-gray-200 font-semibold align-top min-w-[80px]">Remarks</th>
                    {!isReadOnly && (
                      <th className="px-3 py-3 border-b border-gray-200 font-semibold align-top w-20">Action</th>
                    )}
                  </tr>
                </thead>
                <tbody>
                  {paginatedProperties.map((p, idx) => (
                    <tr key={p.id} className="border-b border-gray-200 align-top">
                      <td className="px-3 py-3 text-gray-700">{(propertyPage - 1) * PROPERTIES_PER_PAGE + idx + 1}</td>
                      <td className="px-3 py-3 text-gray-700">{p.locationAddress}</td>
                      <td className="px-3 py-3 text-gray-700">{p.propertyType}</td>
                      <td className="px-3 py-3 text-gray-700">
                        {formatCurrency(p.acquisitionCost)}
                        {p.acquisitionYear ? ` (${p.acquisitionYear})` : ''}
                      </td>
                      <td className="px-3 py-3 text-gray-700">{formatCurrency(p.presentValue)}</td>
                      <td className="px-3 py-3 text-gray-700">
                        {p.ownerName} ({p.ownerRelation})
                      </td>
                      <td className="px-3 py-3 text-gray-700">
                        {p.acquisitionMode || '—'}
                        {p.acquisitionDetails ? ` — ${p.acquisitionDetails}` : ''}
                      </td>
                      <td className="px-3 py-3 text-gray-700">{formatCurrency(p.annualIncome)}</td>
                      <td className="px-3 py-3 text-gray-700">{p.remarks || '-'}</td>
                      {!isReadOnly && (
                        <td className="px-3 py-3">
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => openEditProperty(p)}
                              className="text-blue-600 hover:text-blue-800"
                              aria-label="Edit property"
                            >
                              <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                              </svg>
                            </button>
                            <button
                              onClick={() => setDeleteTarget(p)}
                              className="text-red-500 hover:text-red-700"
                              aria-label="Delete property"
                            >
                              <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                              </svg>
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Pagination */}
          {filteredProperties.length > 0 && (
            <div className="flex items-center justify-between mt-3 flex-wrap gap-2">
              <p className="text-xs text-gray-500">
                Showing {Math.min((propertyPage - 1) * PROPERTIES_PER_PAGE + 1, filteredProperties.length)}–{Math.min(propertyPage * PROPERTIES_PER_PAGE, filteredProperties.length)} of {filteredProperties.length} {filteredProperties.length === 1 ? 'entry' : 'entries'}
              </p>
              {totalPages > 1 && (
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => setPropertyPage(1)}
                    disabled={propertyPage === 1}
                    className="px-2 py-1 text-xs border border-gray-300 rounded disabled:opacity-40 hover:bg-gray-50"
                  >{'|<'}</button>
                  <button
                    onClick={() => setPropertyPage((p) => Math.max(1, p - 1))}
                    disabled={propertyPage === 1}
                    className="px-2 py-1 text-xs border border-gray-300 rounded disabled:opacity-40 hover:bg-gray-50"
                  >{'<'}</button>
                  <span className="px-3 py-1 text-xs bg-blue-600 text-white rounded font-semibold">
                    {propertyPage}
                  </span>
                  <button
                    onClick={() => setPropertyPage((p) => Math.min(totalPages, p + 1))}
                    disabled={propertyPage === totalPages}
                    className="px-2 py-1 text-xs border border-gray-300 rounded disabled:opacity-40 hover:bg-gray-50"
                  >{'>'}</button>
                  <button
                    onClick={() => setPropertyPage(totalPages)}
                    disabled={propertyPage === totalPages}
                    className="px-2 py-1 text-xs border border-gray-300 rounded disabled:opacity-40 hover:bg-gray-50"
                  >{'>|'}</button>
                </div>
              )}
            </div>
          )}
          </div>
        </div>

        {/* Declaration */}
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden mb-3">
          <div className="border-l-4 border-l-blue-600 bg-blue-50 px-5 py-3">
            <h2 className="text-sm font-bold text-blue-800 tracking-wide">3. DECLARATION</h2>
          </div>
          <div className="p-5">
            <div className="grid grid-cols-1 lg:grid-cols-[2fr_1fr_1fr_1.2fr] gap-4 items-start">
              {/* Declaration text box */}
              <div className={`flex gap-3 rounded-lg p-4 border ${declAgreed ? 'bg-green-50 border-green-300' : 'bg-gray-50 border-gray-200'}`}>
                <input
                  type="checkbox"
                  checked={declAgreed}
                  onChange={(e) => setDeclAgreed(e.target.checked)}
                  disabled={isReadOnly}
                  className="flex-shrink-0 w-4 h-5 mt-1 accent-green-600 cursor-pointer"
                />
                <p className="text-sm text-gray-700 leading-relaxed">{DEFAULT_DECLARATION_TEXT}</p>
              </div>

              <TextField
                label="Date"
                required
                type="date"
                value={declDate}
                onChange={(e) => setDeclDate(e.target.value)}
                disabled={isReadOnly}
              />

              <TextField
                label="Place"
                required
                value={declPlace}
                onChange={(e) => setDeclPlace(e.target.value)}
                placeholder="e.g. Agartala"
                disabled={isReadOnly}
              />

              {/* Signature box — styled like a real signature field */}
              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">
                  Signature (e-Sign) <span className="text-red-500">*</span>
                </label>
                <div className={`relative border-2 rounded-lg min-h-[72px] flex items-center px-3 ${isReadOnly ? 'bg-gray-50 border-gray-200' : 'bg-white border-gray-300 focus-within:border-blue-400'}`}>
                  <input
                    type="text"
                    value={declSignature}
                    onChange={(e) => setDeclSignature(e.target.value)}
                    placeholder="Type your full name"
                    disabled={isReadOnly}
                    className="w-full outline-none bg-transparent text-gray-800 italic font-serif text-lg placeholder:text-gray-300 placeholder:not-italic placeholder:font-sans placeholder:text-sm"
                  />
                </div>
                <p className="text-xs text-gray-400 mt-1">Type your full name as e-signature</p>
              </div>
            </div>
          </div>
        </div>

        {/* Action bar */}
        <div className="mt-4 sticky bottom-0 bg-white border-t border-gray-200 shadow-lg rounded-xl px-5 py-4 flex items-center justify-between flex-wrap gap-3 mb-2">
          <Button variant="outline" onClick={() => navigate('/my-returns')} icon={
            <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
          }>
            Back to My Returns
          </Button>

          {!isReadOnly && (
            <div className="flex items-center gap-3">
              <Button variant="outline" isLoading={isSavingDraft} onClick={handleSaveDraft} icon={
                <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                  <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2Z" />
                  <path d="M17 21v-7a1 1 0 0 0-1-1H8a1 1 0 0 0-1 1v7" />
                  <path d="M7 3v4a1 1 0 0 0 1 1h7" />
                </svg>
              }>
                Save as Draft
              </Button>

              <Button variant="success" onClick={() => setSubmitConfirmOpen(true)} icon={
                <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z" />
                </svg>
              }>
                {iprReturn?.status === 'RETURNED' ? 'Resubmit' : 'Submit Return'}
              </Button>
            </div>
          )}
        </div>
      </div>

      <PropertyFormModal
        open={propertyModalOpen}
        iprId={iprReturn?.iprId ?? 0}
        initial={editingProperty}
        onClose={() => setPropertyModalOpen(false)}
        onSubmit={handlePropertySubmit}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Remove this property?"
        message={`This will permanently delete "${deleteTarget?.propertyType ?? ''}" from your IPR return.`}
        confirmLabel="Delete"
        variant="danger"
        isLoading={isDeletingProperty}
        onConfirm={handleDeleteProperty}
        onCancel={() => setDeleteTarget(null)}
      />

      <ConfirmDialog
        open={submitConfirmOpen}
        title={iprReturn?.status === 'RETURNED' ? 'Resubmit IPR Return?' : 'Submit IPR Return?'}
        message="Once submitted, this return will be locked for editing and sent to the HOD for review. Make sure all details are correct."
        confirmLabel={iprReturn?.status === 'RETURNED' ? 'Resubmit' : 'Submit'}
        variant="success"
        isLoading={isSubmitting}
        onConfirm={handleSubmitReturn}
        onCancel={() => setSubmitConfirmOpen(false)}
      />

      {/* Guidelines Modal */}
      {guidelinesModalOpen && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/40 px-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg">
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
              <h3 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                IPR Filing Guidelines
              </h3>
              <button onClick={() => setGuidelinesModalOpen(false)} className="text-gray-400 hover:text-gray-600">
                <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <ul className="px-6 py-5 space-y-3 text-sm text-gray-700">
              {[
                'File your annual return within the active filing window period only.',
                'Declare all immovable properties owned by you, your spouse, or dependents.',
                'Total annual income must include income from all sources.',
                'Each property must have a valid location address, type, owner name, and relation.',
                'The declaration must be completed with date, place, and your full name as e-signature.',
                'Once submitted, the return is locked and sent to your HOD for review.',
                'If your return is sent back by the HOD, review the remarks and resubmit within the window.',
                'For queries or issues, contact your HOD or NIC support.',
              ].map((guideline, i) => (
                <li key={i} className="flex items-start gap-3">
                  <span className="flex-shrink-0 w-5 h-5 bg-blue-100 text-blue-700 rounded-full flex items-center justify-center text-xs font-bold mt-0.5">
                    {i + 1}
                  </span>
                  <span>{guideline}</span>
                </li>
              ))}
            </ul>
            <div className="px-6 py-4 border-t border-gray-200 flex justify-end">
              <Button onClick={() => setGuidelinesModalOpen(false)}>
                Got it
              </Button>
            </div>
          </div>
        </div>
      )}
    </AppLayout>
  );
}

function ReadOnlyField({ label, value }: { label: string; value?: string | null }) {
  return (
    <div>
      <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">
        {label} <span className="text-red-500">*</span>
      </label>
      <div className="w-full bg-gray-50 rounded-lg px-3 py-2.5 text-gray-800 text-sm border border-gray-200 min-h-[40px]">
        {value || '—'}
      </div>
    </div>
  );
}
