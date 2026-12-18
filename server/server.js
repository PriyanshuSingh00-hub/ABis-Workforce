
const express = require('express');
const cors = require('cors');
require('dotenv').config();

const connectDB = require('./config/db');
const authRoutes = require('./routes/authRoutes');
const departmentRoutes = require('./routes/departmentRoutes');
const employeeRoutes = require('./routes/employeeRoutes');
const attendanceRoutes = require('./routes/attendanceRoutes');
const leaveRoutes = require('./routes/leaveRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');
const reportRoutes = require('./routes/reportRoutes');
const settingRoutes = require('./routes/settingRoutes');
const { protect, authorize } = require('./middleware/authMiddleware');
const { notFound, errorHandler } = require('./middleware/errorHandler');

const app = express();

app.use(cors());
app.use(express.json());

app.get('/', (req, res) => {
  res.send('ABIS Workforce API is running!');
});

app.get('/api/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'ABIS Workforce API is healthy',
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/departments', protect, departmentRoutes);
app.use('/api/employees', protect, employeeRoutes);
app.use('/api/attendance', protect, attendanceRoutes);
app.use('/api/leaves', protect, leaveRoutes);
app.use('/api/dashboard', protect, dashboardRoutes);
app.use('/api/reports', protect, reportRoutes);
app.use('/api/settings', protect, authorize('Super Admin'), settingRoutes);

app.use(notFound);
app.use(errorHandler);

const startServer = async () => {
  await connectDB();

  const PORT = process.env.PORT || 5000;
  console.log(`JWT authentication configured: ${Boolean(process.env.JWT_SECRET)}`);

  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
};

startServer();
