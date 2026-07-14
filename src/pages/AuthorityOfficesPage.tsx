import { useEffect, useState, useMemo } from 'react';
import type { FormEvent } from 'react';
import { AppLayout } from '@/components/AppLayout';
import { Button } from '@/components/Button';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { EmptyState } from '@/components/EmptyState';
import { SkeletonRow } from '@/components/Skeleton';
import { TextField, SelectField } from '@/components/FormFields';
import { useToast } from '@/context/ToastContext';
import { authorityOfficeApi, authorityDepartmentApi } from '@/api/authority';
import type { OfficeRequest, OfficeResponse } from '@/types/office';
import type { DepartmentResponse } from '@/types/department';
import { getErrorMessage } from '@/utils/getErrorMessage';

type FormState = OfficeRequest;

function makeEmptyForm(): FormState {
  return { name: '', departmentId: 0 };
}

export function AuthorityOfficesPage() {
  const { showToast } = useToast();

  const [offices, setOffices] = useState<OfficeResponse[]>([]);
  const [departments, setDepartments] = useState<DepartmentResponse[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState('ALL');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<OfficeResponse | null>(null);
  const [form, setForm] = useState<FormState>(makeEmptyForm());
  const [formErrors, setFormErrors] = useState<Partial<Record<keyof FormState, string>>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<OfficeResponse | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  function loadData() {
    setIsLoading(true);
    setError(null);
    Promise.all([
      authorityOfficeApi.getAll(),
      authorityDepartmentApi.getAll()
    ])
      .then(([o, d]) => {
        setOffices(o);
        setDepartments(d);
      })
      .catch((err) => setError(getErrorMessage(err, 'Could not load data.')))
      .finally(() => setIsLoading(false));
  }

  const filtered = useMemo(() => {
    let sorted = [...offices].sort((a, b) => a.id - b.id);
    
    if (deptFilter !== 'ALL') {
      const did = Number(deptFilter);
      sorted = sorted.filter(o => o.departmentId === did);
    }
    
    if (!search.trim()) return sorted;
    const q = search.trim().toLowerCase();
    return sorted.filter((o) => o.name.toLowerCase().includes(q));
  }, [offices, search, deptFilter]);

  function openAddModal() {
    setEditing(null);
    setForm(makeEmptyForm());
    setFormErrors({});
    setSubmitError(null);
    setModalOpen(true);
  }

  function openEditModal(office: OfficeResponse) {
    setEditing(office);
    setForm({ name: office.name, departmentId: office.departmentId });
    setFormErrors({});
    setSubmitError(null);
    setModalOpen(true);
  }

  function update<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function validate(): boolean {
    const next: Partial<Record<keyof FormState, string>> = {};
    if (!form.name.trim() || form.name.trim().length < 2) {
      next.name = 'Office name must be at least 2 characters.';
    }
    if (!form.departmentId || form.departmentId === 0) {
      next.departmentId = 'Department is required.' as never;
    }
    setFormErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitError(null);
    if (!validate()) return;

    setIsSaving(true);
    const payload: OfficeRequest = {
      name: form.name.trim(),
      departmentId: Number(form.departmentId)
    };

    try {
      if (editing) {
        const updated = await authorityOfficeApi.update(editing.id, payload);
        // Find department name for UI
        const dept = departments.find(d => d.id === updated.departmentId);
        updated.departmentName = dept?.name ?? '';
        setOffices((prev) => prev.map((o) => (o.id === updated.id ? updated : o)));
        showToast('Office updated.', 'success');
      } else {
        const created = await authorityOfficeApi.add(payload);
        const dept = departments.find(d => d.id === created.departmentId);
        created.departmentName = dept?.name ?? '';
        setOffices((prev) => [...prev, created]);
        showToast('Office added.', 'success');
      }
      setModalOpen(false);
    } catch (err) {
      setSubmitError(getErrorMessage(err, 'Could not save this office.'));
    } finally {
      setIsSaving(false);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      await authorityOfficeApi.delete(deleteTarget.id);
      setOffices((prev) => prev.filter((o) => o.id !== deleteTarget.id));
      showToast('Office removed.', 'success');
      setDeleteTarget(null);
    } catch (err) {
      showToast(getErrorMessage(err, 'Could not remove this office.'), 'error');
    } finally {
      setIsDeleting(false);
    }
  }

  const deptOptions = departments.map(d => ({ value: String(d.id), label: d.name }));

  return (
    <AppLayout>
      <div className="p-4 lg:p-6 max-w-5xl mx-auto">
        <div className="flex items-center justify-between flex-wrap gap-3 mb-5">
          <div>
            <h1 className="text-xl font-bold text-gray-900">Offices</h1>
            <p className="text-sm text-gray-500">
              Manage offices within departments.
            </p>
          </div>
          <Button onClick={openAddModal} icon={
            <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
            </svg>
          }>
            Add Office
          </Button>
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
              placeholder="Search offices..."
              className="flex-1 max-w-sm bg-gray-50 border border-gray-300 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-400"
            />
            <select
              value={deptFilter}
              onChange={(e) => setDeptFilter(e.target.value)}
              className="w-full sm:w-64 bg-gray-50 border border-gray-300 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-400"
            >
              <option value="ALL">All Departments</option>
              {departments.map(d => (
                <option key={d.id} value={d.id}>{d.name}</option>
              ))}
            </select>
          </div>

          {isLoading ? (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left border-b border-gray-200">
                    <th className="pb-3 pr-6 text-xs font-bold text-gray-400 uppercase tracking-wide">ID</th>
                    <th className="pb-3 pr-6 text-xs font-bold text-gray-400 uppercase tracking-wide">Name</th>
                    <th className="pb-3 pr-6 text-xs font-bold text-gray-400 uppercase tracking-wide">Department</th>
                    <th className="pb-3 text-xs font-bold text-gray-400 uppercase tracking-wide">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  <SkeletonRow cols={4} />
                  <SkeletonRow cols={4} />
                  <SkeletonRow cols={4} />
                </tbody>
              </table>
            </div>
          ) : filtered.length === 0 ? (
            <EmptyState
              title={offices.length === 0 ? 'No offices yet.' : 'No offices match your search.'}
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left border-b border-gray-200">
                    <th className="pb-3 pr-6 text-xs font-bold text-gray-400 uppercase tracking-wide">ID</th>
                    <th className="pb-3 pr-6 text-xs font-bold text-gray-400 uppercase tracking-wide">Name</th>
                    <th className="pb-3 pr-6 text-xs font-bold text-gray-400 uppercase tracking-wide">Department</th>
                    <th className="pb-3 text-xs font-bold text-gray-400 uppercase tracking-wide w-32">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((office) => (
                    <tr key={office.id} className="border-b border-gray-100 last:border-0">
                      <td className="py-3 pr-6 text-gray-500">{office.id}</td>
                      <td className="py-3 pr-6 font-semibold text-gray-800">{office.name}</td>
                      <td className="py-3 pr-6 text-gray-600">{office.departmentName}</td>
                      <td className="py-3">
                        <div className="flex items-center gap-2">
                          <Button size="sm" variant="outline" onClick={() => openEditModal(office)}>
                            Edit
                          </Button>
                          <Button size="sm" variant="danger" onClick={() => setDeleteTarget(office)}>
                            Delete
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/40 px-4 py-8 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md my-auto">
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
              <h3 className="text-lg font-bold text-gray-900">
                {editing ? 'Edit Office' : 'Add Office'}
              </h3>
              <button
                onClick={() => setModalOpen(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <form onSubmit={handleSubmit} className="px-6 py-5">
              {submitError && (
                <div className="mb-4 bg-red-50 border border-red-300 text-red-700 text-sm rounded-lg px-3 py-2.5">
                  {submitError}
                </div>
              )}

              <div className="mb-4">
                <TextField
                  label="Office Name"
                  required
                  value={form.name}
                  onChange={(e) => update('name', e.target.value)}
                  error={formErrors.name}
                  placeholder="e.g. CMO West"
                />
              </div>

              <div className="mb-4">
                <SelectField
                  label="Department"
                  required
                  value={String(form.departmentId || '')}
                  onChange={(e) => update('departmentId', Number(e.target.value))}
                  error={formErrors.departmentId as string | undefined}
                  placeholder="— Select a department —"
                  options={deptOptions}
                />
              </div>
            </form>

            <div className="flex justify-end gap-3 px-6 py-4 border-t border-gray-200">
              <Button variant="secondary" onClick={() => setModalOpen(false)} disabled={isSaving}>
                Cancel
              </Button>
              <Button onClick={handleSubmit} isLoading={isSaving}>
                {editing ? 'Save Changes' : 'Add Office'}
              </Button>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Remove this office?"
        message={`This will permanently delete the "${deleteTarget?.name ?? ''}" office. This may fail if it is currently in use.`}
        confirmLabel="Delete"
        variant="danger"
        isLoading={isDeleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </AppLayout>
  );
}
