import { useState, useEffect } from 'react';
import { recordsAPI } from '../api';
import { useAuth } from '../context/AuthContext';
import {
  Card, Button, Input, Select, Modal,
  LoadingSpinner, EmptyState, Badge, Alert,
} from '../components/common/UI';
import {
  Plus, Edit2, Trash2,
  ArrowUpRight, ArrowDownRight, Receipt,
} from 'lucide-react';
import { format } from 'date-fns';

/* ─────────────────────────────────────────── */
const Records = () => {
  const [records,       setRecords]       = useState([]);
  const [loading,       setLoading]       = useState(true);
  const [isModalOpen,   setIsModalOpen]   = useState(false);
  const [editingRecord, setEditingRecord] = useState(null);
  const [categories,    setCategories]    = useState({ income: [], expense: [] });
  const [alert,         setAlert]         = useState(null);

  const [filters, setFilters] = useState({
    type: '', category: '', search: '', startDate: '', endDate: '',
  });

  const [pagination, setPagination] = useState({
    page: 1, limit: 10, total: 0, pages: 0,
  });

  const { hasPermission } = useAuth();
  const canCreate = hasPermission('create:records');
  const canUpdate = hasPermission('update:records');
  const canDelete = hasPermission('delete:records');

  useEffect(() => { fetchRecords(); fetchCategories(); }, [filters, pagination.page]);

  const fetchRecords = async () => {
    setLoading(true);
    try {
      const res = await recordsAPI.getRecords({ ...filters, page: pagination.page, limit: pagination.limit });
      setRecords(res.data.data.records);
      setPagination((p) => ({ ...p, ...res.data.data.pagination }));
    } catch {
      showAlert('error', 'Failed to fetch records');
    } finally {
      setLoading(false);
    }
  };

  const fetchCategories = async () => {
    try {
      const res = await recordsAPI.getCategories();
      setCategories(res.data.data);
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

  const resetFilters = () => {
    setFilters({ type: '', category: '', search: '', startDate: '', endDate: '' });
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this record?')) return;
    try {
      await recordsAPI.deleteRecord(id);
      showAlert('success', 'Record deleted');
      fetchRecords();
    } catch (err) {
      showAlert('error', err.response?.data?.message || 'Failed to delete');
    }
  };

  const fmt = (n) =>
    new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n);

  return (
    <div className="space-y-6">

      {/* ── Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
            Financial Records
          </h1>
          <p className="text-sm text-slate-500 mt-1">Manage your income and expense transactions</p>
        </div>
        {canCreate && (
          <Button
            onClick={() => { setEditingRecord(null); setIsModalOpen(true); }}
            className="shrink-0"
          >
            <Plus className="w-4 h-4" />
            Add Record
          </Button>
        )}
      </div>

      {/* ── Alert ── */}
      {alert && (
        <Alert type={alert.type} message={alert.message} onClose={() => setAlert(null)} />
      )}

      {/* ── Filters ── */}
      <Card className="p-4 sm:p-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <Input
            placeholder="Search records…"
            name="search"
            value={filters.search}
            onChange={handleFilterChange}
          />
          <Select
            name="type"
            value={filters.type}
            onChange={handleFilterChange}
            options={[
              { value: '', label: 'All Types' },
              { value: 'income',  label: 'Income'  },
              { value: 'expense', label: 'Expense' },
            ]}
          />
          <Select
            name="category"
            value={filters.category}
            onChange={handleFilterChange}
            options={[
              { value: '', label: 'All Categories' },
              ...categories.income.map((c) => ({ value: c, label: c.replace(/-/g, ' ') })),
              ...categories.expense.map((c) => ({ value: c, label: c.replace(/-/g, ' ') })),
            ]}
          />
          <Input
            type="date"
            name="startDate"
            value={filters.startDate}
            onChange={handleFilterChange}
          />
          <Input
            type="date"
            name="endDate"
            value={filters.endDate}
            onChange={handleFilterChange}
          />
        </div>
        <div className="mt-3 flex justify-end">
          <Button variant="ghost" size="sm" onClick={resetFilters}>
            Reset filters
          </Button>
        </div>
      </Card>

      {/* ── Table ── */}
      <Card className="p-0 overflow-hidden">
        {loading ? (
          <div className="py-20"><LoadingSpinner size="lg" /></div>
        ) : records.length === 0 ? (
          <EmptyState
            icon={<Receipt className="w-10 h-10" />}
            title="No records found"
            description="Start by adding your first financial record"
            action={
              canCreate && (
                <Button onClick={() => { setEditingRecord(null); setIsModalOpen(true); }}>
                  <Plus className="w-4 h-4" /> Add Record
                </Button>
              )
            }
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[680px] text-sm">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200">
                    {['Date', 'Type', 'Category', 'Description', 'Amount',
                      ...(canUpdate || canDelete ? ['Actions'] : []),
                    ].map((h) => (
                      <th
                        key={h}
                        className={[
                          'px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider whitespace-nowrap',
                          h === 'Amount' || h === 'Actions' ? 'text-right' : 'text-left',
                        ].join(' ')}
                      >
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {records.map((record) => (
                    <tr key={record._id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-5 py-3.5 whitespace-nowrap text-slate-700">
                        {format(new Date(record.date), 'MMM dd, yyyy')}
                      </td>
                      <td className="px-5 py-3.5 whitespace-nowrap">
                        <Badge variant={record.type === 'income' ? 'success' : 'danger'}>
                          {record.type === 'income'
                            ? <ArrowUpRight className="w-3 h-3 inline mr-0.5" />
                            : <ArrowDownRight className="w-3 h-3 inline mr-0.5" />}
                          {record.type}
                        </Badge>
                      </td>
                      <td className="px-5 py-3.5 whitespace-nowrap text-slate-700 capitalize">
                        {record.category.replace(/-/g, ' ')}
                      </td>
                      <td className="px-5 py-3.5 text-slate-500 max-w-[200px] truncate">
                        {record.description || '—'}
                      </td>
                      <td className="px-5 py-3.5 whitespace-nowrap text-right">
                        <span className={`font-semibold tabular-nums ${
                          record.type === 'income' ? 'text-emerald-600' : 'text-red-600'
                        }`}>
                          {record.type === 'income' ? '+' : '−'}{fmt(record.amount)}
                        </span>
                      </td>
                      {(canUpdate || canDelete) && (
                        <td className="px-5 py-3.5 whitespace-nowrap text-right">
                          <div className="flex items-center justify-end gap-1">
                            {canUpdate && (
                              <button
                                onClick={() => { setEditingRecord(record); setIsModalOpen(true); }}
                                className="w-7 h-7 flex items-center justify-center rounded-md text-slate-400 hover:text-blue-600 hover:bg-blue-50 transition-all"
                                title="Edit"
                              >
                                <Edit2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                            {canDelete && (
                              <button
                                onClick={() => handleDelete(record._id)}
                                className="w-7 h-7 flex items-center justify-center rounded-md text-slate-400 hover:text-red-600 hover:bg-red-50 transition-all"
                                title="Delete"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </td>
                      )}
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
                of <span className="font-medium text-slate-700">{pagination.total}</span> records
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
      <RecordModal
        isOpen={isModalOpen}
        onClose={() => { setIsModalOpen(false); setEditingRecord(null); }}
        record={editingRecord}
        categories={categories}
        onSuccess={() => {
          fetchRecords();
          setIsModalOpen(false);
          showAlert('success', editingRecord ? 'Record updated' : 'Record created');
          setEditingRecord(null);
        }}
      />
    </div>
  );
};

/* ── Record Modal ────────────────────────── */
const RecordModal = ({ isOpen, onClose, record, categories, onSuccess }) => {
  const [formData, setFormData] = useState({
    amount: '', type: 'expense', category: '',
    date: new Date().toISOString().split('T')[0],
    description: '', notes: '',
  });
  const [errors,  setErrors]  = useState({});
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (record) {
      setFormData({
        amount:      record.amount,
        type:        record.type,
        category:    record.category,
        date:        new Date(record.date).toISOString().split('T')[0],
        description: record.description || '',
        notes:       record.notes || '',
      });
    } else {
      setFormData({
        amount: '', type: 'expense', category: '',
        date: new Date().toISOString().split('T')[0],
        description: '', notes: '',
      });
    }
    setErrors({});
  }, [record, isOpen]);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    if (errors[e.target.name]) setErrors({ ...errors, [e.target.name]: '' });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      record
        ? await recordsAPI.updateRecord(record._id, formData)
        : await recordsAPI.createRecord(formData);
      onSuccess();
    } catch (err) {
      const errs = err.response?.data?.errors;
      if (errs) {
        const map = {};
        errs.forEach((e) => { map[e.field] = e.message; });
        setErrors(map);
      }
    } finally {
      setLoading(false);
    }
  };

  const currentCats = formData.type === 'income' ? categories.income : categories.expense;

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={record ? 'Edit Record' : 'Add New Record'}>
      <form onSubmit={handleSubmit} noValidate>
        <div className="space-y-4">

          {/* Type + Amount row */}
          <div className="grid grid-cols-2 gap-4">
            <Select
              label="Type"
              name="type"
              value={formData.type}
              onChange={handleChange}
              error={errors.type}
              options={[
                { value: 'income',  label: 'Income'  },
                { value: 'expense', label: 'Expense' },
              ]}
            />
            <Input
              label="Amount"
              type="number"
              name="amount"
              value={formData.amount}
              onChange={handleChange}
              error={errors.amount}
              placeholder="0.00"
              step="0.01"
              required
            />
          </div>

          {/* Category */}
          <Select
            label="Category"
            name="category"
            value={formData.category}
            onChange={handleChange}
            error={errors.category}
            required
            options={[
              { value: '', label: 'Select a category' },
              ...currentCats.map((c) => ({
                value: c,
                label: c.replace(/-/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase()),
              })),
            ]}
          />

          {/* Date */}
          <Input
            label="Date"
            type="date"
            name="date"
            value={formData.date}
            onChange={handleChange}
            error={errors.date}
            required
          />

          {/* Description */}
          <Input
            label="Description"
            name="description"
            value={formData.description}
            onChange={handleChange}
            error={errors.description}
            placeholder="Brief description"
          />

          {/* Notes */}
          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-medium text-slate-700 leading-none">
              Notes
            </label>
            <textarea
              name="notes"
              value={formData.notes}
              onChange={handleChange}
              rows={3}
              placeholder="Additional notes (optional)"
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 outline-none resize-none transition-all focus:ring-2 focus:ring-blue-500 focus:border-blue-400 hover:border-slate-400 leading-relaxed"
            />
          </div>

          {/* Divider */}
          <div className="border-t border-slate-100 pt-2" />

          {/* Actions */}
          <div className="flex gap-3">
            <Button type="button" variant="secondary" fullWidth onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" fullWidth loading={loading}>
              {record ? 'Update' : 'Create'} Record
            </Button>
          </div>

        </div>
      </form>
    </Modal>
  );
};

export default Records;