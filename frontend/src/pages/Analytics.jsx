import { useState, useEffect } from 'react';
import { dashboardAPI } from '../api';
import { Card, LoadingSpinner, Select } from '../components/common/UI';
import {
  LineChart, Line, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
} from 'recharts';
import { TrendingUp, PieChart as PieChartIcon, BarChart2 } from 'lucide-react';

const COLORS = [
  '#0ea5e9', '#8b5cf6', '#ec4899', '#f59e0b', '#10b981',
  '#6366f1', '#14b8a6', '#f97316', '#06b6d4', '#84cc16',
];

const fmt = (v) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency', currency: 'INR',
    maximumFractionDigits: 0, notation: 'compact',
  }).format(v);

/* ── Section header inside a card ── */
const CardHeader = ({ icon, iconBg, title, subtitle }) => (
  <div className="flex items-center gap-3 mb-5">
    <div className={`w-10 h-10 ${iconBg} rounded-xl flex items-center justify-center shrink-0`}>
      {icon}
    </div>
    <div>
      <h2 className="text-sm font-semibold text-slate-900 leading-tight">{title}</h2>
      <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>
    </div>
  </div>
);

/* ── Shared tooltip style ── */
const tooltipStyle = {
  backgroundColor: '#fff',
  border: '1px solid #e2e8f0',
  borderRadius: '10px',
  fontSize: '12px',
  boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
  padding: '8px 12px',
};

/* ─────────────────────────────────────────── */
const Analytics = () => {
  const [monthlyTrends,     setMonthlyTrends]     = useState([]);
  const [categoryBreakdown, setCategoryBreakdown] = useState({ income: [], expense: [] });
  const [loading,           setLoading]            = useState(true);
  const [period,            setPeriod]             = useState('6');

  useEffect(() => { fetchData(); }, [period]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [trendsRes, breakdownRes] = await Promise.all([
        dashboardAPI.getMonthlyTrends({ months: period }),
        dashboardAPI.getCategoryBreakdown(),
      ]);
      setMonthlyTrends(trendsRes.data.data);
      setCategoryBreakdown(breakdownRes.data.data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">

      {/* ── Page header ── */}
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">Analytics</h1>
          <p className="text-sm text-slate-500 mt-1">Detailed insights into your financial trends</p>
        </div>
        <Select
          value={period}
          onChange={(e) => setPeriod(e.target.value)}
          options={[
            { value: '3',  label: 'Last 3 months'  },
            { value: '6',  label: 'Last 6 months'  },
            { value: '12', label: 'Last 12 months' },
          ]}
          className="w-full sm:w-44"
        />
      </div>

      {/* ── Monthly trends ── */}
      <Card className="p-5 sm:p-6">
        <CardHeader
          icon={<TrendingUp className="w-4.5 h-4.5 text-primary-600" />}
          iconBg="bg-primary-100"
          title="Monthly Trends"
          subtitle="Income vs Expense over time"
        />
        <ResponsiveContainer width="100%" height={320}>
          <LineChart data={monthlyTrends} margin={{ top: 5, right: 10, left: 0, bottom: 20 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
            <XAxis
              dataKey="period" stroke="#94a3b8" tick={{ fontSize: 11 }}
              angle={-40} textAnchor="end" height={55}
            />
            <YAxis
              stroke="#94a3b8" tick={{ fontSize: 11 }}
              tickFormatter={fmt} width={65}
            />
            <Tooltip formatter={(v) => fmt(v)} contentStyle={tooltipStyle} />
            <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '12px' }} />
            <Line type="monotone" dataKey="income"  stroke="#22c55e" strokeWidth={2} name="Income"  dot={{ r: 3, fill: '#22c55e' }} activeDot={{ r: 5 }} />
            <Line type="monotone" dataKey="expense" stroke="#ef4444" strokeWidth={2} name="Expense" dot={{ r: 3, fill: '#ef4444' }} activeDot={{ r: 5 }} />
            <Line type="monotone" dataKey="net"     stroke="#0ea5e9" strokeWidth={2} name="Net"     dot={{ r: 3, fill: '#0ea5e9' }} activeDot={{ r: 5 }} />
          </LineChart>
        </ResponsiveContainer>
      </Card>

      {/* ── Pie charts ── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">

        {/* Income */}
        <Card className="p-5 sm:p-6">
          <CardHeader
            icon={<PieChartIcon className="w-4.5 h-4.5 text-success-600" />}
            iconBg="bg-success-100"
            title="Income Categories"
            subtitle="Distribution by category"
          />
          {categoryBreakdown.income.length > 0 ? (
            <>
              <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                  <Pie
                    data={categoryBreakdown.income}
                    dataKey="total" nameKey="category"
                    cx="50%" cy="50%" outerRadius={80}
                    label={({ category }) => category.replace('-', ' ')}
                    labelLine={false}
                    style={{ fontSize: 10 }}
                  >
                    {categoryBreakdown.income.map((_, i) => (
                      <Cell key={i} fill={COLORS[i % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(v) => fmt(v)} contentStyle={tooltipStyle} />
                </PieChart>
              </ResponsiveContainer>
              <div className="mt-4 space-y-2 max-h-44 overflow-y-auto pr-1">
                {categoryBreakdown.income.map((cat, i) => (
                  <div key={i} className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2 min-w-0 flex-1">
                      <div className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: COLORS[i % COLORS.length] }} />
                      <span className="text-slate-600 capitalize truncate">{cat.category.replace('-', ' ')}</span>
                    </div>
                    <span className="font-semibold text-slate-800 ml-3 shrink-0">{fmt(cat.total)}</span>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="flex items-center justify-center h-40">
              <p className="text-sm text-slate-400">No income data available</p>
            </div>
          )}
        </Card>

        {/* Expense */}
        <Card className="p-5 sm:p-6">
          <CardHeader
            icon={<PieChartIcon className="w-4.5 h-4.5 text-danger-600" />}
            iconBg="bg-danger-100"
            title="Expense Categories"
            subtitle="Distribution by category"
          />
          {categoryBreakdown.expense.length > 0 ? (
            <>
              <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                  <Pie
                    data={categoryBreakdown.expense}
                    dataKey="total" nameKey="category"
                    cx="50%" cy="50%" outerRadius={80}
                    label={({ category }) => category.replace('-', ' ')}
                    labelLine={false}
                    style={{ fontSize: 10 }}
                  >
                    {categoryBreakdown.expense.map((_, i) => (
                      <Cell key={i} fill={COLORS[i % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(v) => fmt(v)} contentStyle={tooltipStyle} />
                </PieChart>
              </ResponsiveContainer>
              <div className="mt-4 space-y-2 max-h-44 overflow-y-auto pr-1">
                {categoryBreakdown.expense.slice(0, 5).map((cat, i) => (
                  <div key={i} className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2 min-w-0 flex-1">
                      <div className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: COLORS[i % COLORS.length] }} />
                      <span className="text-slate-600 capitalize truncate">{cat.category.replace('-', ' ')}</span>
                    </div>
                    <span className="font-semibold text-slate-800 ml-3 shrink-0">{fmt(cat.total)}</span>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="flex items-center justify-center h-40">
              <p className="text-sm text-slate-400">No expense data available</p>
            </div>
          )}
        </Card>
      </div>

      {/* ── Bar chart ── */}
      <Card className="p-5 sm:p-6">
        <CardHeader
          icon={<BarChart2 className="w-4.5 h-4.5 text-warning-600" />}
          iconBg="bg-warning-100"
          title="Top Expense Categories"
          subtitle="Comparison of highest spending categories"
        />
        <ResponsiveContainer width="100%" height={280}>
          <BarChart
            data={categoryBreakdown.expense.slice(0, 8)}
            margin={{ top: 5, right: 10, left: 0, bottom: 60 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
            <XAxis
              dataKey="category" stroke="#94a3b8" tick={{ fontSize: 11 }}
              angle={-40} textAnchor="end" height={70}
              tickFormatter={(v) => v.replace('-', ' ')}
            />
            <YAxis stroke="#94a3b8" tick={{ fontSize: 11 }} tickFormatter={fmt} width={65} />
            <Tooltip
              formatter={(v) => fmt(v)}
              contentStyle={tooltipStyle}
              cursor={{ fill: '#f8fafc' }}
            />
            <Bar dataKey="total" fill="#0ea5e9" radius={[6, 6, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </Card>
    </div>
  );
};

export default Analytics;