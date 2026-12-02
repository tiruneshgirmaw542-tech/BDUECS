import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import connectToDatabase from '../db/db.js';
import { seedDefaultUsers, seedTestData } from '../userSeed.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.join(__dirname, '../.env') });

/**
 * Opt-in Test Data Seeding Script
 * Run with: npm run seed:test
 * 
 * This script seeds the database with test data for development/testing purposes:
 * - Test department: Computer Science
 * - Test employees: Abebe Kebede, Almaz Desta, Tadele Abebe
 * - Test clearance requests for each employee
 */

const main = async () => {
  try {
    console.log('🔌 Connecting to MongoDB...\n');
    await connectToDatabase();
    console.log('✅ Connected to MongoDB\n');

    console.log('🌱 Seeding default users...\n');
    await seedDefaultUsers();

    console.log('\n🌱 Seeding test data...\n');
    await seedTestData();

    console.log('\n✅ Test data seeding completed successfully!');
    console.log('\n📝 Test credentials:');
    console.log('  Department Head: depthead@bdu.edu.et / depthead123456');
    console.log('  Test Employees:');
    console.log('    - abebe@bdu.edu.et / abebe123456 (Abebe Kebede)');
    console.log('    - almaz@bdu.edu.et / almaz123456 (Almaz Desta)');
    console.log('    - tadele@bdu.edu.et / tadele123456 (Tadele Abebe)');

    process.exit(0);
  } catch (error) {
    console.error('❌ Test data seeding failed:', error);
    process.exit(1);
  }
};

main();
