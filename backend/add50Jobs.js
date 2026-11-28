const dotenv = require('dotenv');
const Job = require('./models/Job');
const connectDB = require('./config/db');

dotenv.config();

const fiftyJobs = [
  {
    title: 'Senior Frontend Engineer (React)',
    company: 'Razorpay',
    location: 'Bangalore, KA',
    salaryRange: '₹22L - ₹34L',
    experienceLevel: 'Senior Level',
    requiredSkills: ['HTML', 'CSS', 'JavaScript', 'TypeScript', 'React', 'Git'],
    description: 'Build high-throughput checkout dashboards and merchant analytics interfaces using React and TypeScript with strict accessibility and web performance standards.'
  },
  {
    title: 'Backend Platform Engineer (Node.js)',
    company: 'Swiggy',
    location: 'Bangalore, KA',
    salaryRange: '₹20L - ₹30L',
    experienceLevel: 'Mid-Senior Level',
    requiredSkills: ['JavaScript', 'Node.js', 'Express.js', 'MongoDB', 'Redis', 'Docker'],
    description: 'Design resilient order-tracking microservices and low-latency REST APIs handling peak food and quick-commerce traffic across India.'
  },
  {
    title: 'Full Stack Engineer (MERN)',
    company: 'Zerodha',
    location: 'Bangalore, KA',
    salaryRange: '₹18L - ₹28L',
    experienceLevel: 'Mid Level',
    requiredSkills: ['JavaScript', 'React', 'Node.js', 'Express.js', 'PostgreSQL', 'Redis'],
    description: 'Work on investor portfolio tools and back-office automation systems with clean architecture, fast queries, and minimal frontend bloat.'
  },
  {
    title: 'Cloud & DevOps Engineer',
    company: 'Freshworks',
    location: 'Chennai, TN',
    salaryRange: '₹18L - ₹26L',
    experienceLevel: 'Mid Level',
    requiredSkills: ['AWS', 'Docker', 'Kubernetes', 'Linux', 'Jenkins', 'Python'],
    description: 'Automate CI/CD pipelines, container orchestration, and multi-region AWS infrastructure for SaaS customer engagement products.'
  },
  {
    title: 'Python Backend Developer (Django)',
    company: 'Postman',
    location: 'Bangalore, KA',
    salaryRange: '₹20L - ₹32L',
    experienceLevel: 'Mid Level',
    requiredSkills: ['Python', 'Django', 'PostgreSQL', 'Redis', 'Docker', 'Git'],
    description: 'Develop developer collaboration APIs, workspace sync services, and automated background workers in Python and PostgreSQL.'
  },
  {
    title: 'Go Distributed Systems Engineer',
    company: 'PhonePe',
    location: 'Pune, MH',
    salaryRange: '₹25L - ₹40L',
    experienceLevel: 'Senior Level',
    requiredSkills: ['Go', 'Docker', 'Kubernetes', 'Redis', 'MySQL', 'Linux'],
    description: 'Build fault-tolerant payment ledger and reconciliation services in Go engineered for sub-second UPI transaction throughput.'
  },
  {
    title: 'Java Microservices Developer',
    company: 'Flipkart',
    location: 'Bangalore, KA',
    salaryRange: '₹20L - ₹32L',
    experienceLevel: 'Mid-Senior Level',
    requiredSkills: ['Java', 'MySQL', 'Redis', 'Docker', 'Kubernetes', 'Git'],
    description: 'Architect high-scale supply chain and warehouse inventory services in Java backed by distributed caching and relational storage.'
  },
  {
    title: 'Junior Web Developer',
    company: 'Zoho',
    location: 'Chennai, TN',
    salaryRange: '₹6L - ₹10L',
    experienceLevel: 'Entry Level',
    requiredSkills: ['HTML', 'CSS', 'JavaScript', 'Git', 'GitHub'],
    description: 'Collaborate with product designers to craft responsive web pages, reusable UI components, and clean client-side interactions.'
  },
  {
    title: 'Angular Enterprise UI Developer',
    company: 'Infosys Meridian',
    location: 'Pune, MH',
    salaryRange: '₹10L - ₹15L',
    experienceLevel: 'Mid Level',
    requiredSkills: ['HTML', 'CSS', 'TypeScript', 'Angular', 'Git'],
    description: 'Develop modular enterprise banking portals using Angular, TypeScript, and component-driven state management.'
  },
  {
    title: 'Vue.js Product Engineer',
    company: 'BrowserStack',
    location: 'Mumbai, MH',
    salaryRange: '₹18L - ₹26L',
    experienceLevel: 'Mid Level',
    requiredSkills: ['HTML', 'CSS', 'JavaScript', 'Vue.js', 'Node.js', 'Git'],
    description: 'Enhance real-time cross-browser testing consoles and interactive live-session controls using Vue.js and Node.js.'
  },
  {
    title: 'Site Reliability Engineer (SRE)',
    company: 'CRED',
    location: 'Bangalore, KA',
    salaryRange: '₹25L - ₹38L',
    experienceLevel: 'Senior Level',
    requiredSkills: ['Linux', 'AWS', 'Kubernetes', 'Docker', 'Python', 'Go'],
    description: 'Own production observability, incident automation, and cluster reliability across high-traffic fintech workloads.'
  },
  {
    title: 'PHP & Laravel Web Engineer',
    company: 'IndiaMART',
    location: 'Noida, UP',
    salaryRange: '₹8L - ₹14L',
    experienceLevel: 'Mid Level',
    requiredSkills: ['PHP', 'MySQL', 'HTML', 'CSS', 'JavaScript', 'Git'],
    description: 'Maintain and scale B2B marketplace seller portals, search APIs, and catalog management tools in PHP and MySQL.'
  },
  {
    title: 'iOS Developer (Swift)',
    company: 'Zomato',
    location: 'Gurugram, HR',
    salaryRange: '₹20L - ₹32L',
    experienceLevel: 'Mid-Senior Level',
    requiredSkills: ['Swift', 'Git', 'GitHub', 'SQLite'],
    description: 'Craft fluid iOS ordering experiences, live delivery maps, and offline-resilient caching using Swift and SQLite.'
  },
  {
    title: 'Ruby on Rails Backend Engineer',
    company: 'Chargebee',
    location: 'Chennai, TN',
    salaryRange: '₹18L - ₹28L',
    experienceLevel: 'Mid Level',
    requiredSkills: ['Ruby', 'PostgreSQL', 'Redis', 'Docker', 'Git'],
    description: 'Build subscription billing engines, webhook dispatchers, and invoicing workflows with Ruby and PostgreSQL.'
  },
  {
    title: 'Systems Software Engineer (C++)',
    company: 'NVIDIA India',
    location: 'Hyderabad, TS',
    salaryRange: '₹28L - ₹45L',
    experienceLevel: 'Senior Level',
    requiredSkills: ['C', 'C++', 'Linux', 'Python', 'Git'],
    description: 'Optimize low-level compute runtimes, memory allocators, and diagnostic tooling in modern C++ on Linux.'
  },
  {
    title: 'Embedded Firmware Developer (C)',
    company: 'Ola Electric',
    location: 'Bangalore, KA',
    salaryRange: '₹14L - ₹22L',
    experienceLevel: 'Mid Level',
    requiredSkills: ['C', 'C++', 'Linux', 'Python', 'Git'],
    description: 'Develop real-time vehicle telemetry firmware, diagnostic interfaces, and automated hardware-in-loop test scripts.'
  },
  {
    title: 'Flask API & Automation Engineer',
    company: 'Meesho',
    location: 'Bangalore, KA',
    salaryRange: '₹14L - ₹22L',
    experienceLevel: 'Mid Level',
    requiredSkills: ['Python', 'Flask', 'MySQL', 'Redis', 'Docker'],
    description: 'Create internal catalog moderation APIs and lightweight Python microservices powered by Flask and Redis.'
  },
  {
    title: 'Database Reliability Engineer',
    company: 'Paytm',
    location: 'Noida, UP',
    salaryRange: '₹20L - ₹30L',
    experienceLevel: 'Senior Level',
    requiredSkills: ['MySQL', 'PostgreSQL', 'MongoDB', 'Redis', 'Linux'],
    description: 'Tune query plans, manage zero-downtime schema migrations, and oversee replication across MySQL, PostgreSQL, and MongoDB.'
  },
  {
    title: 'Azure Cloud Infrastructure Engineer',
    company: 'HCLTech',
    location: 'Noida, UP',
    salaryRange: '₹12L - ₹18L',
    experienceLevel: 'Mid Level',
    requiredSkills: ['Azure', 'Docker', 'Kubernetes', 'Linux', 'Jenkins', 'Git'],
    description: 'Provision enterprise cloud landing zones on Microsoft Azure with automated Jenkins pipelines and container security.'
  },
  {
    title: 'Full Stack TypeScript Developer',
    company: 'Groww',
    location: 'Bangalore, KA',
    salaryRange: '₹20L - ₹32L',
    experienceLevel: 'Mid-Senior Level',
    requiredSkills: ['TypeScript', 'React', 'Node.js', 'Express.js', 'PostgreSQL', 'Git'],
    description: 'Deliver mutual fund and equities analytics experiences end-to-end with shared TypeScript contracts and PostgreSQL.'
  },
  {
    title: 'Backend Developer (Java & Oracle)',
    company: 'TCS Digital',
    location: 'Mumbai, MH',
    salaryRange: '₹10L - ₹16L',
    experienceLevel: 'Mid Level',
    requiredSkills: ['Java', 'Oracle', 'MySQL', 'Git', 'Linux'],
    description: 'Implement core banking ledger integrations and batch settlement services in Java with Oracle and MySQL databases.'
  },
  {
    title: 'Lead React & Design Systems Engineer',
    company: 'Nykaa',
    location: 'Mumbai, MH',
    salaryRange: '₹25L - ₹38L',
    experienceLevel: 'Lead Level',
    requiredSkills: ['HTML', 'CSS', 'JavaScript', 'TypeScript', 'React', 'GitHub'],
    description: 'Own the multi-brand React design system, storefront performance budgets, and automated visual regression workflows.'
  },
  {
    title: 'Platform Backend Engineer (Go + AWS)',
    company: 'Dream11',
    location: 'Mumbai, MH',
    salaryRange: '₹28L - ₹45L',
    experienceLevel: 'Senior Level',
    requiredSkills: ['Go', 'AWS', 'Redis', 'MySQL', 'Docker', 'Kubernetes'],
    description: 'Scale real-time leaderboard ingestion and contest scoring services to tens of millions of concurrent users.'
  },
  {
    title: 'Python Data Platform Engineer',
    company: 'InMobi',
    location: 'Bangalore, KA',
    salaryRange: '₹18L - ₹28L',
    experienceLevel: 'Mid Level',
    requiredSkills: ['Python', 'PostgreSQL', 'AWS', 'Docker', 'Linux'],
    description: 'Build high-volume ad-attribution pipelines, scheduled ETL jobs, and analytics APIs on AWS.'
  },
  {
    title: 'Graduate Software Engineer (Full Stack)',
    company: 'Wipro',
    location: 'Hyderabad, TS',
    salaryRange: '₹6L - ₹9L',
    experienceLevel: 'Entry Level',
    requiredSkills: ['Java', 'HTML', 'CSS', 'JavaScript', 'MySQL', 'Git'],
    description: 'Join a rotational engineering cohort building internal portals, REST endpoints, and responsive web dashboards.'
  },
  {
    title: 'Node.js & MongoDB API Developer',
    company: 'Cure.fit',
    location: 'Bangalore, KA',
    salaryRange: '₹15L - ₹23L',
    experienceLevel: 'Mid Level',
    requiredSkills: ['Node.js', 'Express.js', 'MongoDB', 'JavaScript', 'Redis', 'AWS'],
    description: 'Build fitness class booking APIs, membership state machines, and notification triggers using Node.js and MongoDB.'
  },
  {
    title: 'DevSecOps & CI/CD Engineer',
    company: 'Druva',
    location: 'Pune, MH',
    salaryRange: '₹20L - ₹30L',
    experienceLevel: 'Mid-Senior Level',
    requiredSkills: ['AWS', 'Docker', 'Kubernetes', 'Jenkins', 'Python', 'Linux'],
    description: 'Harden container build pipelines, automate vulnerability gates in Jenkins, and manage multi-account AWS security posture.'
  },
  {
    title: 'Junior Python & Flask Developer',
    company: 'Gupshup',
    location: 'Mumbai, MH',
    salaryRange: '₹7L - ₹11L',
    experienceLevel: 'Entry Level',
    requiredSkills: ['Python', 'Flask', 'MongoDB', 'Git', 'GitHub'],
    description: 'Develop conversational messaging webhooks, bot connectors, and campaign analytics endpoints in Python.'
  },
  {
    title: 'Senior Java Backend Architect',
    company: 'Cognizant',
    location: 'Chennai, TN',
    salaryRange: '₹26L - ₹40L',
    experienceLevel: 'Lead Level',
    requiredSkills: ['Java', 'PostgreSQL', 'Oracle', 'Docker', 'Kubernetes', 'AWS'],
    description: 'Lead cloud modernization of legacy enterprise monoliths into containerized Java microservices on AWS.'
  },
  {
    title: 'Frontend Performance Engineer',
    company: 'ShareChat',
    location: 'Bangalore, KA',
    salaryRange: '₹20L - ₹30L',
    experienceLevel: 'Mid-Senior Level',
    requiredSkills: ['HTML', 'CSS', 'JavaScript', 'React', 'TypeScript', 'Git'],
    description: 'Optimize mobile-web creator feeds, media lazy-loading, and bundle splitting for low-bandwidth Indian networks.'
  },
  {
    title: 'PostgreSQL & GraphQL Backend Engineer',
    company: 'Hasura',
    location: 'Remote (India)',
    salaryRange: '₹22L - ₹36L',
    experienceLevel: 'Mid-Senior Level',
    requiredSkills: ['PostgreSQL', 'TypeScript', 'Node.js', 'Docker', 'Kubernetes', 'Git'],
    description: 'Build schema introspection connectors, query-compiler plugins, and cloud control-plane APIs.'
  },
  {
    title: 'Linux Kernel & Infrastructure Engineer',
    company: 'Red Hat India',
    location: 'Pune, MH',
    salaryRange: '₹22L - ₹35L',
    experienceLevel: 'Senior Level',
    requiredSkills: ['C', 'Linux', 'Python', 'Docker', 'Kubernetes', 'Git'],
    description: 'Contribute to container runtime tooling, kernel networking diagnostics, and automated Linux regression suites.'
  },
  {
    title: 'Vue.js & Django Full Stack Developer',
    company: 'Zolve',
    location: 'Bangalore, KA',
    salaryRange: '₹16L - ₹24L',
    experienceLevel: 'Mid Level',
    requiredSkills: ['Python', 'Django', 'Vue.js', 'PostgreSQL', 'JavaScript', 'Git'],
    description: 'Deliver cross-border fintech onboarding flows combining Django REST services with a responsive Vue.js frontend.'
  },
  {
    title: 'QA Automation Engineer (Python & JS)',
    company: 'MakeMyTrip',
    location: 'Gurugram, HR',
    salaryRange: '₹12L - ₹18L',
    experienceLevel: 'Mid Level',
    requiredSkills: ['Python', 'JavaScript', 'Java', 'Jenkins', 'Git', 'Linux'],
    description: 'Build end-to-end API and UI test suites integrated into Jenkins CI pipelines for flight and hotel booking flows.'
  },
  {
    title: 'React Native / Web UI Engineer',
    company: 'Urban Company',
    location: 'Gurugram, HR',
    salaryRange: '₹18L - ₹28L',
    experienceLevel: 'Mid Level',
    requiredSkills: ['JavaScript', 'TypeScript', 'React', 'HTML', 'CSS', 'Git'],
    description: 'Build partner scheduling portals and customer service booking flows with shared TypeScript and React libraries.'
  },
  {
    title: 'Cloud Migration Engineer (Azure & AWS)',
    company: 'Accenture India',
    location: 'Hyderabad, TS',
    salaryRange: '₹14L - ₹22L',
    experienceLevel: 'Mid Level',
    requiredSkills: ['AWS', 'Azure', 'Docker', 'Linux', 'Python', 'Git'],
    description: 'Migrate enterprise workloads across AWS and Azure with repeatable containerization and automated smoke tests.'
  },
  {
    title: 'Associate Backend Engineer (Node.js)',
    company: 'RazorpayX',
    location: 'Remote (India)',
    salaryRange: '₹10L - ₹15L',
    experienceLevel: 'Entry Level',
    requiredSkills: ['JavaScript', 'Node.js', 'Express.js', 'MySQL', 'Git'],
    description: 'Work alongside senior engineers to build business banking payout webhooks, ledger audits, and merchant APIs.'
  },
  {
    title: 'Full Stack Engineer (Angular + Java)',
    company: 'Oracle India',
    location: 'Hyderabad, TS',
    salaryRange: '₹18L - ₹28L',
    experienceLevel: 'Mid-Senior Level',
    requiredSkills: ['Java', 'Angular', 'TypeScript', 'Oracle', 'Docker', 'Git'],
    description: 'Design cloud enterprise resource consoles backed by Java REST services and Oracle autonomous databases.'
  },
  {
    title: 'PHP & WordPress Platform Developer',
    company: 'rtCamp',
    location: 'Remote (India)',
    salaryRange: '₹10L - ₹16L',
    experienceLevel: 'Mid Level',
    requiredSkills: ['PHP', 'HTML', 'CSS', 'JavaScript', 'MySQL', 'Git'],
    description: 'Build high-scale editorial publishing platforms, custom PHP plugins, and edge-cached MySQL queries.'
  },
  {
    title: 'SwiftUI Mobile Platform Engineer',
    company: 'CRED',
    location: 'Bangalore, KA',
    salaryRange: '₹24L - ₹38L',
    experienceLevel: 'Senior Level',
    requiredSkills: ['Swift', 'SQLite', 'Git', 'GitHub'],
    description: 'Craft high-frame-rate Swift animations, secure local persistence, and modular iOS app architecture.'
  },
  {
    title: 'C++ Quant & Low-Latency Developer',
    company: 'Tower Research India',
    location: 'Gurugram, HR',
    salaryRange: '₹35L - ₹55L',
    experienceLevel: 'Senior Level',
    requiredSkills: ['C++', 'C', 'Python', 'Linux', 'Git'],
    description: 'Engineer ultra-low-latency market data feeds and deterministic execution components on tuned Linux hosts.'
  },
  {
    title: 'Django & React SaaS Engineer',
    company: 'LeadSquared',
    location: 'Bangalore, KA',
    salaryRange: '₹14L - ₹22L',
    experienceLevel: 'Mid Level',
    requiredSkills: ['Python', 'Django', 'React', 'PostgreSQL', 'Redis', 'AWS'],
    description: 'Build CRM workflow automation builders, bulk lead importers, and real-time analytics widgets.'
  },
  {
    title: 'Kubernetes Platform Specialist',
    company: 'Nutanix India',
    location: 'Pune, MH',
    salaryRange: '₹24L - ₹36L',
    experienceLevel: 'Senior Level',
    requiredSkills: ['Kubernetes', 'Docker', 'Go', 'Linux', 'Python', 'Git'],
    description: 'Develop multi-cluster Kubernetes operators, storage CSI drivers, and automated upgrade orchestration.'
  },
  {
    title: 'Junior SQL & Backend Support Engineer',
    company: 'LTIMindtree',
    location: 'Mumbai, MH',
    salaryRange: '₹6L - ₹9L',
    experienceLevel: 'Entry Level',
    requiredSkills: ['MySQL', 'PostgreSQL', 'Python', 'Linux', 'Git'],
    description: 'Write analytical SQL queries, automate database health checks in Python, and support staging deployments.'
  },
  {
    title: 'Ruby Automation & Platform Developer',
    company: 'BrowserStack',
    location: 'Remote (India)',
    salaryRange: '₹16L - ₹24L',
    experienceLevel: 'Mid Level',
    requiredSkills: ['Ruby', 'Linux', 'Docker', 'MySQL', 'Git'],
    description: 'Automate device-farm provisioning, test runner orchestration, and diagnostic log collection in Ruby.'
  },
  {
    title: 'Express.js & TypeScript Microservices Dev',
    company: 'Cars24',
    location: 'Gurugram, HR',
    salaryRange: '₹16L - ₹25L',
    experienceLevel: 'Mid Level',
    requiredSkills: ['TypeScript', 'Node.js', 'Express.js', 'MongoDB', 'Redis', 'AWS'],
    description: 'Build vehicle inspection scheduling APIs, dynamic pricing integrations, and dealer inventory services.'
  },
  {
    title: 'AI Tooling & Python Backend Engineer',
    company: 'Krutrim',
    location: 'Bangalore, KA',
    salaryRange: '₹24L - ₹38L',
    experienceLevel: 'Mid-Senior Level',
    requiredSkills: ['Python', 'Flask', 'PostgreSQL', 'Redis', 'Docker', 'Kubernetes'],
    description: 'Build inference gateway APIs, prompt-routing middleware, and usage metering services in Python.'
  },
  {
    title: 'Frontend Accessibility & UI Engineer',
    company: 'Atlassian India',
    location: 'Bangalore, KA',
    salaryRange: '₹26L - ₹42L',
    experienceLevel: 'Senior Level',
    requiredSkills: ['HTML', 'CSS', 'JavaScript', 'TypeScript', 'React', 'Git'],
    description: 'Deliver WCAG-compliant collaborative editors, keyboard navigation frameworks, and resilient React components.'
  },
  {
    title: 'Build & Release Engineer (Jenkins)',
    company: 'Persistent Systems',
    location: 'Pune, MH',
    salaryRange: '₹11L - ₹17L',
    experienceLevel: 'Mid Level',
    requiredSkills: ['Jenkins', 'Git', 'GitHub', 'Docker', 'Linux', 'Azure'],
    description: 'Maintain multi-branch Jenkinsfiles, artifact signing, and reproducible Docker release builds across teams.'
  },
  {
    title: 'Full Stack Developer (Vue + Node.js)',
    company: 'Postman',
    location: 'Remote (India)',
    salaryRange: '₹18L - ₹28L',
    experienceLevel: 'Mid Level',
    requiredSkills: ['JavaScript', 'Vue.js', 'Node.js', 'Express.js', 'MongoDB', 'Git'],
    description: 'Build collaborative API documentation portals, live schema previews, and team workspace permissions.'
  }
];

const add50Jobs = async () => {
  try {
    await connectDB();

    const beforeCount = await Job.countDocuments();
    const inserted = await Job.insertMany(fiftyJobs);
    const afterCount = await Job.countDocuments();

    console.log(`Jobs before insert: ${beforeCount}`);
    console.log(`Inserted new jobs: ${inserted.length}`);
    console.log(`Total jobs in DB now: ${afterCount}`);
    process.exit(0);
  } catch (error) {
    console.error('Error adding 50 jobs:', error);
    process.exit(1);
  }
};

add50Jobs();
