import Record from '../models/Record.js';

/**
 * Get dashboard summary
 * GET /api/dashboard/summary
 * Access: All authenticated users
 */
export const getDashboardSummary = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;

    // Build date filter
    const dateFilter = { isDeleted: false };
    if (startDate || endDate) {
      dateFilter.date = {};
      if (startDate) dateFilter.date.$gte = new Date(startDate);
      if (endDate) dateFilter.date.$lte = new Date(endDate);
    }

    // Get totals
    const [incomeResult, expenseResult] = await Promise.all([
      Record.aggregate([
        { $match: { ...dateFilter, type: 'income' } },
        { $group: { _id: null, total: { $sum: '$amount' } } }
      ]),
      Record.aggregate([
        { $match: { ...dateFilter, type: 'expense' } },
        { $group: { _id: null, total: { $sum: '$amount' } } }
      ])
    ]);

    const totalIncome = incomeResult[0]?.total || 0;
    const totalExpense = expenseResult[0]?.total || 0;
    const netBalance = totalIncome - totalExpense;

    // Get record counts
    const [incomeCount, expenseCount, totalRecords] = await Promise.all([
      Record.countDocuments({ ...dateFilter, type: 'income' }),
      Record.countDocuments({ ...dateFilter, type: 'expense' }),
      Record.countDocuments(dateFilter)
    ]);

    res.status(200).json({
      success: true,
      data: {
        totalIncome,
        totalExpense,
        netBalance,
        incomeCount,
        expenseCount,
        totalRecords,
        savingsRate: totalIncome > 0 ? ((netBalance / totalIncome) * 100).toFixed(2) : 0
      }
    });
  } catch (error) {
    console.error('Get summary error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch dashboard summary'
    });
  }
};

/**
 * Get category-wise breakdown
 * GET /api/dashboard/category-breakdown
 * Access: All authenticated users
 */
export const getCategoryBreakdown = async (req, res) => {
  try {
    const { type, startDate, endDate } = req.query;

    const dateFilter = { isDeleted: false };
    if (type) dateFilter.type = type;
    if (startDate || endDate) {
      dateFilter.date = {};
      if (startDate) dateFilter.date.$gte = new Date(startDate);
      if (endDate) dateFilter.date.$lte = new Date(endDate);
    }

    const breakdown = await Record.aggregate([
      { $match: dateFilter },
      {
        $group: {
          _id: { type: '$type', category: '$category' },
          total: { $sum: '$amount' },
          count: { $sum: 1 }
        }
      },
      {
        $project: {
          _id: 0,
          type: '$_id.type',
          category: '$_id.category',
          total: 1,
          count: 1
        }
      },
      { $sort: { total: -1 } }
    ]);

    // Group by type
    const incomeBreakdown = breakdown.filter(item => item.type === 'income');
    const expenseBreakdown = breakdown.filter(item => item.type === 'expense');

    res.status(200).json({
      success: true,
      data: {
        all: breakdown,
        income: incomeBreakdown,
        expense: expenseBreakdown
      }
    });
  } catch (error) {
    console.error('Get category breakdown error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch category breakdown'
    });
  }
};

/**
 * Get recent activity
 * GET /api/dashboard/recent-activity
 * Access: All authenticated users
 */
export const getRecentActivity = async (req, res) => {
  try {
    const { limit = 10 } = req.query;

    const recentRecords = await Record.find({ isDeleted: false })
      .sort({ createdAt: -1 })
      .limit(parseInt(limit))
      .populate('createdBy', 'name email')
      .select('amount type category date description createdAt');

    res.status(200).json({
      success: true,
      data: recentRecords
    });
  } catch (error) {
    console.error('Get recent activity error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch recent activity'
    });
  }
};

/**
 * Get monthly trends
 * GET /api/dashboard/monthly-trends
 * Access: Analyst and Admin only
 */
export const getMonthlyTrends = async (req, res) => {
  try {
    const { months = 6 } = req.query;

    const startDate = new Date();
    startDate.setMonth(startDate.getMonth() - parseInt(months));

    const trends = await Record.aggregate([
      {
        $match: {
          isDeleted: false,
          date: { $gte: startDate }
        }
      },
      {
        $group: {
          _id: {
            year: { $year: '$date' },
            month: { $month: '$date' },
            type: '$type'
          },
          total: { $sum: '$amount' },
          count: { $sum: 1 }
        }
      },
      {
        $sort: { '_id.year': 1, '_id.month': 1 }
      }
    ]);

    // Format data for easier consumption
    const formattedTrends = {};
    
    trends.forEach(item => {
      const key = `${item._id.year}-${String(item._id.month).padStart(2, '0')}`;
      if (!formattedTrends[key]) {
        formattedTrends[key] = {
          period: key,
          year: item._id.year,
          month: item._id.month,
          income: 0,
          expense: 0,
          incomeCount: 0,
          expenseCount: 0
        };
      }
      
      if (item._id.type === 'income') {
        formattedTrends[key].income = item.total;
        formattedTrends[key].incomeCount = item.count;
      } else {
        formattedTrends[key].expense = item.total;
        formattedTrends[key].expenseCount = item.count;
      }
    });

    const result = Object.values(formattedTrends).map(item => ({
      ...item,
      net: item.income - item.expense,
      totalCount: item.incomeCount + item.expenseCount
    }));

    res.status(200).json({
      success: true,
      data: result
    });
  } catch (error) {
    console.error('Get monthly trends error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch monthly trends'
    });
  }
};

/**
 * Get weekly trends
 * GET /api/dashboard/weekly-trends
 * Access: Analyst and Admin only
 */
export const getWeeklyTrends = async (req, res) => {
  try {
    const { weeks = 8 } = req.query;

    const startDate = new Date();
    startDate.setDate(startDate.getDate() - (parseInt(weeks) * 7));

    const trends = await Record.aggregate([
      {
        $match: {
          isDeleted: false,
          date: { $gte: startDate }
        }
      },
      {
        $group: {
          _id: {
            year: { $year: '$date' },
            week: { $week: '$date' },
            type: '$type'
          },
          total: { $sum: '$amount' },
          count: { $sum: 1 }
        }
      },
      {
        $sort: { '_id.year': 1, '_id.week': 1 }
      }
    ]);

    // Format data
    const formattedTrends = {};
    
    trends.forEach(item => {
      const key = `${item._id.year}-W${String(item._id.week).padStart(2, '0')}`;
      if (!formattedTrends[key]) {
        formattedTrends[key] = {
          period: key,
          year: item._id.year,
          week: item._id.week,
          income: 0,
          expense: 0,
          incomeCount: 0,
          expenseCount: 0
        };
      }
      
      if (item._id.type === 'income') {
        formattedTrends[key].income = item.total;
        formattedTrends[key].incomeCount = item.count;
      } else {
        formattedTrends[key].expense = item.total;
        formattedTrends[key].expenseCount = item.count;
      }
    });

    const result = Object.values(formattedTrends).map(item => ({
      ...item,
      net: item.income - item.expense,
      totalCount: item.incomeCount + item.expenseCount
    }));

    res.status(200).json({
      success: true,
      data: result
    });
  } catch (error) {
    console.error('Get weekly trends error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch weekly trends'
    });
  }
};

/**
 * Get top categories
 * GET /api/dashboard/top-categories
 * Access: Analyst and Admin only
 */
export const getTopCategories = async (req, res) => {
  try {
    const { type, limit = 5, startDate, endDate } = req.query;

    const matchFilter = { isDeleted: false };
    if (type) matchFilter.type = type;
    if (startDate || endDate) {
      matchFilter.date = {};
      if (startDate) matchFilter.date.$gte = new Date(startDate);
      if (endDate) matchFilter.date.$lte = new Date(endDate);
    }

    const topCategories = await Record.aggregate([
      { $match: matchFilter },
      {
        $group: {
          _id: { type: '$type', category: '$category' },
          total: { $sum: '$amount' },
          count: { $sum: 1 },
          avgAmount: { $avg: '$amount' }
        }
      },
      {
        $project: {
          _id: 0,
          type: '$_id.type',
          category: '$_id.category',
          total: 1,
          count: 1,
          avgAmount: 1
        }
      },
      { $sort: { total: -1 } },
      { $limit: parseInt(limit) }
    ]);

    res.status(200).json({
      success: true,
      data: topCategories
    });
  } catch (error) {
    console.error('Get top categories error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch top categories'
    });
  }
};