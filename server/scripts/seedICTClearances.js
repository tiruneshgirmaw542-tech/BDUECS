import mongoose from 'mongoose';
import Clearance from '../models/Clearance.js';
import Employee from '../models/Employee.js';
import User from '../models/User.js';
import Department from '../models/Department.js';
import dotenv from 'dotenv';

dotenv.config();

const seedICTClearances = async () => {
  try {
    const mongoURI = process.env.MONGODB_URI || 'mongodb://localhost:27017/BDUCS';
    await mongoose.connect(mongoURI);
    console.log('✅ Connected to MongoDB');

    // Get first department
    const department = await Department.findOne();
    if (!department) {
      console.log('❌ No departments found. Please seed departments first.');
      process.exit(1);
    }

    // Get employees or create test users/employees
    let employees = await Employee.find().limit(7).populate('userId');
    
    if (employees.length < 7) {
      console.log(`⚠️  Only ${employees.length} employees found. Creating test employees...`);
      
      const testUsers = [
        { username: 'abebe.kebede', name: 'Abebe Kebede', email: 'abebe@bdu.edu.et', password: 'pass123', role: 'employee', status: 'ACTIVE', permissions: ['*'] },
        { username: 'sara.tesfaye', name: 'Sara Tesfaye', email: 'sara@bdu.edu.et', password: 'pass123', role: 'employee', status: 'ACTIVE', permissions: ['*'] },
        { username: 'dawit.melese', name: 'Dawit Melese', email: 'dawit@bdu.edu.et', password: 'pass123', role: 'employee', status: 'ACTIVE', permissions: ['*'] },
        { username: 'meseret.alemu', name: 'Meseret Alemu', email: 'meseret@bdu.edu.et', password: 'pass123', role: 'employee', status: 'ACTIVE', permissions: ['*'] },
        { username: 'yohannes.bekele', name: 'Yohannes Bekele', email: 'yohannes@bdu.edu.et', password: 'pass123', role: 'employee', status: 'ACTIVE', permissions: ['*'] },
        { username: 'almaz.tadesse', name: 'Almaz Tadesse', email: 'almaz@bdu.edu.et', password: 'pass123', role: 'employee', status: 'ACTIVE', permissions: ['*'] },
        { username: 'hailu.tamiru', name: 'Hailu Tamiru', email: 'hailu@bdu.edu.et', password: 'pass123', role: 'employee', status: 'ACTIVE', permissions: ['*'] },
      ];

      // Create missing employees
      for (let i = employees.length; i < testUsers.length; i++) {
        const userData = testUsers[i];
        const existingUser = await User.findOne({ email: userData.email });
        let user = existingUser;
        
        if (!user) {
          user = new User(userData);
          await user.save();
        }
        
        const existingEmployee = await Employee.findOne({ userId: user._id });
        if (!existingEmployee) {
          const employee = new Employee({
            userId: user._id,
            employeeId: `EMP-00${125 + i}`,
            phone: '+251911234567',
            gender: 'M',
            designation: 'Lecturer',
            department: department._id,
            salary: 5000,
          });
          await employee.save();
          await employee.populate('userId');
          employees.push(employee);
        } else {
          await existingEmployee.populate('userId');
          employees.push(existingEmployee);
        }
      }
    }

    // Create clearances with different ICT statuses
    const clearanceData = [
      {
        employee: employees[0],
        status: 'Pending Dept Head Approval',
        ictStatus: 'Pending',
        reason: 'Employee leaving position',
        dayOffset: 0,
      },
      {
        employee: employees[1],
        status: 'In Progress',
        ictStatus: 'Approved',
        reason: 'Transfer to another department',
        dayOffset: 1,
      },
      {
        employee: employees[2],
        status: 'Completed',
        ictStatus: 'Completed',
        reason: 'Retirement',
        dayOffset: 2,
      },
      {
        employee: employees[3],
        status: 'In Progress',
        ictStatus: 'Rejected',
        reason: 'Equipment return',
        dayOffset: 3,
      },
      {
        employee: employees[4],
        status: 'In Progress',
        ictStatus: 'Pending',
        reason: 'Sabbatical leave',
        dayOffset: 4,
      },
      {
        employee: employees[5],
        status: 'Completed',
        ictStatus: 'Completed',
        reason: 'End of contract',
        dayOffset: 5,
      },
      {
        employee: employees[6],
        status: 'In Progress',
        ictStatus: 'Pending',
        reason: 'Department transfer',
        dayOffset: 6,
      },
    ];

    const createdClearances = [];
    for (const data of clearanceData) {
      const existingClearance = await Clearance.findOne({ employeeId: data.employee._id });
      if (existingClearance) {
        console.log(`⏭️  Clearance already exists for ${data.employee.employeeId}`);
        createdClearances.push(existingClearance);
        continue;
      }

      const requestDate = new Date();
      requestDate.setDate(requestDate.getDate() - data.dayOffset);

      const clearance = new Clearance({
        employeeId: data.employee._id,
        departmentId: department._id,
        reason: data.reason,
        status: data.status,
        overallStatus: data.status,
        remarks: '',
        requestDate,
        approvals: {
          deptHead: {
            status: data.ictStatus === 'Pending' ? 'Pending' : 'Approved',
            approvedAt: data.ictStatus === 'Pending' ? null : new Date(requestDate.getTime() + 3600000),
            reason: '',
          },
          ict: {
            status: data.ictStatus,
            approvedAt: data.ictStatus !== 'Pending' ? new Date(requestDate.getTime() + 7200000) : null,
            reason: data.ictStatus === 'Rejected' ? 'Laptop not returned' : '',
          },
          library: { status: 'Pending', approvedAt: null, reason: '' },
          finance: { status: 'Pending', approvedAt: null, reason: '' },
          property: { status: 'Pending', approvedAt: null, reason: '' },
          academic: { status: 'Pending', approvedAt: null, reason: '', isRequired: false },
          hr: { status: 'Pending', approvedAt: null, reason: '' },
        },
      });

      await clearance.save();
      createdClearances.push(clearance);
      console.log(`✅ Created clearance for ${data.employee.employeeId} - ICT Status: ${data.ictStatus}`);
    }

    console.log(`\n✅ Successfully seeded ${createdClearances.length} ICT clearances`);
    process.exit(0);
  } catch (error) {
    console.error('❌ Seeding error:', error.message);
    process.exit(1);
  }
};

seedICTClearances();
