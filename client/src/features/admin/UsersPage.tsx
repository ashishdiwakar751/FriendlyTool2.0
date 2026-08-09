/**
 * Admin Panel UI - Users Management Page
 * Search, filter, pagination, role editing, user status toggling, export dialog.
 * Phase 10.8 — Admin Panel UI
 */

import React, { useState, useEffect } from 'react';
import { UserPlus, Download, ShieldCheck, UserX, Trash2, Edit3, Lock } from 'lucide-react';
import { FilterBar } from './FilterBar.js';
import { DataTable, ColumnDef } from './DataTable.js';
import { ExportDialog } from './ExportDialog.js';
import { adminService } from './admin.service.js';
import type { AdminUser, AdminRole, UserStatus, ExportOptions } from './admin.types.js';

export const UsersPage: React.FC = () => {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [isExportOpen, setIsExportOpen] = useState(false);

  // Edit role modal state
  const [selectedUser, setSelectedUser] = useState<AdminUser | null>(null);
  const [newRole, setNewRole] = useState<AdminRole>('admin');
  const [showRoleModal, setShowRoleModal] = useState(false);

  const loadUsers = async () => {
    setIsLoading(true);
    try {
      const res = await adminService.getUsers({
        search: searchQuery,
        role: roleFilter as any,
        status: statusFilter as any,
      });
      setUsers(res.users);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, [searchQuery, roleFilter, statusFilter]);

  const handleToggleBan = async (user: AdminUser) => {
    const nextStatus: UserStatus = user.status === 'suspended' ? 'active' : 'suspended';
    await adminService.toggleUserStatus(user.id, nextStatus);
    loadUsers();
  };

  const handleDeleteUser = async (id: string) => {
    if (confirm('Are you sure you want to delete this user?')) {
      await adminService.deleteUser(id);
      loadUsers();
    }
  };

  const handleUpdateRole = async () => {
    if (selectedUser) {
      await adminService.updateUserRole({ userId: selectedUser.id, role: newRole });
      setShowRoleModal(false);
      loadUsers();
    }
  };

  const columns: ColumnDef<AdminUser>[] = [
    {
      key: 'name',
      header: 'User',
      sortable: true,
      accessor: (row) => (
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-slate-800 flex items-center justify-center text-xs font-bold text-indigo-400 border border-slate-700">
            {row.name.substring(0, 2).toUpperCase()}
          </div>
          <div>
            <div className="font-semibold text-white">{row.name}</div>
            <div className="text-xs text-slate-400">{row.email}</div>
          </div>
        </div>
      ),
    },
    {
      key: 'role',
      header: 'Role',
      sortable: true,
      accessor: (row) => (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 uppercase tracking-wider">
          <ShieldCheck className="w-3 h-3" />
          {row.role.replace('_', ' ')}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      sortable: true,
      accessor: (row) => (
        <span
          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold uppercase ${
            row.status === 'active'
              ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
              : row.status === 'suspended'
              ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
              : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
          }`}
        >
          {row.status}
        </span>
      ),
    },
    {
      key: 'storageUsedMB',
      header: 'Storage Used',
      sortable: true,
      accessor: (row) => <span className="text-slate-300 font-mono text-xs">{row.storageUsedMB} MB</span>,
    },
    {
      key: 'createdAt',
      header: 'Joined Date',
      sortable: true,
      accessor: (row) => <span className="text-xs text-slate-400">{new Date(row.createdAt).toLocaleDateString()}</span>,
    },
    {
      key: 'actions',
      header: 'Actions',
      accessor: (row) => (
        <div className="flex items-center gap-2">
          <button
            onClick={(e) => {
              e.stopPropagation();
              setSelectedUser(row);
              setNewRole(row.role);
              setShowRoleModal(true);
            }}
            className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-400 hover:bg-slate-800 transition-colors"
            title="Edit Role"
          >
            <Edit3 className="w-4 h-4" />
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation();
              handleToggleBan(row);
            }}
            className={`p-1.5 rounded-lg transition-colors ${
              row.status === 'suspended' ? 'text-emerald-400 hover:bg-emerald-500/10' : 'text-amber-400 hover:bg-amber-500/10'
            }`}
            title={row.status === 'suspended' ? 'Unsuspend User' : 'Suspend User'}
          >
            <UserX className="w-4 h-4" />
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation();
              handleDeleteUser(row.id);
            }}
            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
            title="Delete User"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-white tracking-tight">User & Role Management</h1>
          <p className="text-xs text-slate-400 mt-1">Manage user permissions, security status, and account allocations</p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => setIsExportOpen(true)}
            className="px-4 py-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-300 hover:text-white hover:bg-slate-800 text-xs font-semibold transition-colors flex items-center gap-2"
          >
            <Download className="w-4 h-4" /> Export Users
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <FilterBar
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        searchPlaceholder="Search users by name or email..."
        filters={[
          {
            key: 'role',
            label: 'Role',
            value: roleFilter,
            options: [
              { label: 'Super Admin', value: 'super_admin' },
              { label: 'Admin', value: 'admin' },
              { label: 'Moderator', value: 'moderator' },
              { label: 'Analyst', value: 'analyst' },
              { label: 'Support', value: 'support' },
              { label: 'Auditor', value: 'auditor' },
            ],
          },
          {
            key: 'status',
            label: 'Status',
            value: statusFilter,
            options: [
              { label: 'Active', value: 'active' },
              { label: 'Suspended', value: 'suspended' },
              { label: 'Unverified', value: 'unverified' },
            ],
          },
        ]}
        onFilterChange={(key, val) => {
          if (key === 'role') setRoleFilter(val);
          if (key === 'status') setStatusFilter(val);
        }}
        onResetFilters={() => {
          setSearchQuery('');
          setRoleFilter('all');
          setStatusFilter('all');
        }}
      />

      {/* Data Table */}
      <DataTable columns={columns} data={users} keyExtractor={(u) => u.id} isLoading={isLoading} />

      {/* Export Dialog Modal */}
      <ExportDialog
        isOpen={isExportOpen}
        onClose={() => setIsExportOpen(false)}
        defaultFileName="friendlytool_users_report"
        availableColumns={[
          { key: 'name', label: 'User Name' },
          { key: 'email', label: 'Email Address' },
          { key: 'role', label: 'Role' },
          { key: 'status', label: 'Status' },
          { key: 'storageUsedMB', label: 'Storage Used (MB)' },
          { key: 'createdAt', label: 'Registration Date' },
        ]}
        onConfirmExport={(options: ExportOptions) => {
          adminService.exportData(users as any, options);
        }}
      />

      {/* Role Assignment Modal */}
      {showRoleModal && selectedUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-2xl max-w-sm w-full space-y-4">
            <h3 className="text-base font-bold text-white">Assign Role to {selectedUser.name}</h3>
            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1">Select Admin Role</label>
              <select
                value={newRole}
                onChange={(e) => setNewRole(e.target.value as AdminRole)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-slate-200"
              >
                <option value="super_admin">Super Admin</option>
                <option value="admin">Admin</option>
                <option value="moderator">Moderator</option>
                <option value="analyst">Analyst</option>
                <option value="support">Support</option>
                <option value="auditor">Auditor</option>
              </select>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button onClick={() => setShowRoleModal(false)} className="px-3 py-1.5 text-xs text-slate-400 hover:text-white">
                Cancel
              </button>
              <button onClick={handleUpdateRole} className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-semibold">
                Save Role
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default UsersPage;
