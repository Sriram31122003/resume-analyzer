const mongoose = require('mongoose');
const dotenv = require('dotenv');
const Job = require('./models/Job');

dotenv.config();

const jobsToInsert = [
  {
    title: 'Senior React Developer',
    company: 'TechCorp Solutions',
    location: 'Remote',
    salaryRange: '$120k - $150k',
    experienceLevel: 'Senior',
    requiredSkills: ['React', 'JavaScript', 'TypeScript', 'Redux', 'Node.js', 'CSS', 'HTML'],
    description: 'We are looking for a Senior React Developer to lead our frontend architecture. You will be responsible for building complex, highly interactive web applications using React and TypeScript.'
  },
  {
    title: 'Python Backend Engineer',
    company: 'DataFlow Inc',
    location: 'New York, NY',
    salaryRange: '$110k - $140k',
    experienceLevel: 'Mid-Level',
    requiredSkills: ['Python', 'Django', 'PostgreSQL', 'Docker', 'AWS', 'REST APIs'],
    description: 'Join our data-driven backend team! You will build scalable microservices in Python using Django, and deploy them on AWS using Docker.'
  },
  {
    title: 'Full Stack Developer',
    company: 'StartupX',
    location: 'San Francisco, CA',
    salaryRange: '$100k - $130k',
    experienceLevel: 'Mid-Level',
    requiredSkills: ['JavaScript', 'Node.js', 'Express', 'MongoDB', 'React', 'Git'],
    description: 'We need a versatile Full Stack Developer who is comfortable working across the entire MERN stack. You will build features from the database level all the way to the UI.'
  },
  {
    title: 'DevOps Engineer',
    company: 'CloudNet',
    location: 'Remote',
    salaryRange: '$130k - $160k',
    experienceLevel: 'Senior',
    requiredSkills: ['AWS', 'Kubernetes', 'Docker', 'Terraform', 'CI/CD', 'Linux', 'Python'],
    description: 'Looking for a DevOps expert to manage our AWS infrastructure. You will write infrastructure as code using Terraform and manage our Kubernetes clusters.'
  },
  {
    title: 'Data Scientist',
    company: 'AnalyticsAI',
    location: 'Boston, MA',
    salaryRange: '$115k - $145k',
    experienceLevel: 'Mid-Level',
    requiredSkills: ['Python', 'Machine Learning', 'SQL', 'Pandas', 'Scikit-Learn', 'TensorFlow'],
    description: 'We are seeking a Data Scientist to build predictive models and analyze large datasets. Strong Python and SQL skills are required.'
  },
  {
    title: 'UI/UX Designer',
    company: 'Creative Studio',
    location: 'Austin, TX',
    salaryRange: '$90k - $120k',
    experienceLevel: 'Mid-Level',
    requiredSkills: ['Figma', 'Adobe XD', 'UI Design', 'Wireframing', 'CSS', 'HTML'],
    description: 'Design beautiful, intuitive user interfaces for our web and mobile applications. You will work closely with frontend developers to bring your designs to life.'
  },
  {
    title: 'Android Developer',
    company: 'MobileFirst',
    location: 'Remote',
    salaryRange: '$105k - $135k',
    experienceLevel: 'Mid-Level',
    requiredSkills: ['Kotlin', 'Java', 'Android SDK', 'REST APIs', 'Git'],
    description: 'Join our mobile team to build high-performance Android applications using Kotlin. Experience with consuming REST APIs and modern Android architectures is a must.'
  },
  {
    title: 'Cybersecurity Analyst',
    company: 'SecureBank',
    location: 'Chicago, IL',
    salaryRange: '$110k - $140k',
    experienceLevel: 'Mid-Level',
    requiredSkills: ['Cybersecurity', 'Network Security', 'Linux', 'Python', 'Penetration Testing'],
    description: 'Protect our infrastructure from cyber threats. You will conduct penetration testing, monitor network traffic, and implement security protocols.'
  },
  {
    title: 'Cloud Architect',
    company: 'Enterprise Solutions',
    location: 'Seattle, WA',
    salaryRange: '$150k - $180k',
    experienceLevel: 'Lead/Manager',
    requiredSkills: ['AWS', 'Azure', 'System Design', 'Microservices', 'Kubernetes', 'Python'],
    description: 'Lead the architectural design of our cloud-native platforms. You will design highly available, scalable microservices architectures across AWS and Azure.'
  },
  {
    title: 'Junior Frontend Developer',
    company: 'WebWorks',
    location: 'Remote',
    salaryRange: '$70k - $90k',
    experienceLevel: 'Junior',
    requiredSkills: ['HTML', 'CSS', 'JavaScript', 'React'],
    description: 'Great opportunity for a junior developer to join a fast-paced agency! You will build responsive landing pages and UI components using HTML, CSS, JavaScript, and basic React.'
  }
];

const seedDB = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('MongoDB Connected');

    await Job.insertMany(jobsToInsert);
    console.log('10 jobs successfully added!');

    process.exit(0);
  } catch (error) {
    console.error('Error seeding data:', error);
    process.exit(1);
  }
};

seedDB();
