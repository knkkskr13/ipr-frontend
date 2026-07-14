import { useEffect, useState, useMemo } from 'react';
import type { FormEvent } from 'react';
import { AppLayout } from '@/components/AppLayout';
import { Button } from '@/components/Button';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { EmptyState } from '@/components/EmptyState';
import { SkeletonRow } from '@/components/Skeleton';
import { TextField } from '@/components/FormFields';
import { useToast } from '@/context/ToastContext';
import { authorityDepartmentApi } from '@/api/authority';
import type { DepartmentRequest, DepartmentResponse } from '@/types/department';
import { getErrorMessage } from '@/utils/getErrorMessage';

type FormState = DepartmentRequest;

function makeEmptyForm(): FormState {
  return { name: '' };
}

export function AuthorityDepartmentsPage() {
  const { showToast } = useToast();

  const [departments, setDepartments] = useState<DepartmentResponse[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<DepartmentResponse | null>(null);
  const [form, setForm] = useState<FormState>(makeEmptyForm());
  const [formErrors, setFormErrors] = useState<Partial<Record<keyof FormState, string>>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<DepartmentResponse | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    loadDepartments();
  }, []);

  function loadDepartments() {
    setIsLoading(true);
    setError(null);
    authorityDepartmentApi
      .getAll()
      .then(setDepartments)
      .catch((err) => setError(getErrorMessage(err, 'Could not load departments.')))
      .finally(() => setIsLoading(false));
  }

  const filtered = useMemo(() => {
    const sorted = [...departments].sort((a, b) => a.id - b.id);
    if (!search.trim()) return sorted;
    const q = search.trim().toLowerCase();
    return sorted.filter((d) => d.name.toLowerCase().includes(q));
  }, [departments, search]);

  function openAddModal() {
    setEditing(null);
    setForm(makeEmptyForm());
    setFormErrors({});
    setSubmitError(null);
    setModalOpen(true);
  }

  function openEditModal(dept: DepartmentResponse) {
    setEditing(dept);
    setForm({ name: dept.name });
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
      next.name = 'Department name must be at least 2 characters.';
    }
    setFormErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitError(null);
    if (!validate()) return;

    setIsSaving(true);
    const payload: DepartmentRequest = {
      name: form.name.trim(),
    };

    try {
      if (editing) {
        const updated = await authorityDepartmentApi.update(editing.id, payload);
        setDepartments((prev) => prev.map((d) => (d.id === updated.id ? updated : d)));
        showToast('Department updated.', 'success');
      } else {
        const created = await authorityDepartmentApi.add(payload);
        setDepartments((prev) => [...prev, created]);
        showToast('Department added.', 'success');
      }
      setModalOpen(false);
    } catch (err) {
      setSubmitError(getErrorMessage(err, 'Could not save this department.'));
    } finally {
      setIsSaving(false);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      await authorityDepartmentApi.delete(deleteTarget.id);
      setDepartments((prev) => prev.filter((d) => d.id !== deleteTarget.id));
      showToast('Department removed.', 'success');
      setDeleteTarget(null);
    } catch (err) {
      showToast(getErrorMessage(err, 'Could not remove this department.'), 'error');
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <AppLayout>
      <div className="p-4 lg:p-6 max-w-5xl mx-auto">
        <div className="flex items-center justify-between flex-wrap gap-3 mb-5">
          <div>
            <h1 className="text-xl font-bold text-gray-900">Departments</h1>
            <p className="text-sm text-gray-500">
              Manage departments across the system.
            </p>
          </div>
          <Button onClick={openAddModal} icon={
            <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
            </svg>
          }>
            Add Department
          </Button>
        </div>

        {error && (
          <div className="mb-5 bg-red-50 border border-red-300 text-red-700 text-sm rounded-lg px-4 py-3">
            {error}
          </div>
        )}

        <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-5">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search departments..."
            className="w-full sm:w-80 bg-gray-50 border border-gray-300 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-400 mb-4"
          />

          {isLoading ? (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left border-b border-gray-200">
                    <th className="pb-3 pr-6 text-xs font-bold text-gray-400 uppercase tracking-wide">ID</th>
                    <th className="pb-3 pr-6 text-xs font-bold text-gray-400 uppercase tracking-wide">Name</th>
                    <th className="pb-3 text-xs font-bold text-gray-400 uppercase tracking-wide">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  <SkeletonRow cols={3} />
                  <SkeletonRow cols={3} />
                  <SkeletonRow cols={3} />
                </tbody>
              </table>
            </div>
          ) : filtered.length === 0 ? (
            <EmptyState
              title={departments.length === 0 ? 'No departments yet.' : 'No departments match your search.'}
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left border-b border-gray-200">
                    <th className="pb-3 pr-6 text-xs font-bold text-gray-400 uppercase tracking-wide">ID</th>
                    <th className="pb-3 pr-6 text-xs font-bold text-gray-400 uppercase tracking-wide">Name</th>
                    <th className="pb-3 text-xs font-bold text-gray-400 uppercase tracking-wide w-32">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((dept) => (
                    <tr key={dept.id} className="border-b border-gray-100 last:border-0">
                      <td className="py-3 pr-6 text-gray-500">{dept.id}</td>
                      <td className="py-3 pr-6 font-semibold text-gray-800">{dept.name}</td>
                      <td className="py-3">
                        <div className="flex items-center gap-2">
                          <Button size="sm" variant="outline" onClick={() => openEditModal(dept)}>
                            Edit
                          </Button>
                          <Button size="sm" variant="danger" onClick={() => setDeleteTarget(dept)}>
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
                {editing ? 'Edit Department' : 'Add Department'}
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
                  label="Department Name"
                  required
                  value={form.name}
                  onChange={(e) => update('name', e.target.value)}
                  error={formErrors.name}
                  placeholder="e.g. Health and Family Welfare"
                />
              </div>
            </form>

            <div className="flex justify-end gap-3 px-6 py-4 border-t border-gray-200">
              <Button variant="secondary" onClick={() => setModalOpen(false)} disabled={isSaving}>
                Cancel
              </Button>
              <Button onClick={handleSubmit} isLoading={isSaving}>
                {editing ? 'Save Changes' : 'Add Department'}
              </Button>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Remove this department?"
        message={`This will permanently delete the "${deleteTarget?.name ?? ''}" department. This may fail if it is currently in use.`}
        confirmLabel="Delete"
        variant="danger"
        isLoading={isDeleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </AppLayout>
  );
}
