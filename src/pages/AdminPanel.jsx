import React from 'react';
import { Link } from 'react-router-dom';
import { AdminIcon, CenterIcon, ReferrerIcon, RadiologyIcon, PathologyIcon, ReceptionistIcon } from '../components/Icons';

export default function AdminPanel(){
  return (
    <div>
      <header className="bg-blue-600 text-white px-6 py-4 flex justify-between items-center">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center">
            <AdminIcon className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-xl font-semibold">Admin Panel</h1>
            <div className="text-sm opacity-90">Manage centers, referrers and tests</div>
          </div>
        </div>
        <div>
          <Link to="/" className="btn bg-white text-blue-600 mr-3">Dashboard</Link>
        </div>
      </header>

      <main className="p-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 max-w-[90vw] mx-auto">
          <Link to="/admin/centers" className="group block bg-white border rounded-lg p-4 shadow-sm hover:shadow-md transition-shadow">
            <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-blue-50 text-blue-600 rounded-full flex items-center justify-center group-hover:bg-blue-100 transition-colors">
                  <CenterIcon className="w-6 h-6" />
                </div>
              <div>
                <div className="font-semibold text-gray-800">Centers</div>
                <div className="text-sm text-gray-500">Manage centers and doctors</div>
              </div>
            </div>
          </Link>

          <Link to="/admin/referrers" className="group block bg-white border rounded-lg p-4 shadow-sm hover:shadow-md transition-shadow">
            <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-green-50 text-green-600 rounded-full flex items-center justify-center group-hover:bg-green-100 transition-colors">
                  <ReferrerIcon className="w-6 h-6" />
                </div>
              <div>
                <div className="font-semibold text-gray-800">Referrers</div>
                <div className="text-sm text-gray-500">Manage referrers and contacts</div>
              </div>
            </div>
          </Link>

          <Link to="/admin/receptionists" className="group block bg-white border rounded-lg p-4 shadow-sm hover:shadow-md transition-shadow">
            <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-teal-50 text-teal-600 rounded-full flex items-center justify-center group-hover:bg-teal-100 transition-colors">
                  <ReceptionistIcon className="w-6 h-6" />
                </div>
              <div>
                <div className="font-semibold text-gray-800">Receptionists</div>
                <div className="text-sm text-gray-500">Manage receptionist accounts</div>
              </div>
            </div>
          </Link>

          <Link to="/admin/radiology" className="group block bg-white border rounded-lg p-4 shadow-sm hover:shadow-md transition-shadow">
            <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-purple-50 text-purple-600 rounded-full flex items-center justify-center group-hover:bg-purple-100 transition-colors">
                  <RadiologyIcon className="w-6 h-6" />
                </div>
              <div>
                <div className="font-semibold text-gray-800">Radiology Tests</div>
                <div className="text-sm text-gray-500">Manage radiology tests and labs</div>
              </div>
            </div>
          </Link>

          <Link to="/admin/pathology" className="group block bg-white border rounded-lg p-4 shadow-sm hover:shadow-md transition-shadow">
            <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-yellow-50 text-yellow-600 rounded-full flex items-center justify-center group-hover:bg-yellow-100 transition-colors">
                  <PathologyIcon className="w-6 h-6" />
                </div>
              <div>
                <div className="font-semibold text-gray-800">Pathology Tests</div>
                <div className="text-sm text-gray-500">Manage tests and resources</div>
              </div>
            </div>
          </Link>

          <Link to="/admin/usage-logs" className="group block bg-white border rounded-lg p-4 shadow-sm hover:shadow-md transition-shadow">
            <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-gray-50 text-gray-700 rounded-full flex items-center justify-center group-hover:bg-gray-100 transition-colors">
                  <AdminIcon className="w-6 h-6" />
                </div>
              <div>
                <div className="font-semibold text-gray-800">Usage Logs</div>
                <div className="text-sm text-gray-500">View append-only audit logs</div>
              </div>
            </div>
          </Link>
        </div>
      </main>
    </div>
  );
}
