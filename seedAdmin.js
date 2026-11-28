const mongoose = require('mongoose');
const dotenv = require('dotenv');
const User = require('./backend/models/User');
const connectDB = require('./backend/config/db');

dotenv.config();

const seedAdmin = async () => {
  try {
    await connectDB();

    const adminEmail = 'admin@careerboost.com';

    // Check if admin exists
    const adminExists = await User.findOne({ email: adminEmail });
    if (adminExists) {
      console.log('Admin user already exists!');
      process.exit(0);
    }

    // Create admin user
    await User.create({
      name: 'System Admin',
      email: adminEmail,
      password: 'adminpassword123',
      role: 'admin'
    });

    console.log(`Admin user created successfully!`);
    console.log(`Email: ${adminEmail}`);
    console.log(`Password: adminpassword123`);
    process.exit(0);
  } catch (error) {
    console.error(`Error: ${error.message}`);
    process.exit(1);
  }
};

seedAdmin();
