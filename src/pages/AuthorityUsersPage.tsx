import { useEffect, useState, useMemo } from 'react';
import type { FormEvent } from 'react';
import { AppLayout } from '@/components/AppLayout';
import { Button } from '@/components/Button';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { EmptyState } from '@/components/EmptyState';
import { SkeletonRow } from '@/components/Skeleton';
import { TextField, SelectField } from '@/components/FormFields';
import { useToast } from '@/context/ToastContext';
import { authorityDepartmentApi, authorityEmployeeApi, authorityUserApi } from '@/api/authority';
import type { DepartmentResponse } from '@/types/department';
import type { EmployeeResponse } from '@/types/employee';
import type { UserCredentialRequest, UserUpdateRequest, UserResponse } from '@/types/user';
import type { UserRole } from '@/types/auth';
import { getErrorMessage } from '@/utils/getErrorMessage';

type FormState = {
  username: string;
  password: string;
  role: UserRole;
};

function makeEmptyForm(): FormState {
  return {
    username: '',
    password: '',
    role: 'ROLE_EMPLOYEE',
  };
}

interface CombinedRow {
  employee: EmployeeResponse;
  user: UserResponse | null;
}

export function AuthorityUsersPage() {
  const { showToast } = useToast();

  const [departments, setDepartments] = useState<DepartmentResponse[]>([]);
  const [employees, setEmployees] = useState<EmployeeResponse[]>([]);
  const [users, setUsers] = useState<UserResponse[]>([]);
  
  const [selectedDeptId, setSelectedDeptId] = useState<string>('');
  
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [activeEmployee, setActiveEmployee] = useState<EmployeeResponse | null>(null);
  const [editingUser, setEditingUser] = useState<UserResponse | null>(null);
  const [form, setForm] = useState<FormState>(makeEmptyForm());
  const [formErrors, setFormErrors] = useState<Partial<Record<keyof FormState, string>>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<UserResponse | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  function loadData() {
    setIsLoading(true);
    setError(null);
    Promise.all([
      authorityDepartmentApi.getAll(),
      authorityEmployeeApi.getAll(),
      authorityUserApi.getAll()
    ])
      .then(([d, e, u]) => {
        setDepartments(d);
        setEmployees(e);
        setUsers(u);
      })
      .catch((err) => setError(getErrorMessage(err, 'Could not load system data.')))
      .finally(() => setIsLoading(false));
  }

  // Generate combined rows for the selected department
  const combinedRows = useMemo(() => {
    if (!selectedDeptId) return [];
    const deptId = Number(selectedDeptId);
    
    // Get all employees in this department
    const deptEmployees = employees.filter(e => e.departmentId === deptId);
    
    // Map to combined row
    const rows: CombinedRow[] = deptEmployees.map(emp => {
      const user = users.find(u => u.employeeId === emp.id) || null;
      return { employee: emp, user };
    });
    
    // Sort: HOD first, then alphabetically by name
    return rows.sort((a, b) => {
      const aIsHod = a.user?.role === 'ROLE_HOD';
      const bIsHod = b.user?.role === 'ROLE_HOD';
      if (aIsHod && !bIsHod) return -1;
      if (!aIsHod && bIsHod) return 1;
      return a.employee.name.localeCompare(b.employee.name);
    });
  }, [selectedDeptId, employees, users]);

  function openCreateModal(emp: EmployeeResponse) {
    setActiveEmployee(emp);
    setEditingUser(null);
    setForm(makeEmptyForm());
    setFormErrors({});
    setSubmitError(null);
    setModalOpen(true);
  }

  function openEditModal(emp: EmployeeResponse, u: UserResponse) {
    setActiveEmployee(emp);
    setEditingUser(u);
    setForm({
      username: u.username,
      password: '',
      role: u.role,
    });
    setFormErrors({});
    setSubmitError(null);
    setModalOpen(true);
  }

  function update<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function validate(): boolean {
    const next: Partial<Record<keyof FormState, string>> = {};
    if (!form.username.trim()) next.username = 'Username is required.';
    
    if (!editingUser && !form.password) {
      next.password = 'Password is required.';
    }
    
    setFormErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitError(null);
    if (!validate() || !activeEmployee) return;

    setIsSaving(true);
    try {
      if (editingUser) {
        const payload: UserUpdateRequest = {
          username: form.username.trim(),
          role: form.role,
        };
        if (form.password) payload.password = form.password;
        
        const updated = await authorityUserApi.update(editingUser.id, payload);
        setUsers((prev) => prev.map((u) => u.id === updated.id ? updated : u));
        showToast('Login credentials updated successfully.', 'success');
      } else {
        const payload: UserCredentialRequest = {
          username: form.username.trim(),
          password: form.password,
          role: form.role,
          employeeId: activeEmployee.id,
        };
        const created = await authorityUserApi.create(payload);
        setUsers((prev) => [...prev, created]);
        showToast('Login credentials created successfully.', 'success');
      }
      setModalOpen(false);
    } catch (err) {
      setSubmitError(getErrorMessage(err, 'Could not save credentials.'));
    } finally {
      setIsSaving(false);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      await authorityUserApi.delete(deleteTarget.id);
      setUsers((prev) => prev.filter((u) => u.id !== deleteTarget.id));
      showToast('Login access revoked.', 'success');
      setDeleteTarget(null);
    } catch (err) {
      showToast(getErrorMessage(err, 'Could not revoke login access.'), 'error');
    } finally {
      setIsDeleting(false);
    }
  }

  const deptOptions = departments.map(d => ({ value: String(d.id), label: d.name }));
  const roleOptions = [
    { value: 'ROLE_EMPLOYEE', label: 'Employee' },
    { value: 'ROLE_HOD', label: 'HOD' }
  ];

  return (
    <AppLayout>
      <div className="p-4 lg:p-6 max-w-6xl mx-auto">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="text-xl font-bold text-gray-900">User Credentials</h1>
            <p className="text-sm text-gray-500">
              Select a department to manage system logins for its employees.
            </p>
          </div>
          <div className="w-full md:w-72">
            <SelectField
              label=""
              value={selectedDeptId}
              onChange={(e) => setSelectedDeptId(e.target.value)}
              options={deptOptions}
              placeholder="— Select a Department —"
            />
          </div>
        </div>

        {error && (
          <div className="mb-5 bg-red-50 border border-red-300 text-red-700 text-sm rounded-lg px-4 py-3">
            {error}
          </div>
        )}

        <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-5">
          {isLoading ? (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left border-b border-gray-200">
                    <th className="pb-3 pr-6 text-xs font-bold text-gray-400 uppercase tracking-wide">Employee Name</th>
                    <th className="pb-3 pr-6 text-xs font-bold text-gray-400 uppercase tracking-wide">Office Name</th>
                    <th className="pb-3 pr-6 text-xs font-bold text-gray-400 uppercase tracking-wide">Username</th>
                    <th className="pb-3 pr-6 text-xs font-bold text-gray-400 uppercase tracking-wide">Role</th>
                    <th className="pb-3 text-xs font-bold text-gray-400 uppercase tracking-wide">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  <SkeletonRow cols={5} />
                  <SkeletonRow cols={5} />
                  <SkeletonRow cols={5} />
                </tbody>
              </table>
            </div>
          ) : !selectedDeptId ? (
            <EmptyState
              title="No Department Selected"
              description="Please select a department from the dropdown above to manage credentials."
            />
          ) : combinedRows.length === 0 ? (
            <EmptyState
              title="No Employees Found"
              description="This department currently has no employees registered."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left border-b border-gray-200">
                    <th className="pb-3 pr-6 text-xs font-bold text-gray-400 uppercase tracking-wide">Employee Name</th>
                    <th className="pb-3 pr-6 text-xs font-bold text-gray-400 uppercase tracking-wide">Office Name</th>
                    <th className="pb-3 pr-6 text-xs font-bold text-gray-400 uppercase tracking-wide">Username</th>
                    <th className="pb-3 pr-6 text-xs font-bold text-gray-400 uppercase tracking-wide">Role</th>
                    <th className="pb-3 text-xs font-bold text-gray-400 uppercase tracking-wide">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {combinedRows.map(({ employee, user }) => (
                    <tr key={employee.id} className="border-b border-gray-100 last:border-0 hover:bg-gray-50 transition-colors">
                      <td className="py-3 pr-6">
                        <div className="font-semibold text-gray-900">{employee.name}</div>
                        <div className="text-xs text-gray-500">{employee.email}</div>
                      </td>
                      <td className="py-3 pr-6 text-gray-600">{employee.officeName}</td>
                      <td className="py-3 pr-6 text-gray-800 font-medium">
                        {user ? user.username : <span className="text-gray-400">—</span>}
                      </td>
                      <td className="py-3 pr-6">
                        {user ? (
                          <span className={`inline-block text-xs font-bold uppercase tracking-wide px-2 py-0.5 rounded-full ${
                            user.role === 'ROLE_HOD' ? 'bg-blue-100 text-blue-700' : 'bg-green-100 text-green-700'
                          }`}>
                            {user.role.replace('ROLE_', '')}
                          </span>
                        ) : (
                          <span className="inline-block text-xs font-bold uppercase tracking-wide px-2 py-0.5 rounded-full bg-gray-100 text-gray-500">
                            NONE
                          </span>
                        )}
                      </td>
                      <td className="py-3">
                        <div className="flex gap-2">
                          {user ? (
                            <>
                              <Button size="sm" variant="outline" onClick={() => openEditModal(employee, user)}>
                                Edit
                              </Button>
                              <Button size="sm" variant="danger" onClick={() => setDeleteTarget(user)}>
                                Delete
                              </Button>
                            </>
                          ) : (
                            <Button size="sm" variant="primary" onClick={() => openCreateModal(employee)}>
                              Create
                            </Button>
                          )}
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

      {modalOpen && activeEmployee && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/40 px-4 py-8 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md my-auto">
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
              <h3 className="text-lg font-bold text-gray-900">{editingUser ? 'Edit Credentials' : 'Create Credentials'}</h3>
              <button onClick={() => setModalOpen(false)} className="text-gray-400 hover:text-gray-600">
                <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <form onSubmit={handleSubmit} className="px-6 py-5 max-h-[70vh] overflow-y-auto space-y-4">
              {submitError && (
                <div className="bg-red-50 border border-red-300 text-red-700 text-sm rounded-lg px-3 py-2.5">
                  {submitError}
                </div>
              )}
              
              <div className="bg-blue-50 border-l-4 border-blue-500 p-3 rounded text-sm text-blue-800 mb-2">
                <p><strong>Note:</strong> To make an employee a HOD, select <strong>ROLE_HOD</strong>.</p>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">Employee</label>
                <div className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-gray-50 text-gray-700 sm:text-sm font-medium">
                  {activeEmployee.name} ({activeEmployee.email})
                </div>
              </div>

              <TextField
                label="Username"
                required
                value={form.username}
                onChange={(e) => update('username', e.target.value)}
                error={formErrors.username}
                placeholder="e.g. emp1"
              />

              <TextField
                label={editingUser ? "Password (leave blank to keep current)" : "Password (Plain Text)"}
                required={!editingUser}
                value={form.password}
                onChange={(e) => update('password', e.target.value)}
                error={formErrors.password}
                placeholder={editingUser ? "Enter new password" : "Initial password"}
              />

              <SelectField
                label="Role"
                required
                value={form.role}
                onChange={(e) => update('role', e.target.value as UserRole)}
                options={roleOptions}
              />
            </form>

            <div className="flex justify-end gap-3 px-6 py-4 border-t border-gray-200">
              <Button variant="secondary" onClick={() => setModalOpen(false)} disabled={isSaving}>
                Cancel
              </Button>
              <Button onClick={handleSubmit} isLoading={isSaving}>
                {editingUser ? 'Save Changes' : 'Create Credentials'}
              </Button>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Revoke Login Access?"
        message="This will revoke login access. The employee record will remain."
        confirmLabel="Delete"
        variant="danger"
        isLoading={isDeleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </AppLayout>
  );
}
