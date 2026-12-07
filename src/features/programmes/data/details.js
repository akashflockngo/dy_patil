// Programme and school details for the detail pages. Every fact here comes from the university's
// official pages (https://dypatiluniversitypune.edu.in/), read on 6 December 2026; the page each one
// came from is in `source`. Descriptions are paraphrased, not copied. Where the official page gives
// two different figures (fees or intake), both are kept and the difference is stated in `notes`.
// Fields the official page does not state are left out rather than filled in.
//
// Loaded only with the detail pages (a separate chunk), so it costs the home page nothing.

const SITE = 'https://dypatiluniversitypune.edu.in';
export const CHECKED_ON = '6 December 2026';

export const SCHOOL_DETAILS = {
  arch: {
    tagline: 'B.Arch, M.Arch in Environmental Architecture and Ph.D, approved by the Council of Architecture.',
    overview:
      'The School of Architecture teaches architecture with a focus on sustainability and innovation. It offers the five-year B.Arch, a two-year M.Arch in Environmental Architecture and doctoral research, all approved by the Council of Architecture.',
    approvals: ['Council of Architecture (COA), New Delhi'],
    people: [{ name: 'Prof. Ar. Shraddha Samudra', role: 'Head of the Institute (in charge)' }],
    photo: '/media/campus/c5.jpg',
    source: `${SITE}/school-of-architecture-pune`
  },
  design: {
    tagline: 'A four-year B.Des and a two-year M.Des, taught through studio projects and industry internships.',
    overview:
      'The School of Design is built around studio projects, live collaborations with industry and internships, close to the MIDC industrial area. It offers the four-year B.Des and the two-year M.Des.',
    photo: '/media/campus/c3.jpg',
    source: `${SITE}/school-of-design-pune`
  },
  engg: {
    tagline: 'B.Tech, M.Tech and Ph.D programmes approved by AICTE.',
    overview:
      'The School of Engineering & Technology offers B.Tech, M.Tech and Ph.D programmes approved by AICTE, with an emphasis on interdisciplinary work, labs and workshops on campus.',
    approvals: ['All India Council for Technical Education (AICTE)'],
    people: [
      { name: 'Dr. Pooja Sharma', role: 'Associate Professor, Head Academics' },
      { name: 'Prof. Shakil Tamboli', role: 'Head, CSE (AIML) & AIDS' },
      { name: 'Dr. Moresh Mukhedkar', role: 'Head, Civil Engineering' }
    ],
    photo: '/media/life/mentoring.jpg',
    source: `${SITE}/school-of-engineering-pune`
  },
  hosp: {
    tagline: 'BBA programmes in Hospitality Studies and Culinary Management, with 20 weeks of industrial training.',
    overview:
      'The School of Hospitality & Tourism Studies prepares students for hotels, restaurants and the wider hospitality industry through Hospitality Studies and Culinary Management programmes with a 20-week industrial training semester.',
    people: [
      { name: 'Dr. Girish Deore', role: 'Dean' },
      { name: 'Prof. Anup Dumbre', role: 'Head of Academics' }
    ],
    photo: '/media/life/cafeteria.jpg',
    source: `${SITE}/school-of-hospitality-pune`
  },
  law: {
    tagline: 'BBA-LLB and LLB, approved by the Bar Council of India.',
    overview:
      'The School of Law offers the five-year BBA-LLB and the three-year LLB, both approved by the Bar Council of India. Teaching uses case studies, debates, moot courts, internships and time with law firms.',
    approvals: ['Bar Council of India (BCI), New Delhi'],
    people: [{ name: 'Prof. Dr. Rohan Das', role: 'Principal (in charge)' }],
    photo: '/media/convocation/v5.jpg',
    source: `${SITE}/school-of-law-pune`
  },
  mgmt: {
    tagline: 'BBA, BCA, MBA and MCA, approved by AICTE and UGC.',
    overview:
      'The School of Management offers BBA, BCA, MBA and MCA programmes approved by AICTE and UGC, taught through case studies and industry partnerships.',
    approvals: ['AICTE', 'University Grants Commission (UGC)'],
    people: [
      { name: 'Prof. Dr. Pranav Ranjan', role: 'Head of the Institute' },
      { name: 'Dr. Mohmad Altaf Tali', role: 'HOD, BBA & MBA' },
      { name: 'Dr. Sunita Jadhav', role: 'HOD, BCA & MCA' }
    ],
    photo: '/media/convocation/v4.jpg',
    source: `${SITE}/school-of-management-pune`
  },
  pharm: {
    tagline: 'B.Pharm and D.Pharm, approved by the Pharmacy Council of India, since 2019.',
    overview:
      'The School of Pharmacy was established in 2019. Its B.Pharm and D.Pharm programmes are approved by the Pharmacy Council of India; the diploma is equivalenced by MSBTE, Mumbai.',
    approvals: ['Pharmacy Council of India (PCI), New Delhi', 'MSBTE, Mumbai (D.Pharm equivalence)'],
    people: [
      { name: 'Prof. Dr. Sunil L. Harer', role: 'Principal' },
      { name: 'Dr. Atul A. Deshmukh', role: 'Head, School of Pharmacy' }
    ],
    photo: '/media/campus/c7.jpg',
    source: `${SITE}/school-of-pharmacy-pune`
  }
};

// shared lists that several official pages repeat word for word
const ENGG_HIGHLIGHTS = [
  'AICTE-approved programme',
  'Syllabus renewed every year with industry input (choice-based credit system)',
  'Certifications through edX, Coursera, NASSCOM, NPTEL and Swayam',
  'Freshman orientation, finishing school, competency mapping and behavioural boot camps',
  'Centre for Academic Excellence with an Industry 4.0 focus',
  'Blended teaching on a learning management system',
  'Career services and placement assistance',
  'Centre for Entrepreneurship, Innovation and Incubation (CEII) for start-ups',
  'Nine student clubs on a residential campus'
];
const BTECH_ELIGIBILITY = [
  '10+2 with Physics and Mathematics compulsory, plus one of Chemistry, Biotechnology, a technical vocational subject, Computer Science or IT, with at least 45% (40% for reserved categories)',
  'Or a three-year diploma with at least 45%, subject to seat availability',
  'Or the IB Diploma with at least 24 credits',
  'Or a B.Sc with at least 50% (45% for backward class and PwD candidates)'
];
const BTECH_ENTRANCE = ['A non-zero score in MHT-CET, JEE (Main), PERA CET or CUET'];
const CSE_CAREERS = [
  'Software Developer',
  'Database Administrator',
  'Computer Hardware Engineer',
  'Computer Systems Analyst',
  'Computer Network Architect',
  'Information Security Analyst',
  'Computer Programmer'
];
const IST_HIGHLIGHTS = [
  'Delivered with Intellipaat School of Technology',
  'Live classes by IIT faculty, with certification (as described on the official page)',
  'Teaching by industry faculty, on a curriculum the university describes as planned for 2029 and beyond',
  '18 months of internships',
  'Visits to international tech hubs and to large technology firms and start-ups',
  'Scholarships for deserving candidates',
  'Residential campus'
];
const ARCH_HIGHLIGHTS = [
  'B.Arch, M.Arch (Environment) and Ph.D approved by the Council of Architecture',
  'Syllabus updated every year with industry input (choice-based credit system)',
  'Teaching delivered through a learning management system',
  'Certifications with Adobe, edX, Coursera, NPTEL and Swayam',
  'Orientation, finishing school and competency mapping',
  'Green building certifications, and the UN Sustainable Development Goals in the curriculum',
  'Support from the Centre for Entrepreneurship, Innovation and Incubation to start a practice'
];
const PHARM_HIGHLIGHTS = [
  'Freshman orientation and induction',
  'Competency mapping and behavioural labs',
  'Outreach and immersion programmes',
  'Centre for Academic Excellence',
  'Certifications through edX, Coursera, NASSCOM, NPTEL and Swayam',
  'Collaborations with universities and the pharmaceutical industry',
  'MOUs with hospitals'
];
const PHARM_CAREERS = [
  'Community Pharmacist',
  'Pharmaceutical Researcher',
  'Clinical Pharmacist',
  'Industry Consultant',
  'Academician',
  'Regulatory Affairs Specialist'
];
const PHD_ELIGIBILITY = [
  "A master's degree with at least 55% marks (5% relaxation for reserved categories, EWS and PwD candidates as per rules)",
  'A qualifying national test such as UGC-NET/JRF, CSIR-NET, SLET or GATE, or an M.Phil',
  'A research proposal and an interview'
];
const HOSTEL = { label: 'Hostel (per year, food extra)', value: 'Triple ₹60,000, double ₹65,000, single ₹70,000' };

export const PROGRAMME_DETAILS = {
  'b-arch': {
    full: 'Bachelor of Architecture',
    duration: '5 years',
    intake: '40',
    approval: 'COA',
    overview:
      'A five-year professional degree in architecture built on design studio, building technology and professional training, approved by the Council of Architecture.',
    eligibility: [
      '10+2 with Physics and Mathematics as compulsory subjects plus one other listed subject, with at least 45% aggregate',
      'Or a 10+3 diploma with Mathematics, with at least 45%'
    ],
    entrance: ['A valid architecture aptitude score: NATA (Council of Architecture) or the JEE architecture paper conducted by NTA'],
    highlights: ARCH_HIGHLIGHTS,
    structure: ['Professional training in semester VIII', 'About 31 credits per semester'],
    fees: [
      { label: 'Annual fee', value: '₹1,50,000' },
      { label: 'Full programme', value: '₹7,50,000' },
      { label: 'Application fee', value: '₹1,000' }
    ],
    notes: ['The official page gives the intake as 40 in its overview and 20 in its admissions section.'],
    source: `${SITE}/bachelor-of-architecture-pune.php`
  },
  'm-arch': {
    full: 'Master of Architecture in Environmental Architecture',
    duration: '2 years',
    intake: '20',
    approval: 'COA',
    overview:
      'A two-year postgraduate degree in environmental architecture: environmental design studios, thermal, lighting and acoustic analysis, 60 working days of professional practice and a dissertation in the final semester.',
    eligibility: [
      'Indian nationals with a B.Arch and at least 50% aggregate (45% for backward class and PwD candidates from Maharashtra)',
      'International, OCI and PIO applicants should contact the admissions office'
    ],
    entrance: ['Qualifying marks in MAH-M.Arch-CET or an equivalent test'],
    specialisations: ['Environmental Architecture'],
    highlights: ARCH_HIGHLIGHTS,
    fees: [
      { label: 'Annual fee', value: '₹1,75,000' },
      { label: 'Application fee', value: '₹1,200' }
    ],
    source: `${SITE}/master-of-architecture-pune.php`
  },
  'phd-architecture': {
    full: 'Doctor of Philosophy in Architecture',
    approval: 'COA',
    overview:
      'Doctoral research in architecture, with research directions including sustainable design, urban planning and new technologies in practice.',
    eligibility: PHD_ELIGIBILITY,
    careers: ['Academia', 'Architecture and design firms', 'Government and urban planning bodies', 'Cultural institutions', 'Independent consultancy'],
    fees: [
      { label: 'Academic fee (per year)', value: '₹1,00,000' },
      { label: 'University deposit (refundable)', value: '₹5,000' }
    ],
    source: `${SITE}/phd-in-architecture.php`
  },
  'b-des': {
    full: 'Bachelor of Design',
    duration: '4 years',
    intake: '40',
    overview:
      'A four-year undergraduate design degree built on studio projects and industry collaboration, with specialisations in communication, interior and industrial design.',
    eligibility: [
      '12th (HSC) pass in any stream from a recognised board with English, with at least 45% (40% for reserved categories from Maharashtra); creative aptitude preferred',
      'Or a diploma in Engineering or Technology with at least 45%',
      'Indian nationals'
    ],
    entrance: ['Qualification in UCEED, NID or an equivalent design entrance test; the university also considers its own written test and co-curricular record'],
    specialisations: [
      'Communication Design: Animation & VFX, UI/UX, Visual Communication',
      'Interior Space & Furniture Design',
      'Industrial Design'
    ],
    fees: [
      { label: 'Annual fee, Communication Design tracks', value: '₹2,50,000' },
      { label: 'Annual fee, Interior Space & Furniture or Industrial Design', value: '₹2,50,000' }
    ],
    notes: [
      'The official page states an intake of 120; the university home page lists 40.',
      'The page lists specialisations in more than one way (one section names Filmmaking, Animation, Graphic Design and UI/UX); the list above follows its fee and brochure sections.'
    ],
    source: `${SITE}/bachelor-of-design-pune.php`
  },
  'm-des': {
    full: 'Master of Design',
    duration: '2 years',
    intake: '20',
    overview:
      'A two-year postgraduate design degree centred on research, industry projects, technology and sustainability, for careers in UX, visual communication and interior design.',
    eligibility: [
      "Indian nationals with a relevant bachelor's degree",
      'A well-documented portfolio',
      'Selection considers the portfolio, co-curricular achievements, school marks and a personal interview'
    ],
    entrance: ['A valid UCEED, NID or equivalent score'],
    specialisations: ['Interaction Design (UI/UX)', 'Visual Communication Design', 'Furniture Design and Interior Design'],
    highlights: [
      'Advanced research and development',
      'Collaborative projects with industry',
      'Integration of current design technology',
      'Sustainability and social impact'
    ],
    careers: ['Creative Director', 'UX Strategist', 'Interior Design Consultant', 'UX/UI Designer', 'Visual Communication Designer'],
    fees: [
      { label: 'Annual fee, Interaction Design (UI/UX)', value: '₹2,00,000' },
      { label: 'Application fee', value: '₹1,000' }
    ],
    notes: ['The programme page states an intake of 30; the school page lists 20.'],
    source: `${SITE}/master-of-design-pune.php`
  },
  'btech-computer-science-engineering': {
    full: 'B.Tech in Computer Science & Engineering',
    duration: '4 years',
    approval: 'AICTE',
    mode: 'Full time',
    overview:
      'A four-year engineering degree in computing, from programming and systems to networks, with options towards analytics, machine learning, network and information security, and artificial intelligence.',
    eligibility: [...BTECH_ELIGIBILITY.slice(0, 1), 'Or a three-year diploma with at least 45%, subject to seat availability, having appeared for JEE, MHT-CET or PERA CET with a non-zero score', ...BTECH_ELIGIBILITY.slice(2)],
    entrance: BTECH_ENTRANCE,
    specialisations: ['Computer Engineering', 'Network and Information Security', 'Artificial Intelligence'],
    highlights: ENGG_HIGHLIGHTS,
    careers: CSE_CAREERS,
    placements: {
      stats: [
        ['Batch placed', '40%'],
        ['Highest package', '₹10.2 LPA'],
        ['Median package', '₹5.2 LPA'],
        ['Average package', '₹4.5 LPA']
      ],
      recruiters: ['TCS', 'Infosys', 'Capgemini', 'Wipro', 'Accenture', 'Persistent Systems', 'Virtusa', 'NTT Data', 'FIS', 'KPIT', 'Hexaware'],
      note: 'As published on the programme page; the batch year is not stated.'
    },
    fees: [{ label: 'Annual fee', value: '₹3,25,000' }, HOSTEL, { label: 'Application fee', value: '₹1,000' }],
    notes: [
      'The official page shows two fee figures: ₹3,25,000 a year in its fee-structure section and ₹2,00,000 a year (₹8,00,000 in total) in its course-fee section.',
      'Intake is given as 60 per track (30 for AI) in one section and 180 in another.'
    ],
    source: `${SITE}/btech-in-computer-engineering-pune.php`
  },
  'btech-cse-cyber-security': {
    full: 'B.Tech in Computer Science & Engineering (Cyber Security)',
    duration: '4 years',
    approval: 'AICTE',
    overview:
      'A four-year engineering degree in computing with a cyber security focus: securing systems, networks and data.',
    eligibility: BTECH_ELIGIBILITY,
    entrance: BTECH_ENTRANCE,
    highlights: ENGG_HIGHLIGHTS,
    careers: ['Information Security Analyst', 'Software Engineer', 'Web Developer', 'Cloud Solutions Architect', 'Mobile Application Developer'],
    fees: [{ label: 'Annual fee', value: '₹3,50,000' }, HOSTEL],
    notes: [
      'The university site links this programme to its B.Tech Information Technology page, which has no separate cyber security syllabus. The details here are from that page; confirm the specialisation with admissions.',
      'That page also shows ₹2,00,000 a year (₹8,00,000 in total) in its course-fee section.'
    ],
    source: `${SITE}/btech-in-information-technology-pune.php`
  },
  'btech-ai-machine-learning': {
    full: 'B.Tech in Artificial Intelligence & Machine Learning',
    duration: '4 years',
    intake: '300',
    overview:
      'A four-year engineering degree in AI and machine learning, delivered with Intellipaat School of Technology, with 18 months of internships built in.',
    eligibility: [
      BTECH_ELIGIBILITY[0],
      'Or a three-year diploma with at least 60%',
      'Or the IB Diploma with at least 24 credits',
      'Or a B.Sc with at least 60%'
    ],
    entrance: BTECH_ENTRANCE,
    specialisations: ['Artificial Intelligence and Machine Learning'],
    highlights: IST_HIGHLIGHTS,
    fees: [
      { label: 'Annual fee', value: '₹3,25,000' },
      { label: 'Hostel (per year, food extra)', value: 'Triple ₹1,00,000, double ₹1,30,000, single ₹1,50,000' },
      { label: 'Application fee', value: '₹1,000' }
    ],
    notes: [
      'The official page shows two fee figures: ₹3,25,000 a year in its fee-structure section and ₹3,75,000 a year (₹15,00,000 in total) in its course-fee section.',
      'Applications for this programme are made through Intellipaat School of Technology, as stated on the official page.'
    ],
    source: `${SITE}/b-tech-in-artificial-intelligence-machine-learning.php`
  },
  'btech-ai-data-science': {
    full: 'B.Tech in Artificial Intelligence & Data Science',
    duration: '4 years',
    overview:
      'A four-year engineering degree combining AI with data science (neural networks, NLP, deep learning, computer vision and big-data tools such as TensorFlow, Scikit-learn, Hadoop and Spark), delivered with Intellipaat School of Technology.',
    eligibility: [
      BTECH_ELIGIBILITY[0],
      'Or a three-year diploma with at least 60%',
      'Or the IB Diploma with at least 24 credits',
      'Or a B.Sc with at least 60%'
    ],
    entrance: BTECH_ENTRANCE,
    specialisations: ['Artificial Intelligence and Data Science'],
    highlights: IST_HIGHLIGHTS,
    fees: [
      { label: 'Annual fee', value: '₹3,25,000' },
      { label: 'Hostel (per year, food extra)', value: 'Triple ₹1,00,000, double ₹1,30,000, single ₹1,50,000' }
    ],
    notes: [
      'The official page shows two fee figures: ₹3,25,000 a year in its fee-structure section and ₹3,75,000 a year (₹14,00,000 in total) in its course-fee section.',
      'Intake is given as 120 in the overview and 300 in the admissions section.'
    ],
    source: `${SITE}/b-tech-in-artificial-intelligence-data-science.php`
  },
  'btech-cad-cam': {
    full: 'B.Tech in Computer Aided Design & Manufacture',
    duration: '4 years',
    intake: '120',
    approval: 'AICTE',
    overview:
      'A four-year engineering degree that joins mechanical design with digital manufacturing, preparing students for automotive, aerospace and consumer-goods industries through projects and internships.',
    eligibility: BTECH_ELIGIBILITY,
    entrance: BTECH_ENTRANCE,
    highlights: ENGG_HIGHLIGHTS,
    careers: [
      'CAD Engineer',
      'Manufacturing Engineer',
      'Quality Assurance Engineer',
      'Industrial Designer',
      'Mechanical Engineer',
      'Process Planner',
      'CNC Programmer',
      'Systems Integrator',
      'Operations Manager'
    ],
    placements: {
      stats: [
        ['Batch placed', '40%'],
        ['Pre-placement offers', '8'],
        ['Highest package', '₹3.3 LPA'],
        ['Median package', '₹2.8 LPA']
      ],
      recruiters: ['JCB', 'Marelli Motherson Automotive', 'Moraya Packaging', 'Blue Star', 'Poona Shims', 'Schindler India'],
      note: 'As published on the programme page; the batch year is not stated.'
    },
    fees: [
      { label: 'Annual fee', value: '₹1,35,000' },
      { label: 'Full programme', value: '₹5,40,000' },
      HOSTEL,
      { label: 'Application fee', value: '₹800' }
    ],
    source: `${SITE}/b-tech-in-computer-aided-design-and-manufacture.php`
  },
  'btech-direct-second-year': {
    full: 'B.Tech Direct Second Year (Lateral Entry)',
    duration: '3 years',
    approval: 'AICTE',
    overview:
      'Lateral entry into the second year of B.Tech (Computer Engineering and IT) for diploma and B.Sc holders, with bridge courses where needed.',
    eligibility: [
      'Indian nationals with a three-year diploma (or two-year lateral-entry diploma) in any engineering branch, with at least 45% (40% for reserved categories)',
      'Or a B.Sc with at least 45%, having studied Mathematics at 10+2',
      'Or a D.Voc in the same or an allied sector'
    ],
    highlights: ENGG_HIGHLIGHTS,
    careers: CSE_CAREERS,
    fees: [
      { label: 'Annual fee', value: '₹2,00,000' },
      { label: 'Application fee', value: '₹800' }
    ],
    source: `${SITE}/btech-direct-second-year-pune.php`
  },
  'mtech-mechanical-design': {
    full: 'M.Tech in Mechanical Engineering (Design Engineering)',
    duration: '2 years',
    intake: '12',
    approval: 'AICTE',
    overview:
      'A two-year AICTE-approved master’s in mechanical design covering Industry 4.0, CAD/CAM, automation, sustainable energy and hybrid systems, with an automotive focus. Classes suit working professionals (evening, weekend or online).',
    eligibility: [
      "Indian nationals with a bachelor's in a relevant engineering field from an AICTE-approved or government institution, with at least 50% (45% for backward class and PwD candidates from Maharashtra)",
      'Or sponsored candidates with two years of full-time experience'
    ],
    entrance: ['A non-zero GATE or PERA CET score. Preference: GATE-qualified, then GATE non-qualified, then candidates who have not appeared'],
    specialisations: ['Design Engineering'],
    careers: [
      'Design Engineer',
      'R&D Engineer',
      'Project Manager',
      'CAD/CAM Engineer',
      'Quality Control Engineer',
      'Systems Analyst',
      'Production Manager',
      'Technical Consultant'
    ],
    fees: [
      { label: 'Annual fee', value: '₹1,35,000' },
      { label: 'Full programme', value: '₹2,70,000' },
      { label: 'Application fee', value: '₹1,000' }
    ],
    notes: ['The university also lists M.Tech specialisations in Computer Engineering, Heat Power Engineering, Construction Management, VLSI & Embedded Systems and Signal Processing (12 seats each).'],
    source: `${SITE}/m-tech-mechanical-engineering-pune.php`
  },
  'phd-engineering': {
    full: 'Doctor of Philosophy in Engineering & Technology',
    approval: 'AICTE',
    overview:
      'Doctoral research in engineering following UGC guidelines, in Mechanical, Civil and Computer Engineering and Information Technology.',
    eligibility: [
      "A master's degree with at least 55%, or 75% aggregate after a four-year (eight-semester) bachelor's (5% relaxation for reserved categories, EWS and PwD candidates)",
      ...PHD_ELIGIBILITY.slice(1)
    ],
    specialisations: ['Mechanical Engineering', 'Civil Engineering', 'Computer Engineering', 'Information Technology'],
    careers: [
      'Academia',
      'Industrial R&D (automotive, aerospace, electronics, civil infrastructure)',
      'Consultancy',
      'Government and policy',
      'Entrepreneurship'
    ],
    fees: [
      { label: 'Tuition (per semester)', value: '₹50,000' },
      { label: 'Registration (per semester)', value: '₹5,000' },
      { label: 'University deposit (refundable)', value: '₹5,000' }
    ],
    source: `${SITE}/phd-in-engineering.php`
  },
  'bba-hospitality-studies': {
    full: 'BBA in Hospitality Studies',
    duration: '4 years',
    intake: '60',
    overview:
      'A four-year business degree for hotels and hospitality: food production, F&B service, housekeeping and front office, a 20-week industrial training semester, then sales, events, research and a capstone.',
    eligibility: ['10+2 in any stream (Arts, Science, Commerce, Humanities or MCVC) with English, and at least 35% in the qualifying exam'],
    structure: [
      'Eight semesters',
      'Food Production, F&B Service, Housekeeping and Front Office',
      'Industrial training of 20 weeks in semester IV',
      'Food & Beverage Management, Hospitality Sales and Event Management',
      'Research project and capstone in semester VIII'
    ],
    careers: [
      'Front Office Supervisor',
      'Rooms Division Manager',
      'Guest Relations Manager',
      'Night Manager',
      'Assistant Director of Operations',
      'Director of Sales',
      'General Manager',
      'Group Regional Manager'
    ],
    fees: [
      { label: 'Annual fee', value: '₹1,55,000' },
      { label: 'Application fee', value: '₹1,000' }
    ],
    source: `${SITE}/bsc-in-hospitality-studies-pune.php`
  },
  'bba-culinary-management': {
    full: 'BBA in Culinary Management',
    duration: '4 years',
    intake: '60',
    overview:
      'A four-year degree that pairs culinary training with management, for future executive chefs and food entrepreneurs.',
    eligibility: ['10+2 in any stream with English, and at least 35% in the qualifying exam'],
    structure: [
      'Culinary basics, Indian and international cuisine',
      'Bakery & confectionery and quantity food production',
      'Industrial training of 20 weeks',
      'Culinary Management I and II, and research projects'
    ],
    careers: ['Hotels and restaurants', 'Airlines and cruise lines', 'Food retail', 'Events', 'Your own food business'],
    fees: [
      { label: 'Annual fee', value: '₹1,55,000' },
      { label: 'Application fee', value: '₹1,000' }
    ],
    source: `${SITE}/bsc-in-culinary-management-pune.php`
  },
  'bba-llb': {
    full: 'BBA-LLB (Integrated Business Administration and Law)',
    duration: '5 years',
    intake: '60',
    approval: 'BCI',
    overview:
      'A five-year integrated degree joining business and law, taught through moot courts, boardroom simulations, legal clinics and capstone corporate-law projects.',
    eligibility: ['12th from any stream with at least 50%'],
    highlights: [
      'Moot courts, boardroom and corporate courtroom simulations, and guest sessions',
      'Certifications from Westlaw, LexisNexis, Harvard Business Publishing and NSE Academy',
      'Capstone corporate-law projects and legal clinics',
      'Electives in corporate law, financial markets, cyber law and environmental regulation',
      'Legal-tech and AI tools',
      'International study tours, incubation and policy labs'
    ],
    careers: [
      'Corporate Legal Associate (M&A)',
      'In-house Counsel (Compliance and Regulatory)',
      'Legal Consultant (Business Strategy and Risk)',
      'Legal Manager (Banking & Financial Services)',
      'Policy Analyst (Trade, Taxation, Economic Law)',
      'Start-up Counsel',
      'Technology Contracts and Data Protection Specialist',
      'Corporate Governance and ESG Advisor',
      'International Trade and Investment Law Consultant',
      'Legal Operations Analyst (Legal Tech)',
      'ADR Consultant',
      'Public Sector Legal Officer'
    ],
    fees: [
      { label: 'Annual fee', value: '₹1,75,000' },
      { label: 'Application fee', value: '₹1,000' }
    ],
    notes: ['The programme page states an intake of 30; the school page and home page list 60.'],
    source: `${SITE}/bba-llb-pune.php`
  },
  llb: {
    full: 'Bachelor of Legislative Law (LLB)',
    duration: '3 years',
    intake: '60',
    approval: 'BCI',
    overview:
      'A three-year professional law degree for graduates, approved by the Bar Council of India, with moot courts, legal aid clinics, internships and visits to law firms, NGOs and prisons.',
    eligibility: ['A graduate degree from a recognised university with at least 45% (40% for reserved categories)'],
    entrance: ['MH-CET (Law) or the DYPU entrance exam, followed by a merit list and personal interview'],
    specialisations: ['Electives include Cyber Law, Environmental Law and Media & Entertainment Law'],
    highlights: [
      'BCI-approved, curriculum aligned to BCI norms',
      'Moot courts, legal aid clinics and internships',
      'Field visits to law firms, NGOs and jails',
      'Certifications through edX, Coursera, NASSCOM, NPTEL and Swayam',
      'Career services and the Centre for Entrepreneurship, Innovation and Incubation'
    ],
    careers: ['Judiciary', 'Legal practice', 'Corporate legal teams', 'Public policy'],
    fees: [{ label: 'Annual fee', value: '₹1,50,000' }, HOSTEL, { label: 'Application fee', value: '₹1,000' }],
    notes: [
      'The official page shows two fee figures: ₹1,50,000 a year in its fee-structure section and ₹1,10,000 a year (₹3,30,000 in total) in its admissions section.',
      'Placement figures are not yet available: the first batch has not graduated.'
    ],
    source: `${SITE}/bachelor-of-law-pune.php`
  },
  bba: {
    full: 'Bachelor of Business Administration',
    duration: '4 years',
    intake: '120',
    approval: 'AICTE and UGC',
    overview:
      'A four-year management degree with live projects, internships and global certifications, and majors from finance and marketing to digital marketing with AI.',
    eligibility: [
      'Maharashtra candidates: 10+2 in any stream or a 10+3 diploma, with at least 50% (45% for backward class candidates)',
      'All-India and international candidates: 10+2 or equivalent from a recognised board'
    ],
    entrance: ['A non-zero MHT-CET score is listed for admission'],
    specialisations: [
      'Human Resource Management',
      'Financial Management',
      'Banking & Financial Services',
      'Marketing Management',
      'Digital Marketing & AI',
      'International Business'
    ],
    highlights: [
      'Experiential learning through live projects and internships',
      'Global certifications and value-added courses from leading institutes',
      'Industry-aligned curriculum',
      '132 credits for the BBA and 174 for BBA (Honours)'
    ],
    careers: [
      'Brand Manager',
      'Marketing Manager',
      'Market Research Analyst',
      'Sales Manager',
      'Financial Analyst',
      'Credit Analyst',
      'Investment Banker',
      'HR Generalist',
      'Supply Chain and Logistics Manager',
      'Operations Manager',
      'Entrepreneur'
    ],
    fees: [
      { label: 'Annual fee', value: '₹1,50,000' },
      { label: 'Application fee', value: '₹1,000' }
    ],
    notes: ['Intake is given as 150 in the overview and on the school page, and 120 in the admissions section.'],
    source: `${SITE}/bachelor-of-business-administration-pune.php`
  },
  bca: {
    full: 'Bachelor of Computer Applications',
    duration: '4 years',
    intake: '120',
    approval: 'AICTE and UGC',
    overview:
      'A four-year computing degree aligned to NEP 2020, with tracks in cloud computing, cyber security, AI and data science, and a three-year game development track.',
    eligibility: ['10+2 (HSC) in any stream (Science, Commerce, Arts or Vocational) with at least 45% (40% for reserved categories)'],
    entrance: ['A non-zero score in MHT-CET, PERA CET or CUET'],
    specialisations: [
      'General BCA (certifications: Cisco CCST Networking, Pearson Python)',
      'Cloud Computing',
      'Cyber Security & Forensics (Cisco CCST Cyber Security and Networking)',
      'AI & Data Science (Microsoft Azure Data Fundamentals, Pearson Python)',
      'Game Development: 3 years, 20 seats (Unity VR Developer and Programmer)'
    ],
    highlights: [
      'Curriculum aligned to NEP 2020',
      'Blended learning and industry-integrated courses',
      'Collaborative centre of excellence',
      'Placement cell with pre-placement training'
    ],
    careers: [
      'Software Developer',
      'Web or Mobile App Developer',
      'Data Scientist or Data Analyst',
      'Machine Learning Engineer',
      'Cybersecurity Analyst',
      'Ethical Hacker',
      'SOC Analyst',
      'Game Developer',
      'AR/VR Developer',
      'Cloud Support Associate'
    ],
    fees: [
      { label: 'Annual fee, General', value: '₹1,50,000' },
      { label: 'Annual fee, Cloud Computing, Cyber Security, AI & DS', value: '₹1,70,000' },
      { label: 'Application fee', value: '₹1,000' }
    ],
    notes: ['Track-level sections of the same page list ₹1,70,000 (General), ₹2,00,000 (AI & DS, Cyber Security) and ₹1,50,000 (Game Development).'],
    source: `${SITE}/bachelor-of-computer-application.php`
  },
  mba: {
    full: 'Master of Business Administration',
    duration: '2 years',
    intake: '180',
    approval: 'AICTE and UGC',
    overview:
      'A two-year MBA with CXO sessions, boardroom and crisis simulations, consulting capstones and certifications from IBM, Meta, Google and SAP.',
    eligibility: [
      "A bachelor's degree of at least three years with at least 50% (45% for reserved categories)",
      'Lateral entry to the second year: a completed B.Tech/B.E. or a four-year BBA/BCA'
    ],
    entrance: ['A non-zero score in MAH-MBA/MMS-CET, CAT, CMAT, XAT, MAT, ATMA, GMAT, PERA CET or CUET; All-India candidates also take a written ability test and personal interview'],
    specialisations: [
      'Human Resources',
      'Finance',
      'Marketing',
      'International Business',
      'Business Analytics and Intelligence',
      'Media Management'
    ],
    highlights: [
      'CXO sessions and boardroom simulations',
      'Certifications from IBM, Meta, Google and SAP',
      'Capstone consulting projects',
      'Electives in Fintech, Digital Transformation and Sustainability Strategy',
      'International study tours and dual-degree options',
      'Innovation labs and incubation support'
    ],
    careers: [
      'People Analytics Manager',
      'Investment Banking Associate',
      'Equity Research Analyst',
      'Risk Management Consultant',
      'Digital Marketing Consultant',
      'Brand and Communication Strategist',
      'Global Business Development Manager',
      'Data Science and Analytics Manager',
      'Digital Content Strategist'
    ],
    fees: [
      { label: 'Annual fee', value: '₹2,30,000' },
      { label: 'Application fee', value: '₹1,200' }
    ],
    notes: ['The page also names HR, Marketing, Operations, Financial Management, Agribusiness and Pharmaceutical Management in its overview.'],
    source: `${SITE}/master-of-business-administration-pune.php`
  },
  mca: {
    full: 'Master of Computer Applications',
    duration: '2 years',
    intake: '120',
    approval: 'AICTE and UGC',
    overview:
      'A two-year master’s in computer applications aligned to NEP 2020, with tracks in AI and data science, cyber security and forensics, and game development.',
    eligibility: [
      'Any graduation (B.E., B.Tech, B.Sc, B.Com, B.A., B.Voc, BCA or similar), preferably with Mathematics at 10+2 or graduation, with at least 50% (45% for reserved categories)',
      'Bridge courses are offered where the Mathematics background is missing'
    ],
    specialisations: [
      'General MCA (Pearson Python, Cisco CCST Networking)',
      'AI & Data Science (Pearson AI, Microsoft Azure Data Fundamentals)',
      'Cyber Security & Forensics (Cisco CCST Cybersecurity, Microsoft Security, Compliance and Identity Fundamentals)',
      'Game Development: 30 seats (Unity certifications)'
    ],
    highlights: [
      'Curriculum aligned to NEP 2020',
      'Blended learning and industry-integrated courses',
      'Centre of excellence and research focus',
      'Placement support'
    ],
    careers: [
      'Software Developer',
      'Systems Analyst',
      'Database Administrator',
      'IT Consultant',
      'Data Scientist',
      'Machine Learning Engineer',
      'Penetration Tester',
      'Digital Forensics Investigator',
      'Game Programmer',
      'AR/VR Developer'
    ],
    fees: [
      { label: 'Annual fee, General', value: '₹1,60,000' },
      { label: 'Annual fee, Cloud, Cyber Security & Forensics, AI & DS', value: '₹1,80,000' },
      { label: 'Application fee', value: '₹1,200' }
    ],
    notes: ['Track-level sections of the same page list ₹1,80,000 (General), ₹2,10,000 (AI & DS, Cyber Security) and ₹1,65,000 (Game Development).'],
    source: `${SITE}/master-of-computer-applications-pune.php`
  },
  'phd-management': {
    full: 'Doctor of Philosophy in Management',
    overview:
      'Doctoral research in management, including organisational behaviour, strategic management and human resources.',
    eligibility: [
      "A master's degree with at least 55%, or 75% aggregate after a four-year bachelor's (5% relaxation for reserved categories, EWS and PwD candidates)",
      ...PHD_ELIGIBILITY.slice(1)
    ],
    careers: ['Academia', 'Management consulting', 'Executive leadership', 'Entrepreneurship', 'Public sector and policy'],
    fees: [
      { label: 'Tuition (per semester)', value: '₹50,000' },
      { label: 'Registration (per semester)', value: '₹5,000' },
      { label: 'University deposit (refundable)', value: '₹5,000' }
    ],
    source: `${SITE}/phd-in-management.php`
  },
  'b-pharm': {
    full: 'Bachelor of Pharmacy',
    duration: '4 years',
    intake: '60',
    approval: 'PCI',
    mode: 'Full time',
    overview:
      'A four-year PCI-approved pharmacy degree preparing students for community and clinical pharmacy, research, industry and regulatory work, with hospital MOUs for practice.',
    eligibility: [
      'HSC or equivalent with Physics and Chemistry, plus Mathematics or Biology, with at least 45% (40% for reserved categories from Maharashtra)',
      'NRI, OCI, PIO and foreign nationals: HSC with PCM/B and at least 45%'
    ],
    entrance: ['Maharashtra candidates: a non-zero MHT-CET score. All-India candidates: a non-zero NEET or MHT-CET score'],
    highlights: PHARM_HIGHLIGHTS,
    careers: PHARM_CAREERS,
    placements: {
      stats: [
        ['Placement rate', '75%'],
        ['Highest package', '₹4 LPA'],
        ['Average package', '₹2.47 LPA'],
        ['3-year average', '₹3.5 LPA']
      ],
      recruiters: ['Serum', 'Emcure', 'Lupin', 'Zuventus Healthcare', 'SBI Life Insurance', 'Vagmine Healthcare', 'Nulife Pharmaceuticals', 'BioEraLife Sciences'],
      note: 'As published on the programme page; the batch year is not stated.'
    },
    fees: [{ label: 'Annual fee', value: '₹1,50,000' }, HOSTEL, { label: 'Application fee', value: '₹1,000' }],
    notes: [
      'The official page shows two fee figures: ₹1,50,000 a year in its fee-structure section and ₹1,75,000 a year (₹7,00,000 in total) in its course-fee section.',
      'Its overview gives the intake as 40; the school page and admissions section list 60.'
    ],
    source: `${SITE}/bachelor-in-pharmacy-pune.php`
  },
  'b-pharm-direct-second-year': {
    full: 'B.Pharm Direct Second Year (Lateral Entry)',
    duration: '3 years',
    approval: 'PCI',
    overview: 'Lateral entry into the second year of B.Pharm for D.Pharm holders, under PCI regulations.',
    eligibility: [
      'Indian nationals with a Diploma in Pharmacy from an AICTE, PCI or central/state government approved institution',
      'At least 45% (40% for backward class, EWS and PwD candidates from Maharashtra)'
    ],
    highlights: PHARM_HIGHLIGHTS,
    careers: PHARM_CAREERS,
    fees: [
      { label: 'Annual fee', value: '₹1,75,000' },
      { label: 'Application fee', value: '₹800' }
    ],
    source: `${SITE}/bpharm-direct-second-year-pune.php`
  },
  'd-pharm': {
    full: 'Diploma in Pharmacy',
    duration: '2 years',
    intake: '60',
    approval: 'PCI and MSBTE',
    overview:
      'A two-year diploma in pharmacy approved by the Pharmacy Council of India and equivalenced by MSBTE, leading to work in hospitals and pharmacies.',
    eligibility: [
      'Maharashtra candidates: Indian nationals with 10+2 Science (Physics, Chemistry, and Biology or Mathematics) or a PCI-recognised equivalent',
      'Candidates from other states are eligible for the institution quota only',
      'Admission is by merit cut-off'
    ],
    highlights: PHARM_HIGHLIGHTS,
    careers: PHARM_CAREERS,
    placements: {
      stats: [
        ['Placement rate', '75%'],
        ['Highest package', '₹2.16 LPA'],
        ['Median package', '₹1.8 LPA'],
        ['3-year average', '₹2.4 LPA']
      ],
      recruiters: ['Aditya Birla', 'Medicover Hospitals', 'Sparsh Hospital', 'Pioneer Hospital', 'Jupiter', 'MIMER'],
      note: 'As published on the programme page; the batch year is not stated.'
    },
    fees: [{ label: 'Annual fee', value: '₹1,50,000' }, { label: 'Full programme', value: '₹3,00,000' }, HOSTEL, { label: 'Application fee', value: '₹800' }],
    source: `${SITE}/diploma-in-pharmacy-pune.php`
  }
};
