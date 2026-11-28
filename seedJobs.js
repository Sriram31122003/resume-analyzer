const mongoose = require('mongoose');
const dotenv = require('dotenv');
const Job = require('./backend/models/Job');
const connectDB = require('./backend/config/db');

dotenv.config();

const seedJobs = async () => {
  try {
    await connectDB();

    await Job.deleteMany(); // Clear existing jobs

    const jobs = [
      {
        title: 'Frontend Developer',
        company: 'Tech Innovators Inc.',
        location: 'Remote',
        salaryRange: '$70k - $90k',
        experienceLevel: 'Entry Level',
        requiredSkills: ['HTML', 'CSS', 'JavaScript', 'React', 'Git'],
        description: 'We are looking for a passionate Frontend Developer to build beautiful, responsive web applications using React and modern CSS.'
      },
      {
        title: 'Backend Engineer',
        company: 'DataStream LLC',
        location: 'New York, NY',
        salaryRange: '$90k - $120k',
        experienceLevel: 'Mid Level',
        requiredSkills: ['Node.js', 'Express.js', 'MongoDB', 'JavaScript', 'Docker'],
        description: 'Join our backend team to build scalable RESTful APIs. Experience with Node.js and MongoDB is required.'
      },
      {
        title: 'Full Stack Web Developer',
        company: 'Startup Hub',
        location: 'San Francisco, CA',
        salaryRange: '$100k - $140k',
        experienceLevel: 'Senior Level',
        requiredSkills: ['HTML', 'CSS', 'JavaScript', 'React', 'Node.js', 'MongoDB', 'Git'],
        description: 'Seeking a Full Stack Developer to lead our new product initiatives. Must be comfortable across the entire MERN stack.'
      },
      {
        title: 'Data Scientist',
        company: 'AI Research Co',
        location: 'Boston, MA',
        salaryRange: '$110k - $150k',
        experienceLevel: 'Mid Level',
        requiredSkills: ['Python', 'SQL', 'PostgreSQL', 'Docker'],
        description: 'Looking for a Data Scientist to build machine learning models and analyze large datasets.'
      }
    ];

    await Job.insertMany(jobs);
    console.log('Sample jobs successfully inserted into the database!');
    process.exit();
  } catch (error) {
    console.error('Error with data import', error);
    process.exit(1);
  }
};

seedJobs();
