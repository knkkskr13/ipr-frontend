import { useEffect, useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { AppLayout } from '@/components/AppLayout';
import { Button } from '@/components/Button';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { EmptyState } from '@/components/EmptyState';
import { SkeletonCard } from '@/components/Skeleton';
import { TextAreaField, SelectField } from '@/components/FormFields';
import { useToast } from '@/context/ToastContext';
import { hodNotificationApi, hodEmployeeApi } from '@/api/hod';
import type { IprNotificationRequest, IprNotificationResponse, IprNotificationUpdateRequest } from '@/types/notification';
import { formatDate, todayIso, addDaysIso } from '@/utils/format';
import { getErrorMessage } from '@/utils/getErrorMessage';
import { getCurrentSession, getSessionOptions, buildFilingWindowMessage } from '@/utils/session';

// ── Constants ────────────────────────────────────────────────────────────────
const MAX_CREATE_DAYS = 45;
const MAX_EXTEND_DAYS = 15;

// ── Types ────────────────────────────────────────────────────────────────────
type FormState = {
  session: string;
  message: string;
  officeId: number;
  startDate: string;
  endDate: string;
  active: boolean;
};

type DateErrors = { startDate?: string; endDate?: string };

// ── Helpers ──────────────────────────────────────────────────────────────────
function isWindowOpen(n: IprNotificationResponse): boolean {
  if (!n.active) return false;
  const today = todayIso();
  return today >= n.startDate && today <= n.endDate;
}

function daysBetween(a: string, b: string): number {
  return Math.round((new Date(b).getTime() - new Date(a).getTime()) / 86_400_000);
}

function makeEmptyForm(): FormState {
  const session = getCurrentSession();
  return {
    session,
    message: buildFilingWindowMessage(session),
    officeId: 0,
    startDate: todayIso(),
    endDate: addDaysIso(MAX_CREATE_DAYS),
    active: true,
  };
}

// ── Component ─────────────────────────────────────────────────────────────────
export function AdminNotificationsPage() {
  const { showToast } = useToast();
  const hodDepartmentId = 0; // HOD department ID not in token right now

  // ── Data state ────────────────────────────────────────────────────────────
  const [notifications, setNotifications] = useState<IprNotificationResponse[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [offices, setOffices] = useState<any[]>([]);

  // ── Modal state ───────────────────────────────────────────────────────────
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<IprNotificationResponse | null>(null);
  const [form, setForm] = useState<FormState>(makeEmptyForm());
  const [formErrors, setFormErrors] = useState<Partial<Record<keyof FormState, string>>>({});
  const [dateErrors, setDateErrors] = useState<DateErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<IprNotificationResponse | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // ── Load data ─────────────────────────────────────────────────────────────
  useEffect(() => {
    loadNotifications();
  }, []);

  useEffect(() => {
    // Derive offices from the employees list for this HOD's department
    hodEmployeeApi.getAll()
      .then(employees => {
        const uniqueOffices = employees.reduce((acc, emp) => {
          if (!acc.find(o => o.id === emp.officeId)) {
            acc.push({ id: emp.officeId, name: emp.officeName });
          }
          return acc;
        }, [] as any[]);
        setOffices(uniqueOffices);
      })
      .catch(() => {/* non-critical */ });
  }, [hodDepartmentId]);

  function loadNotifications() {
    setIsLoading(true);
    setError(null);
    hodNotificationApi
      .getAll()
      .then(setNotifications)
      .catch((err) => setError(getErrorMessage(err, 'Could not load filing window notifications.')))
      .finally(() => setIsLoading(false));
  }

  // ── Derived state ─────────────────────────────────────────────────────────
  const sorted = useMemo(
    () => [...notifications].sort((a, b) => new Date(b.startDate).getTime() - new Date(a.startDate).getTime()),
    [notifications],
  );

  // Offices that already have ANY notification for the currently selected session
  // (active OR inactive — backend blocks duplicates per office+session regardless of active status)
  const officesWithNotificationForSession = useMemo<Record<number, boolean>>(
    () =>
      notifications.reduce<Record<number, boolean>>((acc, n) => {
        if (n.session === form.session) acc[n.officeId] = true;
        return acc;
      }, {}),
    [notifications, form.session], // recomputes when session dropdown changes
  );

  // Offices available for CREATE — exclude those that already have a notification for this session
  const availableOfficesForCreate: any[] = offices.filter(
    (o: any) => !officesWithNotificationForSession[o.id]
  );

  // Disable "New Filing Window" button only when ALL offices are taken for current session
  const allOfficesHaveActive =
    offices.length > 0 && offices.every((o: any) => officesWithNotificationForSession[o.id]);

  // ── Modal open handlers ────────────────────────────────────────────────────
  function openCreateModal() {
    setEditing(null);
    setForm(makeEmptyForm());
    setFormErrors({});
    setDateErrors({});
    setSubmitError(null);
    setModalOpen(true);
  }

  function openEditModal(n: IprNotificationResponse) {
    setEditing(n);
    setForm({
      session: n.session,
      message: n.message,
      officeId: n.officeId,
      startDate: n.startDate,
      endDate: n.endDate,
      active: n.active,
    });
    setFormErrors({});
    setDateErrors({});
    setSubmitError(null);
    setModalOpen(true);
  }

  // ── Form helpers ──────────────────────────────────────────────────────────
  function updateSession(session: string) {
    setForm((prev) => ({ ...prev, session, message: buildFilingWindowMessage(session) }));
  }

  function update<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  /**
   * Validate date constraints.
   * CREATE: start >= today, end >= start, (end - start) <= 45 days.
   * EDIT:   start is read-only (locked), end >= start, (end - originalEnd) <= 15 days.
   */
  function validateDates(): boolean {
    const errs: DateErrors = {};
    const today = todayIso();

    if (!editing) {
      // CREATE rules
      if (form.startDate < today) {
        errs.startDate = 'Start date cannot be in the past.';
      }
      if (form.endDate < form.startDate) {
        errs.endDate = 'End date must be on or after the start date.';
      } else {
        const span = daysBetween(form.startDate, form.endDate);
        if (span > MAX_CREATE_DAYS) {
          errs.endDate = `Filing window cannot exceed ${MAX_CREATE_DAYS} days (currently ${span} days).`;
        }
      }
    } else {
      // EDIT rules — start date is locked; only validate end date
      if (form.endDate < editing.endDate) {
        errs.endDate = 'You cannot reduce the filing window end date.';
      } else {
        const totalDays = daysBetween(editing.startDate, form.endDate);
        if (totalDays > MAX_CREATE_DAYS + MAX_EXTEND_DAYS) {
          errs.endDate = `Total filing window cannot exceed ${MAX_CREATE_DAYS + MAX_EXTEND_DAYS} days from the original start date (${formatDate(editing.startDate)}).`;
        }
      }
    }

    setDateErrors(errs);
    return Object.keys(errs).length === 0;
  }

  function validate(): boolean {
    const next: Partial<Record<keyof FormState, string>> = {};
    if (!form.session.trim()) next.session = 'Session is required.';
    if (!editing && (!form.officeId || form.officeId === 0)) next.officeId = 'Office is required.';
    setFormErrors(next);
    const datesOk = validateDates();
    return Object.keys(next).length === 0 && datesOk;
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitError(null);
    if (!validate()) return;

    setIsSaving(true);
    const payload: IprNotificationRequest = {
      session: form.session,
      message: form.message,
      officeId: form.officeId,
      startDate: form.startDate,
      endDate: form.endDate,
      active: form.active,
    };

    try {
      if (editing) {
        // On edit, payload uses IprNotificationUpdateRequest
        const updatePayload: IprNotificationUpdateRequest = {
          session: payload.session,
          message: payload.message,
          officeId: payload.officeId,
          startDate: payload.startDate,
          endDate: payload.endDate,
          active: payload.active,
        };
        const updated = await hodNotificationApi.update(editing.id, updatePayload);
        setNotifications((prev) => prev.map((n) => (n.id === updated.id ? updated : n)));
        showToast('Filing window updated.', 'success');
      } else {
        const created = await hodNotificationApi.add(payload);
        setNotifications((prev) => [...prev, created]);
        showToast('Filing window created.', 'success');
      }
      setModalOpen(false);
    } catch (err) {
      setSubmitError(
        getErrorMessage(
          err,
          'Could not save this filing window. Please check your inputs and try again.',
        ),
      );
    } finally {
      setIsSaving(false);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      await hodNotificationApi.delete(deleteTarget.id);
      setNotifications((prev) => prev.filter((n) => n.id !== deleteTarget.id));
      showToast('Filing window removed.', 'success');
      setDeleteTarget(null);
    } catch (err) {
      showToast(getErrorMessage(err, 'Could not remove this filing window.'), 'error');
    } finally {
      setIsDeleting(false);
    }
  }

  async function handleToggleActive(n: IprNotificationResponse) {
    try {
      const updated = await hodNotificationApi.update(n.id, {
        session: n.session,
        message: n.message,
        officeId: n.officeId,
        startDate: n.startDate,
        endDate: n.endDate,
        active: !n.active,
      });
      setNotifications((prev) => prev.map((x) => (x.id === updated.id ? updated : x)));
      showToast(updated.active ? 'Filing window activated.' : 'Filing window deactivated.', 'success');
    } catch (err) {
      showToast(
        getErrorMessage(err, 'Could not change this filing window. Only one active window per office is allowed.'),
        'error',
      );
    }
  }

  // ── Computed helpers for modal ────────────────────────────────────────────
  // Max end date allowed for Create: startDate + 45 days
  const createMaxEndDate = form.startDate ? addDaysIso(MAX_CREATE_DAYS, new Date(form.startDate)) : undefined;
  // Max end date allowed for Edit: originalStartDate + (45 + 15) days
  const editMaxEndDate = editing
    ? addDaysIso(MAX_CREATE_DAYS + MAX_EXTEND_DAYS, new Date(editing.startDate))
    : undefined;

  // Session dropdown options -- will show only current year session
  const sessionOptions = (() => {
    const defaults = getSessionOptions(0).map((s) => ({ value: s, label: s }));
    if (!defaults.some((o) => o.value === form.session)) {
      return [{ value: form.session, label: form.session }, ...defaults];
    }
    return defaults;
  })();

  const officeOptionsForCreate = availableOfficesForCreate.map((o: any) => ({ value: String(o.id), label: o.name }));

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <AppLayout>
      <div className="p-4 lg:p-6 max-w-5xl mx-auto">
        <div className="flex items-center justify-between flex-wrap gap-3 mb-5">
          <div>
            <h1 className="text-xl font-bold text-gray-900">Filing Windows</h1>
            <p className="text-sm text-gray-500">
              Control when employees can file, edit, or submit their annual IPR returns — per office.
            </p>
          </div>
          <Button
            onClick={openCreateModal}
            disabled={allOfficesHaveActive}
            title={allOfficesHaveActive ? `All offices already have a filing window for session ${form.session}` : undefined}
            icon={
              <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
              </svg>
            }
          >
            New Filing Window
          </Button>
        </div>

        {allOfficesHaveActive && (
          <div className="mb-5 bg-blue-50 border border-blue-200 text-blue-700 text-sm rounded-lg px-4 py-3">
            All offices in your department already have a filing window for session <strong>{form.session}</strong>.
            Select a different session or delete an existing window to create a new one.
          </div>
        )}

        {error && (
          <div className="mb-5 bg-red-50 border border-red-300 text-red-700 text-sm rounded-lg px-4 py-3">
            {error}
          </div>
        )}

        <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-5">
          {isLoading ? (
            <div className="flex flex-col gap-4">
              <SkeletonCard />
              <SkeletonCard />
              <SkeletonCard />
            </div>
          ) : sorted.length === 0 ? (
            <EmptyState
              title="No filing windows have been configured."
              description="Create one so employees can start filing their annual returns."
              action={
                <Button variant="outline" onClick={openCreateModal} disabled={allOfficesHaveActive}>
                  New Filing Window
                </Button>
              }
            />
          ) : (
            <div className="space-y-3">
              {sorted.map((n) => {
                const open = isWindowOpen(n);
                return (
                  <div
                    key={n.id}
                    className={`rounded-xl border p-4 flex items-start justify-between gap-4 flex-wrap ${n.active
                        ? open
                          ? 'bg-green-50 border-green-200'
                          : 'bg-yellow-50 border-yellow-300'
                        : 'bg-gray-50 border-gray-200'
                      }`}
                  >
                    <div className="flex-1 min-w-[220px]">
                      <div className="flex items-center gap-2 mb-3 flex-wrap">
                        <span className="text-xs font-black text-gray-800 bg-white border-2 border-gray-200 px-3 py-1 rounded-lg shadow-sm flex items-center gap-1.5 uppercase tracking-wider">
                          <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                          </svg>
                          {n.session}
                        </span>
                        {n.officeName && (
                          <span className="text-xs font-bold text-indigo-800 bg-indigo-100 border border-indigo-200 px-2.5 py-1 rounded-md flex items-center gap-1.5 shadow-sm uppercase tracking-wide">
                            <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                              <path strokeLinecap="round" strokeLinejoin="round" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                            </svg>
                            {n.officeName}
                          </span>
                        )}
                        <span
                          className={`text-xs font-bold uppercase tracking-wide px-2.5 py-1 rounded-md border flex items-center gap-1.5 shadow-sm transition-colors ${n.active
                              ? open
                                ? 'bg-green-500 text-white border-green-600'
                                : 'bg-yellow-100 text-yellow-800 border-yellow-300'
                              : 'bg-gray-100 text-gray-600 border-gray-300'
                            }`}
                        >
                          {n.active ? (
                            open ? (
                              <>
                                <span className="relative flex h-2.5 w-2.5">
                                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-200 opacity-75"></span>
                                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-white"></span>
                                </span>
                                Active — Open Now
                              </>
                            ) : (
                              <>
                                <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                                </svg>
                                Active — Not in Range
                              </>
                            )
                          ) : (
                            <>
                              <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z" />
                              </svg>
                              Inactive
                            </>
                          )}
                        </span>
                      </div>
                      <p className="text-sm font-medium text-gray-700 leading-relaxed mb-3">{n.message}</p>
                      <div className="inline-flex items-center gap-1.5 bg-gray-100 text-gray-600 px-2.5 py-1 rounded-md text-xs font-semibold border border-gray-200 shadow-sm uppercase tracking-wide">
                        <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        Filing Window: {formatDate(n.startDate)} – {formatDate(n.endDate)}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <Button
                        size="sm"
                        variant={n.active ? 'secondary' : 'outline'}
                        onClick={() => handleToggleActive(n)}
                      >
                        {n.active ? 'Deactivate' : 'Activate'}
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => openEditModal(n)}
                      >
                        Edit
                      </Button>
                      <Button
                        size="sm"
                        variant="danger"
                        onClick={() => setDeleteTarget(n)}
                      >
                        Delete
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Create / Edit modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/40 px-4 py-8 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg my-auto">
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
              <h3 className="text-lg font-bold text-gray-900">
                {editing ? 'Edit Filing Window' : 'New Filing Window'}
              </h3>
              <button
                onClick={() => setModalOpen(false)}
                className="text-gray-400 hover:text-gray-600"
                aria-label="Close"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <form onSubmit={handleSubmit} className="px-6 py-5 max-h-[75vh] overflow-y-auto space-y-4">
              {submitError && (
                <div className="bg-red-50 border border-red-300 text-red-700 text-sm rounded-lg px-3 py-2.5">
                  {submitError}
                </div>
              )}

              {/* Session */}
              <SelectField
                label="Session"
                required
                value={form.session}
                onChange={(e) => updateSession(e.target.value)}
                error={formErrors.session}
                options={sessionOptions}
              />

              {/* Office — shown on create only (locked on edit) */}
              {!editing ? (
                officeOptionsForCreate.length > 0 ? (
                  <SelectField
                    label="Office"
                    required
                    value={String(form.officeId || '')}
                    onChange={(e) => update('officeId', Number(e.target.value))}
                    error={formErrors.officeId}
                    placeholder="— Select an office —"
                    options={officeOptionsForCreate}
                  />
                ) : (
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1">
                      Office <span className="text-red-500">*</span>
                    </label>
                    <div className="w-full bg-gray-100 rounded-lg px-3 py-2.5 text-gray-400 border border-gray-200 text-sm">
                      No offices available for session <strong>{form.session}</strong> — all offices already have a filing window for this session. Change the session or delete an existing one.
                    </div>
                    {formErrors.officeId && (
                      <p className="text-xs text-red-600 mt-1">{formErrors.officeId}</p>
                    )}
                  </div>
                )
              ) : (
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">Office</label>
                  <div className="w-full bg-gray-100 rounded-lg px-3 py-2.5 text-gray-700 border border-gray-200 text-sm cursor-not-allowed">
                    {editing.officeName || '—'}
                  </div>
                  <p className="text-xs text-gray-400 mt-1">Office cannot be changed after creation</p>
                </div>
              )}

              {/* Auto-generated message */}
              <TextAreaField
                label="Message"
                rows={3}
                value={form.message}
                disabled
                readOnly
              />

              {/* Dates */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Start Date */}
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">
                    Start Date <span className="text-red-500">*</span>
                  </label>
                  {!editing ? (
                    <>
                      <div className={`flex items-center bg-white rounded-lg px-3 border ${dateErrors.startDate ? 'border-red-400' : 'border-gray-300'} focus-within:ring-2 focus-within:ring-blue-400 transition`}>
                        <input
                          type="date"
                          className="w-full py-2.5 text-sm text-gray-800 outline-none border-0 bg-transparent"
                          value={form.startDate}
                          min={todayIso()}
                          onChange={(e) => {
                            update('startDate', e.target.value);
                            setDateErrors((prev) => ({ ...prev, startDate: undefined }));
                          }}
                        />
                      </div>
                      {dateErrors.startDate ? (
                        <p className="text-xs text-red-600 mt-1">{dateErrors.startDate}</p>
                      ) : (
                        <p className="text-xs text-blue-600 mt-1 flex items-center gap-1">
                          <svg xmlns="http://www.w3.org/2000/svg" className="w-3 h-3 flex-shrink-0" viewBox="0 0 24 24" fill="currentColor">
                            <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-6h2v6zm0-8h-2V7h2v2z" />
                          </svg>
                          Filing window can be open for a maximum of {MAX_CREATE_DAYS} days.
                        </p>
                      )}
                    </>
                  ) : (
                    <>
                      <div className="w-full bg-gray-100 rounded-lg px-3 py-2.5 text-gray-700 border border-gray-200 text-sm cursor-not-allowed">
                        {formatDate(form.startDate)}
                      </div>
                      <p className="text-xs text-gray-400 mt-1">Start date is locked after creation</p>
                    </>
                  )}
                </div>

                {/* End Date */}
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">
                    End Date <span className="text-red-500">*</span>
                  </label>
                  <div className={`flex items-center bg-white rounded-lg px-3 border ${dateErrors.endDate ? 'border-red-400' : 'border-gray-300'} focus-within:ring-2 focus-within:ring-blue-400 transition`}>
                    <input
                      type="date"
                      className="w-full py-2.5 text-sm text-gray-800 outline-none border-0 bg-transparent"
                      value={form.endDate}
                      min={editing ? editing.endDate : (form.startDate || todayIso())}
                      max={editing ? editMaxEndDate : createMaxEndDate}
                      onChange={(e) => {
                        update('endDate', e.target.value);
                        setDateErrors((prev) => ({ ...prev, endDate: undefined }));
                      }}
                    />
                  </div>
                  {dateErrors.endDate ? (
                    <p className="text-xs text-red-600 mt-1">{dateErrors.endDate}</p>
                  ) : editing ? (
                    <p className="text-xs text-blue-600 mt-1 flex items-center gap-1">
                      <svg xmlns="http://www.w3.org/2000/svg" className="w-3 h-3 flex-shrink-0" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-6h2v6zm0-8h-2V7h2v2z" />
                      </svg>
                      You can extend the closing date by up to {MAX_EXTEND_DAYS} days from the original end date ({formatDate(editing.endDate)}).
                    </p>
                  ) : (
                    <p className="text-xs text-gray-400 mt-1">Must be within {MAX_CREATE_DAYS} days of the start date.</p>
                  )}
                </div>
              </div>

              {/* Active toggle */}
              <label className="flex items-center gap-2 text-sm text-gray-700">
                <input
                  type="checkbox"
                  checked={form.active}
                  onChange={(e) => update('active', e.target.checked)}
                  className="w-4 h-4 accent-blue-600"
                />
                Activate this filing window
              </label>
            </form>

            <div className="flex justify-end gap-3 px-6 py-4 border-t border-gray-200">
              <Button variant="secondary" onClick={() => setModalOpen(false)} disabled={isSaving}>
                Cancel
              </Button>
              <Button onClick={handleSubmit} isLoading={isSaving}>
                {editing ? 'Save Changes' : 'Create Filing Window'}
              </Button>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete this filing window?"
        message={`This will permanently remove the "${deleteTarget?.session ?? ''}" filing window for ${deleteTarget?.officeName ?? 'this office'}. Employees will no longer see this notification.`}
        confirmLabel="Delete"
        variant="danger"
        isLoading={isDeleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </AppLayout>
  );
}
