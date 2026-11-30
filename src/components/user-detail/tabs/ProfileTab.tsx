import React from "react";
import Badge from "../../ui/badge/Badge";

interface Advisor {
  id: number;
  name: string;
  email: string;
  mobile: string;
  age: number;
  experienceInYears: number;
  description: string;
  photo: string;
  attachment1: string;
  attachment2: string;
}

interface RelationshipManager {
  id: number;
  name: string;
  email: string;
  mobileNumber: string;
  description: string;
  type: string;
  photo: string | null;
}

interface UserDetails {
  dob: string;
  gender?: string;
  city?: string;
  state?: string;
  country?: string;
  address: {
    addressLine1: string;
    addressLine2?: string;
  };
  pincode: string;
  panStatus: string;
  total_investment: number;
  current_balance?: number;
  fromApp?: string;
}

interface ProfileTabProps {
  userDetails: UserDetails;
  advisor?: Advisor | null;
  relationshipManager?: RelationshipManager | null;
  formatCurrency: (value: number) => string;
  handleShowAdvisorModal: () => void;
  handleShowRMModal: () => void;
}

export default function ProfileTab({
  userDetails,
  advisor,
  relationshipManager,
  formatCurrency,
  handleShowAdvisorModal,
  handleShowRMModal,
}: ProfileTabProps) {
  return (
    <div className="p-4 sm:p-6 space-y-6">
      {/* Basic Information */}
      <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-900/60 p-5 sm:p-6">
        <h3 className="text-base font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-gray-900" />
          Basic Information
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-gray-500 dark:text-gray-400">
              Date of Birth
            </p>
            <p className="font-medium text-gray-900 dark:text-gray-100 mt-1">
              {userDetails.dob ? new Date(userDetails.dob).toLocaleDateString() : "—"}
            </p>
          </div>
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-gray-500 dark:text-gray-400">
              KYC / PAN Status
            </p>
            <div className="mt-1">
              <Badge>{userDetails.panStatus || "Pending"}</Badge>
            </div>
          </div>
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-gray-500 dark:text-gray-400">
              Total Investment
            </p>
            <p className="font-semibold text-gray-900 dark:text-gray-100 mt-1">
              {formatCurrency(userDetails.total_investment || 0)}
            </p>
          </div>
          {userDetails.gender && (
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-gray-500 dark:text-gray-400">
                Gender
              </p>
              <p className="font-medium text-gray-900 dark:text-gray-100 mt-1 capitalize">
                {userDetails.gender}
              </p>
            </div>
          )}
          {userDetails.fromApp && (
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-gray-500 dark:text-gray-400">
                App Platform
              </p>
              <p className="font-medium text-gray-900 dark:text-gray-100 mt-1 capitalize">
                {userDetails.fromApp}
              </p>
            </div>
          )}
          <div className="md:col-span-2 lg:col-span-3">
            <p className="text-xs font-medium uppercase tracking-wider text-gray-500 dark:text-gray-400">
              Registered Address
            </p>
            <p className="font-medium text-gray-900 dark:text-gray-100 mt-1">
              {[
                userDetails.address?.addressLine1,
                userDetails.address?.addressLine2,
                userDetails.city,
                userDetails.state,
                userDetails.pincode,
                userDetails.country,
              ]
                .filter(Boolean)
                .join(", ") || "—"}
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Advisor Details */}
        <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 sm:p-6">
          <div className="flex justify-between items-center mb-4 pb-3 border-b border-gray-100 dark:border-gray-800">
            <h3 className="text-base font-semibold text-gray-900 dark:text-white">
              Advisor Details
            </h3>
            {advisor && (
              <button
                onClick={handleShowAdvisorModal}
                className="text-gray-900 dark:text-gray-100 hover:text-gray-900 dark:hover:text-white text-xs font-semibold"
              >
                Change Advisor
              </button>
            )}
          </div>

          {advisor ? (
            <div className="space-y-4">
              <div className="flex items-center gap-4">
                {advisor.photo ? (
                  <img
                    src={advisor.photo}
                    alt={advisor.name}
                    className="w-16 h-16 rounded-2xl object-cover border border-gray-200 dark:border-gray-700"
                  />
                ) : (
                  <div className="w-16 h-16 rounded-2xl bg-gray-900 flex items-center justify-center text-white text-xl font-bold">
                    {advisor.name.charAt(0).toUpperCase()}
                  </div>
                )}
                <div>
                  <p className="font-semibold text-base text-gray-900 dark:text-white">
                    {advisor.name}
                  </p>
                  <p className="text-gray-500 dark:text-gray-400 text-xs mt-0.5 line-clamp-2">
                    {advisor.description}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-sm pt-2">
                <div>
                  <p className="text-xs text-gray-400 dark:text-gray-500">Email</p>
                  <p className="font-medium text-gray-900 dark:text-gray-100 break-all">
                    {advisor.email}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-gray-400 dark:text-gray-500">Mobile</p>
                  <p className="font-medium text-gray-900 dark:text-gray-100">
                    {advisor.mobile}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-gray-400 dark:text-gray-500">Age</p>
                  <p className="font-medium text-gray-900 dark:text-gray-100">
                    {advisor.age} years
                  </p>
                </div>
                <div>
                  <p className="text-xs text-gray-400 dark:text-gray-500">Experience</p>
                  <p className="font-medium text-gray-900 dark:text-gray-100">
                    {advisor.experienceInYears} years
                  </p>
                </div>
              </div>

              {(advisor.attachment1 || advisor.attachment2) && (
                <div className="pt-3 border-t border-gray-100 dark:border-gray-800">
                  <p className="text-xs text-gray-400 dark:text-gray-500 mb-2">
                    Certificates
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {advisor.attachment1 && (
                      <a
                        href={advisor.attachment1}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center px-3 py-1.5 rounded-lg bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 text-xs font-medium transition-colors"
                      >
                        Certificate 1
                      </a>
                    )}
                    {advisor.attachment2 && (
                      <a
                        href={advisor.attachment2}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center px-3 py-1.5 rounded-lg bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 text-xs font-medium transition-colors"
                      >
                        Certificate 2
                      </a>
                    )}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="text-center py-8">
              <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
                No advisor assigned yet
              </p>
              <button
                onClick={handleShowAdvisorModal}
                className="bg-gray-900 text-white dark:bg-white dark:text-gray-900 px-5 py-2 rounded-xl text-sm font-medium hover:bg-black transition-colors"
              >
                Add Advisor
              </button>
            </div>
          )}
        </div>

        {/* Relationship Manager Details */}
        <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 sm:p-6">
          <div className="flex justify-between items-center mb-4 pb-3 border-b border-gray-100 dark:border-gray-800">
            <h3 className="text-base font-semibold text-gray-900 dark:text-white">
              Relationship Manager
            </h3>
            {relationshipManager && (
              <button
                onClick={handleShowRMModal}
                className="text-gray-900 dark:text-gray-100 hover:text-gray-900 dark:hover:text-white text-xs font-semibold"
              >
                Change RM
              </button>
            )}
          </div>

          {relationshipManager ? (
            <div className="space-y-4">
              <div className="flex items-center gap-4">
                {relationshipManager.photo ? (
                  <img
                    src={relationshipManager.photo}
                    alt={relationshipManager.name}
                    className="w-16 h-16 rounded-2xl object-cover border border-gray-200 dark:border-gray-700"
                  />
                ) : (
                  <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-gray-900 to-sky-500 flex items-center justify-center text-white text-xl font-bold">
                    {relationshipManager.name.charAt(0).toUpperCase()}
                  </div>
                )}
                <div>
                  <p className="font-semibold text-base text-gray-900 dark:text-white">
                    {relationshipManager.name}
                  </p>
                  <p className="text-gray-500 dark:text-gray-400 text-xs mt-0.5 line-clamp-2">
                    {relationshipManager.description}
                  </p>
                  {relationshipManager.type && (
                    <div className="mt-1.5">
                      <Badge>{relationshipManager.type}</Badge>
                    </div>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-sm pt-2">
                <div>
                  <p className="text-xs text-gray-400 dark:text-gray-500">Email</p>
                  <p className="font-medium text-gray-900 dark:text-gray-100 break-all">
                    {relationshipManager.email}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-gray-400 dark:text-gray-500">Mobile</p>
                  <p className="font-medium text-gray-900 dark:text-gray-100">
                    {relationshipManager.mobileNumber}
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <div className="text-center py-8">
              <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
                No relationship manager assigned yet
              </p>
              <button
                onClick={handleShowRMModal}
                className="bg-gray-900 text-white dark:bg-white dark:text-gray-900 px-5 py-2 rounded-xl text-sm font-medium hover:bg-black transition-colors"
              >
                Add Relationship Manager
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
