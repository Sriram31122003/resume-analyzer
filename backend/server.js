const express = require('express');
const dotenv = require('dotenv');
const cors = require('cors');
const path = require('path');
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const authRoutes = require('./routes/authRoutes');
const resumeRoutes = require('./routes/resumeRoutes');

dotenv.config({ path: path.resolve(__dirname, '../.env') });

if (!process.env.JWT_SECRET) {
  console.error('JWT_SECRET is missing in .env');
  process.exit(1);
}

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Avoid browser 404 console noise for missing favicon.ico
app.get('/favicon.ico', (req, res) => res.status(204).end());

// Static folder for uploaded files
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Serve the frontend static files
app.use(express.static(path.join(__dirname, '../frontend')));

app.use('/api/auth', authRoutes);
app.use('/api/resume', resumeRoutes);
app.use('/api/jobs', require('./routes/jobRoutes'));
app.use('/api/matches', require('./routes/matchRoutes'));
app.use('/api/admin', require('./routes/adminRoutes'));
app.use('/api/applications', require('./routes/applicationRoutes'));

app.get('/api/health', (req, res) => {
  const readyState = mongoose.connection.readyState;
  res.json({
    status: 'ok',
    database: readyState === 1 ? 'connected' : 'connecting',
    host: mongoose.connection.host || null,
  });
});

app.get('/', (req, res) => {
  res.send('API is running...');
});

// Global error handler (preserves 4xx status codes for upload/validation errors)
app.use((err, req, res, next) => {
  const status = err.code === 'LIMIT_FILE_SIZE'
    ? 413
    : (err.statusCode || err.status || (err.name === 'MulterError' ? 400 : 500));
  console.error('Global Error Handler:', {
    status,
    name: err.name || 'Error',
    code: err.code || null,
    message: err.message
  });
  res.status(status).json({
    code: err.code || null,
    message: err.message || 'Internal Server Error'
  });
});

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  await connectDB({ retry: true, retryDelayMs: 5000 });
  app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
  });
};

startServer();
