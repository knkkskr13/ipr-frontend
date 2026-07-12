import { AppLayout } from '@/components/AppLayout';
import { useAuth } from '@/context/AuthContext';

export function ProfilePage() {
  const { user, role, username, viewMode } = useAuth();

  // THE FIX: Only show HOD layout if they are an HOD *AND* in Admin view
  const isHodAdminView = role === 'HOD' && viewMode === 'ADMIN';
  
  // We can safely cast user now because we added all employee fields to the backend payload
  const profileData = user as any; 

  const displayName = profileData?.name ?? username ?? 'User';

  const initials = displayName
    .split(' ')
    .map((p: string) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  return (
    <AppLayout>
      <div className="p-4 lg:p-6 max-w-6xl mx-auto">
        <div className="mb-5">
          <h1 className="text-xl font-bold text-gray-900">My Profile</h1>
          <p className="text-sm text-gray-500">View your account and service information.</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[280px_1fr] gap-5">

          {/* Left panel (Avatar Card) */}
          <div className="space-y-4">
            <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6 flex flex-col items-center text-center">
              <div className="w-20 h-20 rounded-full bg-blue-600 flex items-center justify-center text-white text-2xl font-bold mb-3">
                {initials}
              </div>
              <p className="text-base font-bold text-gray-900">{displayName}</p>
              <p className="text-xs text-gray-500 uppercase tracking-wide font-semibold mt-1">
                {isHodAdminView ? `Head of Department` : profileData?.presentPostHeld ?? 'Employee'}
              </p>
              <span className={`mt-2 text-xs font-bold uppercase tracking-wide px-3 py-1 rounded-full ${
                isHodAdminView ? 'bg-blue-100 text-blue-700' : 'bg-green-100 text-green-700'
              }`}>
                {isHodAdminView ? 'HOD' : 'EMPLOYEE'}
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
                <ProfileField label="Email Address" value={profileData?.email} />
                <ProfileField label="Username" value={username ?? undefined} />
                {isHodAdminView ? (
                  <ProfileField label="HOD ID" value={profileData?.hodId ? `HOD${profileData.hodId}` : undefined} />
                ) : (
                  <ProfileField label="Employee ID" value={profileData?.employeeId ? `EMP${profileData.employeeId}` : undefined} />
                )}
              </div>
            </div>

            {/* HOD: Office Information (Only in Admin View) */}
            {isHodAdminView && (
              <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
                <div className="border-l-4 border-l-blue-600 bg-blue-50 px-5 py-3">
                  <h2 className="text-sm font-bold text-blue-800 uppercase tracking-wide">Office Information</h2>
                </div>
                <div className="p-5 grid grid-cols-1 md:grid-cols-2 gap-5">
                  <ProfileField label="Government Department" value={profileData?.departmentName} />
                  <ProfileField label="Designation" value="Head of Department" />
                </div>
              </div>
            )}

            {/* Employee: Service Information (In Employee View OR HOD Personal View) */}
            {!isHodAdminView && (
              <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
                <div className="border-l-4 border-l-blue-600 bg-blue-50 px-5 py-3">
                  <h2 className="text-sm font-bold text-blue-800 uppercase tracking-wide">Service Information</h2>
                </div>
                <div className="p-5 grid grid-cols-1 md:grid-cols-2 gap-5">
                  <ProfileField label="Government Department" value={profileData?.department || profileData?.departmentName} />
                  <ProfileField label="Service Cadre" value={profileData?.service} />
                  <ProfileField label="Designation" value={profileData?.presentPostHeld} />
                  <ProfileField label="Place of Posting" value={profileData?.placeOfPosting} />
                  <ProfileField label="Office" value={profileData?.officeName} />
                  <ProfileField label="Length of Service" value={profileData?.lengthOfService} />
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