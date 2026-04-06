import dotenv from 'dotenv';
import mongoose from 'mongoose';
import User from '../models/User.js';
import Record from '../models/Record.js';

dotenv.config();

const seedData = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('MongoDB Connected');

    // Clear existing data
    await User.deleteMany({});
    await Record.deleteMany({});
    console.log('Cleared existing data');

    // Create users
    const adminUser = await User.create({
      name: 'Admin User',
      email: 'admin@finance.com',
      password: 'admin123',
      role: 'admin',
      status: 'active',
      department: 'Management'
    });

    const analystUser = await User.create({
      name: 'John Analyst',
      email: 'analyst@finance.com',
      password: 'analyst123',
      role: 'analyst',
      status: 'active',
      department: 'Finance'
    });

    const viewerUser = await User.create({
      name: 'Jane Viewer',
      email: 'viewer@finance.com',
      password: 'viewer123',
      role: 'viewer',
      status: 'active',
      department: 'HR'
    });

    console.log('Created users');

    // Create sample financial records
    const records = [];
    const categories = {
      income: ['salary', 'freelance', 'investment', 'bonus'],
      expense: ['food', 'transport', 'utilities', 'rent', 'healthcare', 'entertainment']
    };

    // Generate records for the past 6 months
    const now = new Date();
    for (let i = 0; i < 180; i++) {
      const date = new Date(now);
      date.setDate(date.getDate() - i);

      // Random number of records per day (0-3)
      const recordsPerDay = Math.floor(Math.random() * 4);

      for (let j = 0; j < recordsPerDay; j++) {
        const type = Math.random() > 0.4 ? 'expense' : 'income';
        const categoryList = categories[type];
        const category = categoryList[Math.floor(Math.random() * categoryList.length)];

        let amount;
        if (type === 'income') {
          amount = Math.random() > 0.7 
            ? Math.floor(Math.random() * 5000) + 3000  // Salary-like amounts
            : Math.floor(Math.random() * 1000) + 100;  // Other income
        } else {
          amount = Math.floor(Math.random() * 500) + 10;
        }

        records.push({
          amount,
          type,
          category,
          date,
          description: `${type.charAt(0).toUpperCase() + type.slice(1)} - ${category}`,
          notes: `Sample ${type} record`,
          createdBy: adminUser._id
        });
      }
    }

    await Record.insertMany(records);
    console.log(`Created ${records.length} sample records`);

    console.log('\n=== Seed Data Summary ===');
    console.log('Users created:');
    console.log('- Admin: admin@finance.com / admin123');
    console.log('- Analyst: analyst@finance.com / analyst123');
    console.log('- Viewer: viewer@finance.com / viewer123');
    console.log(`\nRecords created: ${records.length}`);
    console.log('========================\n');

    process.exit(0);
  } catch (error) {
    console.error('Seed error:', error);
    process.exit(1);
  }
};

seedData();