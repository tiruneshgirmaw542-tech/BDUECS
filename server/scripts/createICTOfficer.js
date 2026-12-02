import mongoose from 'mongoose';
import User from '../models/User.js';
import Department from '../models/Department.js';
import bcrypt from 'bcrypt';
import dotenv from 'dotenv';

dotenv.config();

const createICTOfficer = async () => {
  try {
    const mongoURI = process.env.MONGODB_URI || 'mongodb://localhost:27017/BDUCS';
    await mongoose.connect(mongoURI);
    console.log('✅ Connected to MongoDB');

    // Check if ICT Officer already exists
    const existingUser = await User.findOne({ email: 'ict.officer@bdu.edu.et' });
    if (existingUser) {
      console.log('ℹ️  ICT Officer user already exists');
      process.exit(0);
    }

    // Get or create ICT department
    let department = await Department.findOne({ dep_name: 'Information and Communication Technology' });
    if (!department) {
      department = new Department({
        dep_name: 'Information and Communication Technology',
        dep_code: 'ICT'
      });
      await department.save();
    }

    // Create ICT Officer user
    const hashedPassword = await bcrypt.hash('ict123456', 10);
    const ictOfficer = new User({
      name: 'ICT Officer',
      username: 'ict.officer',
      email: 'ict.officer@bdu.edu.et',
      password: hashedPassword,
      role: 'ict_officer',
      status: 'ACTIVE',
      permissions: ['*'],
      phone: '+251-911-222-333',
      department: department._id,
      address: 'Addis Ababa'
    });

    await ictOfficer.save();
    console.log('✅ ICT Officer user created successfully');
    console.log('📧 Email: ict.officer@bdu.edu.et');
    console.log('🔑 Password: ict123456');

    process.exit(0);
  } catch (error) {
    console.error('❌ Error creating ICT Officer user:', error.message);
    process.exit(1);
  }
};

createICTOfficer();
