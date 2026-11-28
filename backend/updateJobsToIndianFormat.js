const mongoose = require('mongoose');
const dotenv = require('dotenv');
const Job = require('./models/Job');

dotenv.config();

const indianLocations = [
  'Bangalore, KA',
  'Mumbai, MH',
  'Pune, MH',
  'Hyderabad, TS',
  'Chennai, TN',
  'Noida, UP',
  'Gurugram, HR',
  'Remote (India)'
];

const indianSalaries = [
  '₹8L - ₹12L',
  '₹12L - ₹18L',
  '₹15L - ₹22L',
  '₹20L - ₹30L',
  '₹25L - ₹40L',
  '₹10L - ₹15L',
  '₹6L - ₹10L',
  '₹18L - ₹25L',
  '₹30L - ₹50L'
];

const updateDB = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('MongoDB Connected');

    const jobs = await Job.find({});

    for (let job of jobs) {
      // Pick random Indian location and salary
      const randomLoc = indianLocations[Math.floor(Math.random() * indianLocations.length)];
      const randomSal = indianSalaries[Math.floor(Math.random() * indianSalaries.length)];
      
      job.location = randomLoc;
      job.salaryRange = randomSal;
      
      await job.save();
    }

    console.log(`Successfully updated ${jobs.length} jobs to Indian format!`);
    process.exit(0);
  } catch (error) {
    console.error('Error updating data:', error);
    process.exit(1);
  }
};

updateDB();
