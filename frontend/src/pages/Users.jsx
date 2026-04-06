import { useState, useEffect } from 'react';
import { usersAPI } from '../api';
import {
  Card, Button, Input, Select, Modal,
  LoadingSpinner, EmptyState, Badge, Alert,
} from '../components/common/UI';
import { Plus, Edit2, Trash2, Users as UsersIcon } from 'lucide-react';
import { format } from 'date-fns';

/* ─────────────────────────────────────────── */
const Users = () => {
  const [users,       setUsers]       = useState([]);
  const [stats,       setStats]       = useState(null);
  const [loading,     setLoading]     = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [alert,       setAlert]       = useState(null);

  const [filters, setFilters] = useState({ status: '', role: '', search: '' });
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, pages: 0 });

  useEffect(() => { fetchUsers(); fetchStats(); }, [filters, pagination.page]);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const res = await usersAPI.getUsers({ ...filters, page: pagination.page, limit: pagination.limit });
      setUsers(res.data.data.users);
      setPagination((p) => ({ ...p, ...res.data.data.pagination }));
    } catch {
      showAlert('error', 'Failed to fetch users');
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      const res = await usersAPI.getUserStats();
      setStats(res.data.data);
    } catch (e) { console.error(e); }
  };

  const showAlert = (type, message) => {
    setAlert({ type, message });
    setTimeout(() => setAlert(null), 5000);
  };

  const handleFilterChange = (e) => {
    setFilters({ ...filters, [e.target.name]: e.target.value });
    setPagination((p) => ({ ...p, page: 1 }));
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this user?')) return;
    try {
      await usersAPI.deleteUser(id);
      showAlert('success', 'User deleted');
      fetchUsers(); fetchStats();
    } catch (err) {
      showAlert('error', err.response?.data?.message || 'Failed to delete');
    }
  };

  const roleBadge = { admin: 'primary', analyst: 'warning', viewer: 'default' };

  return (
    <div className="space-y-6 animate-fade-in">

      {/* ── Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
            User Management
          </h1>
          <p className="text-sm text-slate-500 mt-1">Manage system users and their roles</p>
        </div>
        <Button
          onClick={() => { setEditingUser(null); setIsModalOpen(true); }}
          className="shrink-0"
        >
          <Plus className="w-4 h-4" /> Add User
        </Button>
      </div>

      {/* ── Alert ── */}
      {alert && (
        <Alert type={alert.type} message={alert.message} onClose={() => setAlert(null)} />
      )}

      {/* ── Stat cards ── */}
      {stats && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {[
            { label: 'Total Users', value: stats.total,            cls: 'text-slate-900'    },
            { label: 'Active',      value: stats.active,           cls: 'text-success-600'  },
            { label: 'Admins',      value: stats.byRole?.admin,    cls: 'text-primary-600'  },
            { label: 'Analysts',    value: stats.byRole?.analyst,  cls: 'text-warning-600'  },
            { label: 'Viewers',     value: stats.byRole?.viewer,   cls: 'text-slate-500'    },
          ].map(({ label, value, cls }) => (
            <Card key={label} className="p-4">
              <p className="text-xs font-medium text-slate-500 uppercase tracking-wide mb-1.5">{label}</p>
              <p className={`text-2xl font-bold tracking-tight ${cls}`}>{value ?? 0}</p>
            </Card>
          ))}
        </div>
      )}

      {/* ── Filters ── */}
      <Card className="p-4 sm:p-5">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <Input
            placeholder="Search users…"
            name="search" value={filters.search}
            onChange={handleFilterChange}
          />
          <Select
            name="role" value={filters.role} onChange={handleFilterChange}
            options={[
              { value: '', label: 'All Roles' },
              { value: 'admin',   label: 'Admin'   },
              { value: 'analyst', label: 'Analyst' },
              { value: 'viewer',  label: 'Viewer'  },
            ]}
          />
          <Select
            name="status" value={filters.status} onChange={handleFilterChange}
            options={[
              { value: '',         label: 'All Status' },
              { value: 'active',   label: 'Active'     },
              { value: 'inactive', label: 'Inactive'   },
            ]}
          />
        </div>
      </Card>

      {/* ── Table ── */}
      <Card className="overflow-hidden">
        {loading ? (
          <div className="py-20"><LoadingSpinner size="lg" /></div>
        ) : users.length === 0 ? (
          <EmptyState
            icon={<UsersIcon />}
            title="No users found"
            description="Start by adding your first user"
            action={
              <Button onClick={() => { setEditingUser(null); setIsModalOpen(true); }}>
                <Plus className="w-4 h-4" /> Add User
              </Button>
            }
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[700px] text-sm">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200">
                    {['Name', 'Email', 'Role', 'Department', 'Status', 'Created', 'Actions'].map((h) => (
                      <th
                        key={h}
                        className={[
                          'px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider whitespace-nowrap',
                          h === 'Actions' ? 'text-right' : 'text-left',
                        ].join(' ')}
                      >
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {users.map((user) => (
                    <tr key={user._id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-5 py-3.5 whitespace-nowrap font-medium text-slate-900 max-w-[160px] truncate">
                        {user.name}
                      </td>
                      <td className="px-5 py-3.5 whitespace-nowrap text-slate-600 max-w-[180px] truncate">
                        {user.email}
                      </td>
                      <td className="px-5 py-3.5 whitespace-nowrap">
                        <Badge variant={roleBadge[user.role] ?? 'default'}>{user.role}</Badge>
                      </td>
                      <td className="px-5 py-3.5 whitespace-nowrap text-slate-600">
                        {user.department || '—'}
                      </td>
                      <td className="px-5 py-3.5 whitespace-nowrap">
                        <Badge variant={user.status === 'active' ? 'success' : 'danger'}>
                          {user.status}
                        </Badge>
                      </td>
                      <td className="px-5 py-3.5 whitespace-nowrap text-slate-500">
                        {format(new Date(user.createdAt), 'MMM dd, yyyy')}
                      </td>
                      <td className="px-5 py-3.5 whitespace-nowrap text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => { setEditingUser(user); setIsModalOpen(true); }}
                            className="w-7 h-7 flex items-center justify-center rounded-md text-slate-400 hover:text-primary-600 hover:bg-primary-50 transition-all"
                            title="Edit"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleDelete(user._id)}
                            className="w-7 h-7 flex items-center justify-center rounded-md text-slate-400 hover:text-danger-600 hover:bg-danger-50 transition-all"
                            title="Delete"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="px-5 py-3.5 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3">
              <p className="text-xs text-slate-500">
                Showing{' '}
                <span className="font-medium text-slate-700">
                  {((pagination.page - 1) * pagination.limit) + 1}–
                  {Math.min(pagination.page * pagination.limit, pagination.total)}
                </span>{' '}
                of <span className="font-medium text-slate-700">{pagination.total}</span> users
              </p>
              <div className="flex gap-2">
                <Button
                  variant="secondary" size="sm"
                  onClick={() => setPagination((p) => ({ ...p, page: p.page - 1 }))}
                  disabled={pagination.page === 1}
                >
                  ← Previous
                </Button>
                <Button
                  variant="secondary" size="sm"
                  onClick={() => setPagination((p) => ({ ...p, page: p.page + 1 }))}
                  disabled={pagination.page === pagination.pages}
                >
                  Next →
                </Button>
              </div>
            </div>
          </>
        )}
      </Card>

      {/* ── Modal ── */}
      <UserModal
        isOpen={isModalOpen}
        onClose={() => { setIsModalOpen(false); setEditingUser(null); }}
        user={editingUser}
        onSuccess={() => {
          fetchUsers(); fetchStats();
          setIsModalOpen(false);
          showAlert('success', editingUser ? 'User updated' : 'User created');
          setEditingUser(null);
        }}
      />
    </div>
  );
};

/* ── User Modal ──────────────────────────── */
const UserModal = ({ isOpen, onClose, user, onSuccess }) => {
  const [formData, setFormData] = useState({
    name: '', email: '', password: '', role: 'viewer', department: '', status: 'active',
  });
  const [errors,  setErrors]  = useState({});
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setFormData(
      user
        ? { name: user.name, email: user.email, password: '', role: user.role, department: user.department || '', status: user.status }
        : { name: '', email: '', password: '', role: 'viewer', department: '', status: 'active' }
    );
    setErrors({});
  }, [user, isOpen]);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setErrors({});
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const data = { ...formData };
      if (user && !data.password) delete data.password;
      user ? await usersAPI.updateUser(user._id, data) : await usersAPI.createUser(data);
      onSuccess();
    } catch (err) {
      const errs = err.response?.data?.errors;
      if (errs) {
        const map = {};
        errs.forEach((e) => { map[e.field] = e.message; });
        setErrors(map);
      } else {
        setErrors({ general: err.response?.data?.message || 'Operation failed' });
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={user ? 'Edit User' : 'Add New User'}>
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {errors.general && <Alert type="error" message={errors.general} />}

        <Input
          label="Full name" name="name" value={formData.name}
          onChange={handleChange} error={errors.name}
          placeholder="John Doe" required
        />
        <Input
          label="Email" type="email" name="email" value={formData.email}
          onChange={handleChange} error={errors.email}
          placeholder="john@example.com" required
        />
        <Input
          label={user ? 'Password (leave blank to keep)' : 'Password'}
          type="password" name="password" value={formData.password}
          onChange={handleChange} error={errors.password}
          placeholder="••••••••" required={!user}
        />

        <div className="grid grid-cols-2 gap-4">
          <Select
            label="Role" name="role" value={formData.role}
            onChange={handleChange} error={errors.role}
            options={[
              { value: 'viewer',  label: 'Viewer'  },
              { value: 'analyst', label: 'Analyst' },
              { value: 'admin',   label: 'Admin'   },
            ]}
          />
          <Select
            label="Status" name="status" value={formData.status}
            onChange={handleChange} error={errors.status}
            options={[
              { value: 'active',   label: 'Active'   },
              { value: 'inactive', label: 'Inactive' },
            ]}
          />
        </div>

        <Input
          label="Department" name="department" value={formData.department}
          onChange={handleChange} error={errors.department}
          placeholder="Finance, IT, HR…"
        />

        <div className="flex gap-3 pt-2">
          <Button type="submit" fullWidth loading={loading}>
            {user ? 'Update' : 'Create'} User
          </Button>
          <Button type="button" variant="secondary" fullWidth onClick={onClose}>
            Cancel
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default Users;