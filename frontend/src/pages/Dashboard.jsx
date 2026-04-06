import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { dashboardAPI } from '../api';
import { LoadingSpinner, Badge } from '../components/common/UI';
import {
  TrendingUp,
  TrendingDown,
  DollarSign,
  Activity,
  ArrowUpRight,
  ArrowDownRight,
} from 'lucide-react';
import { format } from 'date-fns';

/* ── Stat card ───────────────────────────── */
const StatCard = ({ icon, iconBg, label, value, badge, badgeVariant, valueClass = 'text-slate-900' }) => (
  <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 flex flex-col gap-3 min-w-0">
    {/* Top row: icon + badge — badge is constrained so it never overflows */}
    <div className="flex items-center justify-between gap-2">
      <div className={`w-10 h-10 ${iconBg} rounded-xl flex items-center justify-center shrink-0`}>
        {icon}
      </div>
      {badge !== undefined && (
        <Badge variant={badgeVariant} className="text-xs shrink-0 max-w-[120px] truncate">
          {badge}
        </Badge>
      )}
    </div>
    {/* Label + value */}
    <div className="min-w-0">
      <p className="text-xs font-medium text-slate-500 uppercase tracking-wide mb-1 truncate">
        {label}
      </p>
      <p className={`text-xl font-bold tracking-tight truncate ${valueClass}`}>{value}</p>
    </div>
  </div>
);

/* ── Main ────────────────────────────────── */
const Dashboard = () => {
  const [summary,           setSummary]           = useState(null);
  const [recentActivity,    setRecentActivity]    = useState([]);
  const [categoryBreakdown, setCategoryBreakdown] = useState(null);
  const [loading,           setLoading]           = useState(true);

  useEffect(() => { fetchDashboardData(); }, []);

  const fetchDashboardData = async () => {
    setLoading(true);
    try {
      const [summaryRes, activityRes, breakdownRes] = await Promise.all([
        dashboardAPI.getSummary(),
        dashboardAPI.getRecentActivity({ limit: 5 }),
        dashboardAPI.getCategoryBreakdown(),
      ]);
      setSummary(summaryRes.data.data);
      setRecentActivity(activityRes.data.data);
      setCategoryBreakdown(breakdownRes.data.data);
    } catch (err) {
      console.error('Dashboard fetch error:', err);
    } finally {
      setLoading(false);
    }
  };

  const fmt = (amount) =>
    new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(amount);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  const expenseTotal = categoryBreakdown?.expense?.reduce((s, c) => s + c.total, 0) ?? 0;
  const netBalance   = summary?.netBalance ?? 0;

  return (
    <div className="space-y-6">

      {/* ── Page header ── */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
          Dashboard
        </h1>
        <p className="text-sm text-slate-500 mt-1">Overview of your financial data</p>
      </div>

      {/* ── Stat cards ──
           2 cols on mobile so all 4 fit without horizontal scroll,
           4 cols on xl desktops                                      */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          icon={<TrendingUp className="w-5 h-5 text-emerald-600" />}
          iconBg="bg-emerald-100"
          label="Total Income"
          value={fmt(summary?.totalIncome ?? 0)}
          badge={`${summary?.incomeCount ?? 0} records`}
          badgeVariant="success"
        />
        <StatCard
          icon={<TrendingDown className="w-5 h-5 text-red-600" />}
          iconBg="bg-red-100"
          label="Total Expenses"
          value={fmt(summary?.totalExpense ?? 0)}
          badge={`${summary?.expenseCount ?? 0} records`}
          badgeVariant="danger"
        />
        <StatCard
          icon={<DollarSign className="w-5 h-5 text-blue-600" />}
          iconBg="bg-blue-100"
          label="Net Balance"
          value={fmt(netBalance)}
          badge={netBalance >= 0 ? 'Positive' : 'Negative'}
          badgeVariant={netBalance >= 0 ? 'success' : 'danger'}
          valueClass={netBalance >= 0 ? 'text-emerald-600' : 'text-red-600'}
        />
        <StatCard
          icon={<Activity className="w-5 h-5 text-amber-600" />}
          iconBg="bg-amber-100"
          label="Savings Rate"
          value={`${summary?.savingsRate ?? 0}%`}
          badge={`${summary?.totalRecords ?? 0} total`}
          badgeVariant="warning"
        />
      </div>

      {/* ── Bottom grid ── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">

        {/* Recent activity */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
            <h2 className="text-sm font-semibold text-slate-900">Recent Activity</h2>
            <Link
              to="/records"
              className="text-xs font-medium text-blue-600 hover:text-blue-700 transition-colors"
            >
              View all →
            </Link>
          </div>

          <div className="divide-y divide-slate-100">
            {recentActivity.length > 0 ? (
              recentActivity.map((record) => (
                <div
                  key={record._id}
                  className="flex items-center gap-3 px-5 py-3.5 hover:bg-slate-50 transition-colors"
                >
                  <div
                    className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                      record.type === 'income' ? 'bg-emerald-100' : 'bg-red-100'
                    }`}
                  >
                    {record.type === 'income' ? (
                      <ArrowUpRight className="w-4 h-4 text-emerald-600" />
                    ) : (
                      <ArrowDownRight className="w-4 h-4 text-red-600" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-slate-800 capitalize truncate leading-tight">
                      {record.category.replace(/-/g, ' ')}
                    </p>
                    <p className="text-xs text-slate-400 mt-0.5">
                      {format(new Date(record.date), 'MMM dd, yyyy')}
                    </p>
                  </div>
                  <span
                    className={`text-sm font-semibold shrink-0 tabular-nums ${
                      record.type === 'income' ? 'text-emerald-600' : 'text-red-600'
                    }`}
                  >
                    {record.type === 'income' ? '+' : '−'}{fmt(record.amount)}
                  </span>
                </div>
              ))
            ) : (
              <div className="flex items-center justify-center h-40">
                <p className="text-sm text-slate-400">No recent activity</p>
              </div>
            )}
          </div>
        </div>

        {/* Top expense categories */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
            <h2 className="text-sm font-semibold text-slate-900">Top Expense Categories</h2>
            <Link
              to="/analytics"
              className="text-xs font-medium text-blue-600 hover:text-blue-700 transition-colors"
            >
              View analytics →
            </Link>
          </div>

          <div className="px-5 py-4 space-y-4">
            {categoryBreakdown?.expense?.slice(0, 5).map((category, i) => {
              const pct = expenseTotal > 0
                ? ((category.total / expenseTotal) * 100).toFixed(1)
                : '0.0';
              return (
                <div key={i}>
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-sm font-medium text-slate-700 capitalize truncate flex-1 mr-4">
                      {category.category.replace(/-/g, ' ')}
                    </span>
                    <span className="text-sm font-semibold text-slate-900 shrink-0 tabular-nums">
                      {fmt(category.total)}
                    </span>
                  </div>
                  <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-blue-500 rounded-full transition-all duration-500"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <p className="text-xs text-slate-400 mt-1">{pct}% of total</p>
                </div>
              );
            })}
          </div>
        </div>

      </div>
    </div>
  );
};

export default Dashboard;