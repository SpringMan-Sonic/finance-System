import mongoose from 'mongoose';

const recordSchema = new mongoose.Schema({
  amount: {
    type: Number,
    required: [true, 'Amount is required'],
    min: [0.01, 'Amount must be greater than 0']
  },
  type: {
    type: String,
    required: [true, 'Transaction type is required'],
    enum: {
      values: ['income', 'expense'],
      message: 'Type must be either income or expense'
    }
  },
  category: {
    type: String,
    required: [true, 'Category is required'],
    trim: true,
    enum: {
      values: [
        // Income categories
        'salary', 'freelance', 'investment', 'business', 'bonus', 'gift', 'other-income',
        // Expense categories
        'food', 'transport', 'utilities', 'rent', 'healthcare', 'entertainment', 
        'shopping', 'education', 'insurance', 'taxes', 'debt', 'savings', 'other-expense'
      ],
      message: 'Invalid category'
    }
  },
  date: {
    type: Date,
    required: [true, 'Date is required'],
    default: Date.now
  },
  description: {
    type: String,
    trim: true,
    maxlength: [500, 'Description cannot exceed 500 characters']
  },
  notes: {
    type: String,
    trim: true,
    maxlength: [1000, 'Notes cannot exceed 1000 characters']
  },
  tags: [{
    type: String,
    trim: true
  }],
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  lastModifiedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  isDeleted: {
    type: Boolean,
    default: false
  },
  deletedAt: {
    type: Date
  },
  deletedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }
}, {
  timestamps: true
});

// Indexes for better query performance
recordSchema.index({ type: 1, date: -1 });
recordSchema.index({ category: 1, date: -1 });
recordSchema.index({ createdBy: 1, date: -1 });
recordSchema.index({ isDeleted: 1 });

// Static method to get category options
recordSchema.statics.getCategoryOptions = function(type) {
  const incomeCategories = ['salary', 'freelance', 'investment', 'business', 'bonus', 'gift', 'other-income'];
  const expenseCategories = ['food', 'transport', 'utilities', 'rent', 'healthcare', 'entertainment', 
                             'shopping', 'education', 'insurance', 'taxes', 'debt', 'savings', 'other-expense'];
  
  if (type === 'income') return incomeCategories;
  if (type === 'expense') return expenseCategories;
  return [...incomeCategories, ...expenseCategories];
};

// Method for soft delete
recordSchema.methods.softDelete = function(userId) {
  this.isDeleted = true;
  this.deletedAt = new Date();
  this.deletedBy = userId;
  return this.save();
};

const Record = mongoose.model('Record', recordSchema);

export default Record;