import Record from '../models/Record.js';

/**
 * Get all records with filtering and pagination
 * GET /api/records
 * Access: All authenticated users
 */
export const getRecords = async (req, res) => {
  try {
    const { 
      type, 
      category, 
      startDate, 
      endDate, 
      page = 1, 
      limit = 10,
      search,
      sortBy = 'date',
      sortOrder = 'desc'
    } = req.query;

    // Build query
    const query = { isDeleted: false };
    
    if (type) query.type = type;
    if (category) query.category = category;
    
    if (startDate || endDate) {
      query.date = {};
      if (startDate) query.date.$gte = new Date(startDate);
      if (endDate) query.date.$lte = new Date(endDate);
    }

    if (search) {
      query.$or = [
        { description: { $regex: search, $options: 'i' } },
        { notes: { $regex: search, $options: 'i' } },
        { category: { $regex: search, $options: 'i' } }
      ];
    }

    // Pagination
    const skip = (parseInt(page) - 1) * parseInt(limit);

    // Sort
    const sort = {};
    sort[sortBy] = sortOrder === 'asc' ? 1 : -1;

    const [records, total] = await Promise.all([
      Record.find(query)
        .sort(sort)
        .skip(skip)
        .limit(parseInt(limit))
        .populate('createdBy', 'name email')
        .populate('lastModifiedBy', 'name email'),
      Record.countDocuments(query)
    ]);

    res.status(200).json({
      success: true,
      data: {
        records,
        pagination: {
          total,
          page: parseInt(page),
          pages: Math.ceil(total / parseInt(limit)),
          limit: parseInt(limit)
        }
      }
    });
  } catch (error) {
    console.error('Get records error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch records'
    });
  }
};

/**
 * Get single record
 * GET /api/records/:id
 * Access: All authenticated users
 */
export const getRecord = async (req, res) => {
  try {
    const record = await Record.findOne({ 
      _id: req.params.id, 
      isDeleted: false 
    })
      .populate('createdBy', 'name email')
      .populate('lastModifiedBy', 'name email');

    if (!record) {
      return res.status(404).json({
        success: false,
        message: 'Record not found'
      });
    }

    res.status(200).json({
      success: true,
      data: record
    });
  } catch (error) {
    console.error('Get record error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch record'
    });
  }
};

/**
 * Create new record
 * POST /api/records
 * Access: Admin only
 */
export const createRecord = async (req, res) => {
  try {
    const { amount, type, category, date, description, notes, tags } = req.body;

    const record = await Record.create({
      amount,
      type,
      category,
      date: date || new Date(),
      description,
      notes,
      tags,
      createdBy: req.user._id
    });

    await record.populate('createdBy', 'name email');

    res.status(201).json({
      success: true,
      message: 'Record created successfully',
      data: record
    });
  } catch (error) {
    console.error('Create record error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to create record'
    });
  }
};

/**
 * Update record
 * PUT /api/records/:id
 * Access: Admin only
 */
export const updateRecord = async (req, res) => {
  try {
    const { amount, type, category, date, description, notes, tags } = req.body;

    const record = await Record.findOne({ 
      _id: req.params.id, 
      isDeleted: false 
    });

    if (!record) {
      return res.status(404).json({
        success: false,
        message: 'Record not found'
      });
    }

    // Update fields
    if (amount !== undefined) record.amount = amount;
    if (type) record.type = type;
    if (category) record.category = category;
    if (date) record.date = date;
    if (description !== undefined) record.description = description;
    if (notes !== undefined) record.notes = notes;
    if (tags) record.tags = tags;
    
    record.lastModifiedBy = req.user._id;

    await record.save();
    await record.populate(['createdBy', 'lastModifiedBy'], 'name email');

    res.status(200).json({
      success: true,
      message: 'Record updated successfully',
      data: record
    });
  } catch (error) {
    console.error('Update record error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to update record'
    });
  }
};

/**
 * Delete record (soft delete)
 * DELETE /api/records/:id
 * Access: Admin only
 */
export const deleteRecord = async (req, res) => {
  try {
    const record = await Record.findOne({ 
      _id: req.params.id, 
      isDeleted: false 
    });

    if (!record) {
      return res.status(404).json({
        success: false,
        message: 'Record not found'
      });
    }

    await record.softDelete(req.user._id);

    res.status(200).json({
      success: true,
      message: 'Record deleted successfully'
    });
  } catch (error) {
    console.error('Delete record error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete record'
    });
  }
};

/**
 * Bulk create records
 * POST /api/records/bulk
 * Access: Admin only
 */
export const bulkCreateRecords = async (req, res) => {
  try {
    const { records } = req.body;

    if (!Array.isArray(records) || records.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Please provide an array of records'
      });
    }

    // Add createdBy to all records
    const recordsWithUser = records.map(record => ({
      ...record,
      createdBy: req.user._id
    }));

    const createdRecords = await Record.insertMany(recordsWithUser);

    res.status(201).json({
      success: true,
      message: `${createdRecords.length} records created successfully`,
      data: {
        count: createdRecords.length,
        records: createdRecords
      }
    });
  } catch (error) {
    console.error('Bulk create error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to create records'
    });
  }
};

/**
 * Get category options
 * GET /api/records/categories
 * Access: All authenticated users
 */
export const getCategories = async (req, res) => {
  try {
    const { type } = req.query;

    const categories = Record.getCategoryOptions(type);

    res.status(200).json({
      success: true,
      data: {
        categories,
        income: Record.getCategoryOptions('income'),
        expense: Record.getCategoryOptions('expense')
      }
    });
  } catch (error) {
    console.error('Get categories error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch categories'
    });
  }
};