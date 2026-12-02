import mongoose from 'mongoose';
import User from '../models/User.js';
import Department from '../models/Department.js';
import bcrypt from 'bcrypt';
import dotenv from 'dotenv';

dotenv.config();

const updateUserToICTOfficer = async () => {
  try {
    const mongoURI = process.env.MONGODB_URI || 'mongodb://localhost:27017/BDUCS';
    await mongoose.connect(mongoURI);
    console.log('✅ Connected to MongoDB');

    // Find the user (could be by email or username)
    const user = await User.findOne({
      $or: [
        { email: 'tirunesh@bdu.edu.et' },
        { username: 'tirunesh' },
        { name: 'Tirunesh Girmaw' }
      ]
    });

    if (!user) {
      console.log('❌ User not found');
      
      // Create new ict officer user
      console.log('Creating new ICT Officer user: Tirunesh Girmaw');
      
      // Get or create ICT department
      let department = await Department.findOne({ dep_name: 'Information and Communication Technology' });
      if (!department) {
        department = new Department({
          dep_name: 'Information and Communication Technology',
          dep_code: 'ICT'
        });
        await department.save();
      }

      const hashedPassword = await bcrypt.hash('tirunesh123456', 10);
      const newUser = new User({
        name: 'Tirunesh Girmaw',
        username: 'tirunesh',
        email: 'tirunesh@bdu.edu.et',
        password: hashedPassword,
        role: 'ict_officer',
        status: 'ACTIVE',
        permissions: ['*'],
        phone: '+251-911-333-444',
        department: department._id,
        address: 'Addis Ababa'
      });

      await newUser.save();
      console.log('✅ ICT Officer user created successfully');
      console.log('📧 Email: tirunesh@bdu.edu.et');
      console.log('🔑 Password: tirunesh123456');
      process.exit(0);
    }

    // Update existing user
    console.log(`Found user: ${user.name} (${user.email})`);
    console.log(`Current role: ${user.role}`);

    if (user.role === 'ict_officer') {
      console.log('✅ User already has ict_officer role');
      process.exit(0);
    }

    // Update user role
    user.role = 'ict_officer';
    await user.save();

    console.log('✅ User role updated to ict_officer');
    console.log(`📧 Email: ${user.email}`);
    console.log(`👤 Name: ${user.name}`);

    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
};

updateUserToICTOfficer();
