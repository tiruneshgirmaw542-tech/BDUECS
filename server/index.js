import express from 'express';
import multer from 'multer';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import connectToDatabase from './db/db.js';
import http from 'http';
import { Server as SocketIOServer } from 'socket.io';
import { seedDefaultAdmin, seedDefaultHR, seedDefaultDeptHead, seedDefaultRoles, seedDefaultDepartments } from './userSeed.js';

// Existing Base Routers
import authRouter from './routes/auth.js';
import departmentRouter from './routes/department.js';
import employeeRouter from './routes/employee.js';
import clearanceRouter from './routes/clearance.js';
import assetRouter from './routes/asset.js';
import userRouter from './routes/user.js';
import departmentApprovalRouter from './routes/departmentApproval.js';
import certificateRouter from './routes/certificate.js';
import chatRouter from './routes/chat.js';
import profileRouter from './routes/profile.js';
import reportRouter from './routes/Report.js';
import settingRouter from './routes/setting.js';
import publicStatsRouter from './routes/publicStats.js';
import assistantRouter from './routes/assistant.js';

// Employee Dashboard & Salary Routers
import employeeSelfRouter from './routes/employeeself/employeeSelfRoutes.js';
import salaryRouter from './routes/employeeself/salaryRoutes.js';
import employeeMaterialRouter from './routes/employeeMaterialRoutes.js';

// Department Head Router Import
import deptHeadRouter from './routes/deptHeadRoutes.js';

// Library & Notification Routers Import
import libraryRouter from './routes/libraryRoutes.js';
import notificationRouter from './routes/notificationRoutes.js';

// 💳 Finance Router Import
import financeRouter from './routes/financeRoutes.js';
import financialReceiptRouter from './routes/financialReceiptRoutes.js';

// 📦 Property Officer Router Import
import propertyRouter from './routes/propertyRoutes.js';

// 💻 ICT Officer Routers Import
import ictClearanceRouter from './routes/ictClearanceRoutes.js';
import ictAssetRouter from './routes/ictAssetRoutes.js';

// 🎓 Academic Officer Router Import
import academicRouter from './routes/academicRoutes.js';
import academicAssetRouter from './routes/academicAssetRoutes.js';
import sportRouter from './routes/sportRoutes.js';
import researchRouter from './routes/researchRoutes.js';

// 🧑‍💼 HR Officer Router Import
import hrRouter from './routes/hrRoutes.js';
import adminRouter from './routes/adminRoutes.js';
import adminDeptHeadRouter from './routes/adminDeptHeadRoutes.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.join(__dirname, '.env') });

const startServer = async () => {
  await connectToDatabase();
  await seedDefaultDepartments();
  await seedDefaultAdmin();
  await seedDefaultHR();
  await seedDefaultDeptHead();
  await seedDefaultRoles();

  const app = express();

  // CORS Configuration
  const allowedOrigins = [
    "http://localhost:5173",
    "http://localhost:5174",
    "http://localhost:5175",
    "http://localhost:5176",
    "http://localhost:5177",
    "http://localhost:5178",
    "http://localhost:5179",
    "http://localhost:5180",
    "http://localhost:5181",
    "http://localhost:5182",
    "http://127.0.0.1:5173",
    "http://127.0.0.1:5174",
    "http://127.0.0.1:5175",
    "http://127.0.0.1:5176",
    "http://127.0.0.1:5177",
    "http://127.0.0.1:5178",
    "http://127.0.0.1:5179",
    "http://127.0.0.1:5180",
    "http://127.0.0.1:5181",
    "http://127.0.0.1:5182",
  ];

  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin || allowedOrigins.includes(origin)) {
          callback(null, true);
          return;
        }
        callback(new Error(`CORS blocked for origin: ${origin}`));
      },
      credentials: true,
      methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
      allowedHeaders: ["Content-Type", "Authorization"],
    })
  );

  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  // Static folder for photo uploads
  app.use('/uploads', express.static(path.join(__dirname, 'public/uploads')));

  // Base System Routes
  app.use('/api/auth', authRouter);
  app.use('/api/public', publicStatsRouter);
  app.use('/api/assistant', assistantRouter);
  app.use('/api/admin', adminRouter);
  app.use('/api/admin/dept-head', adminDeptHeadRouter);
  app.use('/api/department', departmentRouter);
  
  app.use('/api/clearance', clearanceRouter);
  app.use('/api/certificate', certificateRouter);
  app.use('/api/asset', assetRouter);
  app.use('/api/user', userRouter);
  app.use('/api/department-approval', departmentApprovalRouter);
  app.use(chatRouter);
  app.use('/api/profile', profileRouter);
  app.use('/api/setting', settingRouter);
  app.use('/api/report', reportRouter);

  // Employee Dashboard & Salary Routes Integration
  app.use('/api/employee/me', employeeSelfRouter);
  app.use('/api/employee/materials', employeeMaterialRouter);
  app.use('/api/salary', salaryRouter);

  // Department Head Routes Integration
  app.use('/api/dept-head', deptHeadRouter);

  // Library & Notification Routes Integration
  app.use('/api/library', libraryRouter);
  app.use('/api/notifications', notificationRouter);

  // 💳 Finance Routes Integration
  app.use('/api/finance', financeRouter);
  app.use('/api', financialReceiptRouter);

  // 📦 Property Officer Routes Integration
  app.use('/api/property', propertyRouter);

  // 💻 ICT Officer Routes Integration
  app.use('/api/ict/clearance', ictClearanceRouter);
  app.use('/api/ict/assets', ictAssetRouter);

  // 🎓 Academic Officer Routes Integration
  app.use('/api/academic', academicRouter);
  app.use('/api/academic/assets', academicAssetRouter);

  // Sport Officer Routes Integration
  app.use('/api/sport', sportRouter);
  app.use('/api/research', researchRouter);

  // 🧑‍💼 HR Officer Routes Integration
  app.use('/api/hr', hrRouter);
  app.use('/api/employee', employeeRouter);

  app.use((error, req, res, next) => {
    if (error instanceof multer.MulterError || error?.message?.startsWith('Unsupported file type')) {
      return res.status(400).json({ success: false, message: error.message });
    }

    console.error('Unhandled server error:', error);
    return res.status(500).json({ success: false, message: 'Internal server error.' });
  });

  let PORT = Number(process.env.PORT) || 5012;

  const startListening = (portToTry) => {
    const httpServer = http.createServer(app);
    const io = new SocketIOServer(httpServer, {
      cors: {
        origin: allowedOrigins,
        credentials: true,
      },
    });
    app.set('io', io);
    const server = httpServer.listen(portToTry, () => {
      console.log(`✅ Server is running on port: ${portToTry}`);
    });

    server.on('error', (error) => {
      if (error.code === 'EADDRINUSE') {
        console.warn(`⚠️ Port ${portToTry} is already in use. Trying port ${portToTry + 1}...`);
        startListening(portToTry + 1);
      } else {
        console.error('❌ Server error:', error.message);
        process.exit(1);
      }
    });
  };

  startListening(PORT);
};

startServer().catch((error) => {
  console.error('❌ Failed to start server:', error.message);
  process.exit(1);
});

// Handle unhandled rejections
process.on('unhandledRejection', (reason, promise) => {
  console.error('❌ Unhandled Rejection at:', promise, 'reason:', reason);
});

// Handle uncaught exceptions
process.on('uncaughtException', (error) => {
  console.error('❌ Uncaught Exception:', error);
  process.exit(1);
});