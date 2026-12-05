const M = '/media';

export const SCHOOLS = [
  {
    id: 'arch',
    slug: 'architecture',
    name: 'School of Architecture',
    icon: `${M}/icons/arch.svg`,
    line: 'Design studios, construction and live projects — COA approved.'
  },
  {
    id: 'design',
    slug: 'design',
    name: 'School of Design',
    icon: `${M}/icons/design.svg`,
    line: 'Creative, technical and studio practice for the design industry.'
  },
  {
    id: 'engg',
    slug: 'engineering',
    name: 'School of Engineering & Technology',
    icon: `${M}/icons/engg.svg`,
    line: 'CSE, AI & ML, Data Science, Cyber Security and CAD/CAM.'
  },
  {
    id: 'hosp',
    slug: 'hospitality',
    name: 'School of Hospitality & Tourism Studies',
    icon: `${M}/icons/hotelmmgt.svg`,
    line: 'Hospitality and culinary management with industry training.'
  },
  {
    id: 'law',
    slug: 'law',
    name: 'School of Law',
    icon: `${M}/icons/law.svg`,
    line: 'BBA-LLB and LLB programmes approved by the Bar Council of India.'
  },
  {
    id: 'mgmt',
    slug: 'management',
    name: 'School of Management',
    icon: `${M}/icons/mmgt.svg`,
    line: 'BBA, BCA, MBA and MCA with industry projects and mentoring.'
  },
  {
    id: 'pharm',
    slug: 'pharmacy',
    name: 'School of Pharmacy',
    icon: `${M}/icons/pharm.svg`,
    line: 'B.Pharm and D.Pharm approved by the Pharmacy Council of India.'
  }
];

export const PROGRAM_LEVELS = ['All', 'UG', 'PG', 'Diploma', 'Lateral', 'Ph.D'];
export const LEVEL_LABEL = { UG: 'Undergraduate', PG: 'Postgraduate', Diploma: 'Diploma', Lateral: 'Lateral entry', 'Ph.D': 'Doctoral' };

export const schoolById = (id) => SCHOOLS.find((s) => s.id === id);
export const schoolBySlug = (slug) => SCHOOLS.find((s) => s.slug === slug);
export const programBySlug = (slug) => PROGRAMS.find((p) => p.slug === slug);
export const schoolPath = (school) => `/schools/${school.slug}`;
export const programPath = (program) => `/programmes/${program.slug}`;

export const PROGRAMS = [
  {
    n: 'B.Arch',
    slug: 'b-arch',
    s: 'arch',
    l: 'UG',
    i: 40,
    d: 'Five-year professional degree in architecture, approved by the Council of Architecture (COA), built around design studios, construction and live projects.'
  },
  {
    n: 'M.Arch',
    slug: 'm-arch',
    s: 'arch',
    l: 'PG',
    i: 20,
    d: 'Advanced study in architectural design and research for practising architects and graduates.'
  },
  {
    n: 'Ph.D in Architecture',
    slug: 'phd-architecture',
    s: 'arch',
    l: 'Ph.D',
    d: 'Doctoral research in architecture and the built environment.'
  },
  {
    n: 'B.Des',
    slug: 'b-des',
    s: 'design',
    l: 'UG',
    i: 40,
    d: 'Undergraduate design programme that builds creative, technical and studio skills for the design industry.'
  },
  {
    n: 'M.Des',
    slug: 'm-des',
    s: 'design',
    l: 'PG',
    i: 20,
    d: 'Postgraduate design programme focusing on specialised practice, research and innovation.'
  },
  {
    n: 'B.Tech Computer Science & Engineering',
    slug: 'btech-computer-science-engineering',
    s: 'engg',
    l: 'UG',
    d: 'Core computer science: programming, algorithms, systems, networks and software engineering.'
  },
  {
    n: 'B.Tech CSE (Cyber Security)',
    slug: 'btech-cse-cyber-security',
    s: 'engg',
    l: 'UG',
    d: 'Computer science with a specialisation in securing systems, networks and data.'
  },
  {
    n: 'B.Tech Artificial Intelligence & Machine Learning',
    slug: 'btech-ai-machine-learning',
    s: 'engg',
    l: 'UG',
    i: 300,
    d: 'Engineering degree centred on AI, machine learning, deep learning and intelligent systems.'
  },
  {
    n: 'B.Tech Artificial Intelligence & Data Science',
    slug: 'btech-ai-data-science',
    s: 'engg',
    l: 'UG',
    d: 'Combines AI with data engineering, analytics and statistics for data-driven careers.'
  },
  {
    n: 'B.Tech Computer Aided Design & Manufacture',
    slug: 'btech-cad-cam',
    s: 'engg',
    l: 'UG',
    i: 120,
    d: 'Mechanical design meets digital manufacturing: CAD, CAM, simulation and automation.'
  },
  {
    n: 'B.Tech — Direct Second Year',
    slug: 'btech-direct-second-year',
    s: 'engg',
    l: 'Lateral',
    d: 'Lateral entry into the second year of B.Tech for eligible diploma holders.'
  },
  {
    n: 'M.Tech Mechanical — Design Engineering',
    slug: 'mtech-mechanical-design',
    s: 'engg',
    l: 'PG',
    i: 12,
    d: 'Postgraduate specialisation in mechanical design engineering.'
  },
  {
    n: 'Ph.D in Engineering — Mechanical',
    slug: 'phd-engineering',
    s: 'engg',
    l: 'Ph.D',
    d: 'Doctoral research in mechanical engineering.'
  },
  {
    n: 'BBA Hospitality Studies',
    slug: 'bba-hospitality-studies',
    s: 'hosp',
    l: 'UG',
    i: 60,
    d: 'Business administration for the hospitality and tourism industry, with industry training.'
  },
  {
    n: 'BBA Culinary Management',
    slug: 'bba-culinary-management',
    s: 'hosp',
    l: 'UG',
    i: 60,
    d: 'Culinary arts combined with kitchen and food-business management.'
  },
  {
    n: 'BBA-LLB',
    slug: 'bba-llb',
    s: 'law',
    l: 'UG',
    i: 60,
    d: 'Integrated five-year programme combining business administration and law, approved by BCI.'
  },
  {
    n: 'LLB (Bachelor of Legislative Law)',
    slug: 'llb',
    s: 'law',
    l: 'UG',
    i: 60,
    d: 'Three-year professional law degree for graduates, approved by BCI.'
  },
  {
    n: 'BBA',
    slug: 'bba',
    s: 'mgmt',
    l: 'UG',
    i: 120,
    d: 'Bachelor of Business Administration: management, marketing, finance and entrepreneurship.'
  },
  {
    n: 'BCA',
    slug: 'bca',
    s: 'mgmt',
    l: 'UG',
    i: 120,
    d: 'Bachelor of Computer Applications: programming, databases, web and application development.'
  },
  {
    n: 'MBA',
    slug: 'mba',
    s: 'mgmt',
    l: 'PG',
    i: 180,
    d: 'Master of Business Administration, AICTE approved, with industry projects and placement support.'
  },
  {
    n: 'MCA',
    slug: 'mca',
    s: 'mgmt',
    l: 'PG',
    i: 120,
    d: 'Master of Computer Applications for advanced software and IT careers.'
  },
  {
    n: 'Ph.D in Management',
    slug: 'phd-management',
    s: 'mgmt',
    l: 'Ph.D',
    d: 'Doctoral research in management studies.'
  },
  {
    n: 'B.Pharm',
    slug: 'b-pharm',
    s: 'pharm',
    l: 'UG',
    i: 60,
    d: 'Bachelor of Pharmacy, approved by PCI: pharmaceutics, pharmacology and pharmaceutical chemistry.'
  },
  {
    n: 'B.Pharm — Direct Second Year',
    slug: 'b-pharm-direct-second-year',
    s: 'pharm',
    l: 'Lateral',
    d: 'Lateral entry into the second year of B.Pharm for eligible D.Pharm holders.'
  },
  {
    n: 'Diploma in Pharmacy (D.Pharm)',
    slug: 'd-pharm',
    s: 'pharm',
    l: 'Diploma',
    i: 60,
    d: 'Diploma in Pharmacy, approved by PCI and equivalenced by MSBTE, Mumbai.'
  }
];
