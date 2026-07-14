import { useEffect, useState } from 'react';
import { AppLayout } from '@/components/AppLayout';
import { useAuth } from '@/context/AuthContext';
import { employeeMeApi } from '@/api/employee';
import type { EmployeeResponse } from '@/types/employee';
import { FullPageSpinner } from '@/components/Spinner';
import { getErrorMessage } from '@/utils/getErrorMessage';

export function ProfilePage() {
  const { user, role } = useAuth();
  const [empDetails, setEmpDetails] = useState<EmployeeResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isAuthority = role === 'ROLE_AUTHORITY';
  const isHod = role === 'ROLE_HOD';

  useEffect(() => {
    if (!isAuthority) {
      setIsLoading(true);
      employeeMeApi.getMe()
        .then(data => setEmpDetails(data))
        .catch(err => setError(getErrorMessage(err, 'Failed to load profile details')))
        .finally(() => setIsLoading(false));
    }
  }, [isAuthority]);

  const displayName = user?.name ?? user?.username ?? 'User';
  const initials = displayName
    .split(' ')
    .map((p: string) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  const designation = isAuthority 
    ? 'Authority' 
    : empDetails?.presentPostHeld ?? 'Employee';

  if (isLoading) {
    return <FullPageSpinner />;
  }

  return (
    <AppLayout>
      <div className="p-4 lg:p-6 max-w-6xl mx-auto">
        <div className="mb-5">
          <h1 className="text-xl font-bold text-gray-900">My Profile</h1>
          <p className="text-sm text-gray-500">View your account and service information.</p>
        </div>

        {error && (
          <div className="mb-6 bg-red-50 border-l-4 border-red-500 p-4 rounded-md">
            <p className="text-sm text-red-700">{error}</p>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-[280px_1fr] gap-5">

          {/* Left panel */}
          <div className="space-y-4">
            {/* Avatar card */}
            <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6 flex flex-col items-center text-center">
              <div className="w-20 h-20 rounded-full bg-blue-600 flex items-center justify-center text-white text-2xl font-bold mb-3">
                {initials}
              </div>
              <p className="text-base font-bold text-gray-900">{displayName}</p>
              <p className="text-xs text-gray-500 uppercase tracking-wide font-semibold mt-1">
                {designation}
              </p>
              <span className={`mt-2 text-xs font-bold uppercase tracking-wide px-3 py-1 rounded-full ${
                isAuthority ? 'bg-red-100 text-red-700' :
                isHod ? 'bg-blue-100 text-blue-700' : 'bg-green-100 text-green-700'
              }`}>
                {isAuthority ? 'AUTHORITY' : isHod ? 'HOD' : 'EMPLOYEE'}
              </span>
            </div>
          </div>

          {/* Right panel */}
          <div className="space-y-4">
            {/* Personal Information */}
            <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
              <div className="border-l-4 border-l-blue-600 bg-blue-50 px-5 py-3">
                <h2 className="text-sm font-bold text-blue-800 uppercase tracking-wide">Personal Information</h2>
              </div>
              <div className="p-5 grid grid-cols-1 md:grid-cols-2 gap-5">
                <ProfileField label="Full Name" value={displayName} />
                <ProfileField label="Username" value={user?.username ?? undefined} />
                {!isAuthority && (
                  <>
                    <ProfileField label="Email Address" value={empDetails?.email} />
                    <ProfileField label="Employee ID" value={empDetails?.id ? `EMP${empDetails.id}` : undefined} />
                  </>
                )}
              </div>
            </div>

            {/* Service Information */}
            {!isAuthority && empDetails && (
              <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
                <div className="border-l-4 border-l-blue-600 bg-blue-50 px-5 py-3">
                  <h2 className="text-sm font-bold text-blue-800 uppercase tracking-wide">Service Information</h2>
                </div>
                <div className="p-5 grid grid-cols-1 md:grid-cols-2 gap-5">
                  <ProfileField label="Government Department" value={empDetails.departmentName} />
                  <ProfileField label="Service Cadre" value={empDetails.service} />
                  <ProfileField label="Designation" value={empDetails.presentPostHeld} />
                  <ProfileField label="Place of Posting" value={empDetails.placeOfPosting} />
                  <ProfileField label="Office" value={empDetails.officeName} />
                  <ProfileField label="Length of Service" value={empDetails.lengthOfService} />
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </AppLayout>
  );
}

// Helper component
function ProfileField({ label, value }: { label: string; value?: string | null }) {
  return (
    <div>
      <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-1">{label}</p>
      <p className="text-sm font-semibold text-gray-800">{value || '—'}</p>
    </div>
  );
}
