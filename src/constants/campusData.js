const M = '/media';

export const CONTACT = {
  address: [
    'Survey 124 & 126, MIDC Road, Ambi,',
    'Talegaon Dabhade, Pune 410507,',
    'Maharashtra, India'
  ],
  admissions: '+91 844 8444 230',
  admissionsTel: '+918448444230',
  placements: '+91 96079 75999',
  placementsTel: '+919607975999',
  email: 'admissions@dypatiluniversitypune.edu.in',
  hours: 'Monday to Saturday, 9:00 AM to 5:00 PM',
  map: 'https://maps.app.goo.gl/zpyxxmDM5u8x3gXW6',
  mapEmbed:
    'https://maps.google.com/maps?q=D%20Y%20Patil%20University%20Ambi%20Talegaon%20Dabhade%20Pune&t=&z=14&ie=UTF8&iwloc=&output=embed',
  social: [
    { name: 'Facebook', url: 'https://www.facebook.com/dypatiluniversitypune/' },
    { name: 'Instagram', url: 'https://www.instagram.com/dypatiluniversitypune' },
    { name: 'YouTube', url: 'https://youtube.com/@DYPatilUniversityPuneAmbi' },
    { name: 'Directions', url: 'https://maps.app.goo.gl/zpyxxmDM5u8x3gXW6' }
  ]
};

export const STATS = [
  { value: 80, suffix: '', label: 'Acres of state-of-the-art campus', img: `${M}/stats/st3.jpg` },
  { value: 6000, suffix: '+', label: 'Students on campus', img: `${M}/stats/st2.jpg` },
  { value: 200, suffix: '+', label: 'Learning programmes & certifications', img: `${M}/stats/st1.jpg` },
  { value: 200, suffix: '+', label: 'Industry–academia network', img: `${M}/stats/st4.jpg` },
  { value: 100, suffix: '+', label: 'Corporate tie-ups', img: `${M}/stats/st5.jpg` }
];

export const PLACEMENT_STATS = [
  { value: 12, suffix: ' LPA', label: 'Highest package', icon: `${M}/icons/salary.png` },
  { value: 100, suffix: '+', label: 'MoUs with industry', icon: `${M}/icons/offer.png` },
  { value: 100, suffix: '%', label: 'Internship offers', icon: `${M}/icons/intern.png` },
  { value: 500, suffix: '+', label: 'Major recruiters', icon: `${M}/recruiters/recruiter.png` }
];

export const CAMPUS_STOPS = [
  {
    id: 'overview',
    kicker: 'Ambi, Talegaon Dabhade',
    title: 'The 80-acre campus',
    text: 'Academic blocks, hostels, lawns and the stadium sit together on one residential campus, with the hills of the Maval region behind.',
    photos: [`${M}/campus/aerial.jpg`, `${M}/campus/c6.jpg`, `${M}/campus/c2.jpg`]
  },
  {
    id: 'academic',
    kicker: 'Learning spaces',
    title: 'The academic blocks',
    text: 'Classrooms, computer labs, design studios, workshops, conference halls and amphitheatres.',
    photos: [`${M}/campus/c1.jpg`, `${M}/campus/c9.jpg`, `${M}/campus/c5.jpg`]
  },
  {
    id: 'crimson',
    kicker: 'Across the lawns',
    title: 'The red building',
    text: 'The red-and-white block facing the central lawn is the building most visitors recognise first from photographs of the campus.',
    photos: [`${M}/campus/c12.jpg`, `${M}/campus/c8.jpg`]
  },
  {
    id: 'hostel',
    kicker: 'Residential life',
    title: 'Hostels with a hill view',
    text: 'Furnished rooms with study desks and wardrobes. Hostel residents can use the gymnasium and cricket ground at set times.',
    photos: [`${M}/hostel/h1.jpg`, `${M}/hostel/h14.jpg`, `${M}/hostel/h3.jpg`]
  },
  {
    id: 'hospital',
    kicker: 'Health care on campus',
    title: 'Pushpalata D Y Patil Hospital',
    text: 'A NABH-accredited multispeciality hospital on the same campus, with an emergency and trauma centre open 24 hours.',
    photos: [`${M}/hospital/building.jpg`, `${M}/hospital/ct-scanner.jpg`, `${M}/hospital/ward.jpg`]
  },
  {
    id: 'stadium',
    kicker: 'D Y Patil Sports Academy',
    title: 'The floodlit stadium',
    text: 'A multi-sports stadium built around a floodlit cricket ground.',
    photos: [`${M}/sports/sport1.jpg`, `${M}/campus/c11.jpg`, `${M}/campus/c4.jpg`]
  }
];

export const LABS = [
  { img: `${M}/infra/infra1.jpg`, title: 'Machine Shop', text: 'Lathes, milling and fabrication for hands-on engineering.' },
  { img: `${M}/infra/infra6.jpg`, title: 'Welding & Fabrication', text: 'Arc and gas welding practice for mechanical engineering students.' },
  { img: `${M}/infra/infra2.jpg`, title: 'Fluid Mechanics Lab', text: 'Test rigs for flow, pressure and pump experiments.' },
  { img: `${M}/infra/infra5.jpg`, title: 'Workshops', text: 'Spacious bays for group projects and prototypes.' },
  { img: `${M}/infra/projects.jpg`, title: 'Group Projects', text: 'Student teams design and build working prototypes.' },
  { img: `${M}/infra/infra4.jpg`, title: 'Dining Hall', text: 'The main dining hall used by hostel residents.' },
  { img: `${M}/infra/infra3.jpg`, title: 'Fitness Centre', text: 'Gymnasium open to students at set times.' }
];

export const LIBRARY = {
  photos: [
    `${M}/library/lib6.jpg`,
    `${M}/library/lib1.jpg`,
    `${M}/library/lib4.jpg`,
    `${M}/library/lib5.jpg`,
    `${M}/library/lib2.jpg`,
    `${M}/library/lib3.jpg`
  ],
  facts: [
    ['Smart e-terminals', 'Find a title on the shelves and read its abstract before borrowing.'],
    ['Fully automated', 'Issue and return are automated, with SMS reminders.'],
    ['Collections', 'Books, research journals, magazines, reports, CDs, DVDs and audio-visual material.'],
    ['E-resources', 'Databases and online reference material, on and off campus.']
  ],
  services: [
    'Reprography',
    'Internet connectivity',
    'Educational multimedia',
    'Newspapers',
    'Newspaper clippings',
    'New arrivals'
  ]
};

export const SPORTS = {
  video: `${M}/video/sports.mp4`,
  poster: `${M}/sports/sport1.jpg`,
  // as listed on the university's hostel and sports pages
  disciplines: ['Cricket', 'Football', 'Basketball', 'Volleyball', 'Gymnasium'],
  photos: [
    `${M}/sports/s5.jpg`,
    `${M}/sports/s6.jpg`,
    `${M}/sports/s3.jpg`,
    `${M}/sports/s11.jpg`,
    `${M}/sports/s12.jpg`,
    `${M}/sports/s9.jpg`,
    `${M}/sports/s7.jpg`,
    `${M}/sports/s2.jpg`
  ]
};

export const HOSTEL = {
  video: `${M}/video/hostel.mp4`,
  poster: `${M}/hostel/h1.jpg`,
  photos: [
    `${M}/hostel/h9.jpg`,
    `${M}/hostel/h14.jpg`,
    `${M}/hostel/h5.jpg`,
    `${M}/hostel/h2.jpg`,
    `${M}/hostel/h12.jpg`,
    `${M}/hostel/h3.jpg`
  ],
  // facts from the university's accommodation page
  amenities: [
    { title: 'Mess and Legends Café', text: 'Breakfast 7:00–8:45 AM, lunch 12:30–2:30 PM, dinner 7:30–9:00 PM. Extras are paid for at Legends Café.' },
    { title: 'Health care', text: 'Health services on campus around the clock, with doctors for male and female students, and the Pushpalata D Y Patil Hospital on the same campus. Local guardians are informed in an emergency.' },
    { title: 'Wi-Fi and power backup', text: 'Hostels have Wi-Fi and uninterrupted electricity for study.' },
    { title: 'Security', text: 'Guards are posted at the main hostel gate at all times.' }
  ]
};

// Pushpalata D Y Patil Hospital, on the same campus (address Sr. No. 124 & 126, A/P Ambi, D Y Patil Campus).
// Everything here is as stated on the hospital's own pages, checked 6 December 2026:
// pdypatilhospital.com (home, /about-us/, /contact-us/, /departments/emergency-trauma-care/, /health-schemes/,
// /education-research/ for NABH). The site's bed counts disagree between pages, so none is given here.
// Photographs are from the hospital's own tour gallery.
export const HOSPITAL = {
  name: 'Pushpalata D Y Patil Hospital',
  url: 'https://pdypatilhospital.com/',
  phone: '020 3505 2111',
  phoneTel: '+912035052111',
  emergency: '020 3505 2100',
  emergencyTel: '+912035052100',
  facts: [
    { title: 'Emergency and trauma', text: 'Open 24 hours, every day, with resuscitation units, intensive care and a trauma surgery team.' },
    { title: 'Accreditation', text: 'NABH-accredited multispeciality tertiary care hospital.' },
    { title: 'Government schemes', text: 'Treatment under Ayushman Bharat and the Mahatma Jyotiba Phule Jan Arogya Yojana.' },
    { title: 'Outpatient hours', text: 'Monday to Saturday, 9:00 AM to 5:00 PM.' }
  ],
  specialities: [
    { title: 'Heart, brain and kidneys', items: ['Cardiac sciences', 'Neurology', 'Neurosurgery', 'Nephrology and dialysis', 'Urology', 'Vascular surgery'] },
    { title: 'Surgery and cancer care', items: ['General and laparoscopic surgery', 'Orthopaedics', 'Oncology', 'Organ transplant', 'Plastic and reconstructive surgery', 'Hepato-pancreato-biliary surgery'] },
    { title: 'Women and children', items: ['Obstetrics and gynaecology', 'Fertility and reproductive medicine', 'Paediatrics', 'Neonatal and paediatric intensive care'] },
    { title: 'Everyday medicine', items: ['Internal medicine', 'Gastroenterology', 'Pulmonology and sleep medicine', 'Diabetes and endocrinology', 'ENT, eye and dental care', 'Dermatology', 'Psychiatry and mental health'] },
    { title: 'Recovery and sport', items: ['Physiotherapy and rehabilitation', 'Sports medicine', 'Dietetics and clinical nutrition', 'Speech, language and occupational therapy'] }
  ],
  diagnostics:
    'MRI, CT, X-ray, ultrasound, mammography and bone densitometry; 2D echo, ECG, EEG, EMG, Holter and treadmill tests; pathology, microbiology and biochemistry laboratories; endoscopy; and blood and blood-component services.',
  photos: [
    { src: `${M}/hospital/ct-scanner.jpg`, alt: 'CT scanner in the radiology department' },
    { src: `${M}/hospital/ward.jpg`, alt: 'A general ward' },
    { src: `${M}/hospital/private-room.jpg`, alt: 'A private room overlooking the garden' },
    { src: `${M}/hospital/ultrasound.jpg`, alt: 'Ultrasound examination room' },
    { src: `${M}/hospital/ward-xray.jpg`, alt: 'Ward with a mobile X-ray unit' }
  ],
  building: { src: `${M}/hospital/building.jpg`, alt: 'The Pushpalata D Y Patil Hospital building at Ambi' }
};

// sections of the Corporate Relations & Career Services office, as named on the university website
export const PLACEMENT_SERVICES = ['CIAP', 'KRITI', 'Industry MoUs', 'Professional memberships', 'TMDC'];

export const RECRUITERS = [
  'Tata Consultancy Services', 'Amazon', 'Wipro', 'Tech Mahindra', 'Infosys',
  'Hyundai', 'Cummins', 'Finolex', 'KPIT', 'L&T Infotech'
].map((name, i) => ({ name, src: `${M}/recruiters/rec${i + 1}.png` }));
export const AWARDS = Array.from({ length: 8 }, (_, i) => `${M}/awards/award${i + 1}.jpg`);

export const TESTIMONIALS = [
  {
    name: 'Pankaj Jha',
    school: 'School of Management',
    img: `${M}/people/pankaj.jpg`,
    quote:
      'A great atmosphere between teachers, students and class partners. DY Patil College Pune, Ambi has given me a lot of opportunities to groom myself and compete in the corporate world. In short, it is an ocean of knowledge.'
  },
  {
    name: 'Rashmi Gaikwad',
    school: 'School of Engineering & Technology',
    img: `${M}/people/rashmi.jpg`,
    quote:
      'My experience at DYPU, one of the top colleges in Pune, was fantastic and it helped me to develop a strong foundation for my future endeavours.'
  },
  {
    name: 'Rutuja Gange',
    school: 'School of Pharmacy',
    img: `${M}/people/rutuja-dpharm.jpg`,
    quote:
      'One of the best infrastructure I can get in this university. It has well equipped facilities for students whether it be for studying or hangout.'
  },
  {
    name: 'Vidhan Goel',
    school: 'School of Architecture',
    img: `${M}/people/vidhangoel.jpg`,
    quote:
      'DY Patil College Pune, Ambi played a pivotal role in shaping my personality and professional life. The 5-year journey was full of challenges and overcoming these challenges.'
  }
];

export const SPEAKERS = [
  { name: 'Mr. Dinesh Nathani', img: `${M}/people/dineshnathani.jpg` },
  { name: 'Mr. Akash Mavle', img: `${M}/people/akashmalve.jpg` },
  { name: 'Mr. Subhash Talekar', img: `${M}/people/subhashtalekar.jpg` },
  { name: 'Mr. Sankalp Sinha', img: `${M}/people/sankalpsinha.jpg` },
  { name: 'Dr. Prashant Pansare', img: `${M}/people/drprashantpansare.jpg` }
];

export const LEADERS = [
  {
    initials: 'DY',
    name: 'Dr. D. Y. Patil',
    role: 'Founder President',
    text: 'Padma Shri awardee whose vision began the D Y Patil Group in 1983.'
  },
  {
    initials: 'VP',
    name: 'Dr. Vijay D. Patil',
    role: 'President & Chancellor',
    text: 'Leads the university together with the Vice President and Pro-Chancellor.'
  },
  {
    initials: 'SP',
    name: 'Mrs. Shivani Vijay Patil',
    role: 'Vice President & Pro Chancellor',
    text: 'Leads the university together with the President and Chancellor.'
  }
];

export const NEWS = [
  {
    tag: 'Award',
    img: `${M}/life/award.jpg`,
    title: 'Award for Innovative Teaching & Learning Practices — 2025',
    text: 'Received on 31 January 2025 at “Reimagining Education in Digital Bharat: Advancing Skills and Digital Pathways”.',
    url: 'https://dypatiluniversitypune.edu.in/'
  },
  {
    tag: 'Global',
    img: `${M}/life/crossing-borders.jpg`,
    title: 'Crossing Borders',
    text: 'Students of management, hospitality, culinary management and engineering on international internships.',
    url: 'https://dypatiluniversitypune.edu.in/'
  },
  {
    tag: 'Event',
    img: `${M}/news/fdp.jpg`,
    title: 'Faculty Development Program',
    text: 'Training programmes for the university’s teaching staff.',
    url: 'https://dypatiluniversitypune.edu.in/faculty-development-program.php'
  },
  {
    tag: 'Culture',
    img: `${M}/news/antarang.jpg`,
    title: 'Antarang',
    text: 'The university’s cultural festival of music, dance and art.',
    url: 'https://dypatiluniversitypune.edu.in/antarang.php'
  },
  {
    tag: 'Initiative',
    img: `${M}/news/honhar.jpg`,
    title: 'Honhar Bharat',
    text: 'An initiative recognising young talent.',
    url: 'https://dypatiluniversitypune.edu.in/honhar-bharat.php'
  }
];

export const CONVOCATION = {
  backdrop: `${M}/convocation/v13.jpg`,
  photos: [
    `${M}/convocation/v13.jpg`,
    `${M}/convocation/v7.jpg`,
    `${M}/convocation/v15.jpg`,
    `${M}/convocation/v2.jpg`,
    `${M}/convocation/v12.jpg`,
    `${M}/convocation/v9.jpg`
  ]
};

export const COUNCILS = [
  ['UGC', `${M}/councils/UGC_India_Logo.png`],
  ['AICTE', `${M}/councils/All_India_Council_for_Technical_Education_logo.png`],
  ['BCI', `${M}/councils/Logo_of_Bar_Council_of_India.png`],
  ['COA', `${M}/councils/Council_of_Architecture_logo.jpg`],
  ['PCI', `${M}/councils/Pharmacy_Council_of_India_Logo.png`],
  ['MSBTE', `${M}/councils/6-2-2.jpg`]
];

export const ADMISSIONS_STEPS = [
  { title: 'Enquire', text: 'Fill this form or call +91 844 8444 230' },
  { title: 'Counselling', text: 'Talk to an admissions counsellor about your programme' },
  { title: 'Campus visit', text: 'Visit Ambi, Talegaon Dabhade — 9:00 AM to 5:00 PM' },
  { title: 'Enrol', text: 'Submit documents and confirm your seat' }
];

// Answers restate facts already shown elsewhere on this page (sourced from the university website).
export const FAQ = [
  {
    q: 'Is there a hospital on campus?',
    a: 'Yes. Pushpalata D Y Patil Hospital, a NABH-accredited multispeciality hospital, is on the D Y Patil campus at Ambi. Its emergency and trauma centre is open 24 hours: call 020 3505 2100. For appointments call 020 3505 2111.'
  },
  {
    q: 'Which schools does D Y Patil University, Pune (Ambi) have?',
    a: 'Seven: Architecture; Design; Engineering & Technology; Hospitality & Tourism Studies; Law; Management; and Pharmacy. The programme list on this page covers UG, PG, diploma, lateral-entry and Ph.D programmes.'
  },
  {
    q: 'Where is the campus?',
    a: 'Survey 124 & 126, MIDC Road, Ambi, Talegaon Dabhade, Pune 410507, Maharashtra. It is an 80-acre residential campus between Pune and Mumbai.'
  },
  {
    q: 'How do I apply for 2026–27?',
    a: 'Send the enquiry form on this page or call admissions on +91 844 8444 230. A counsellor will talk you through eligibility, fees and scholarships. You can then visit the campus, submit your documents and confirm your seat.'
  },
  {
    q: 'When can I visit the campus?',
    a: 'Monday to Saturday, 9:00 AM to 5:00 PM.'
  },
  {
    q: 'Is the university recognised?',
    a: 'It is a self-financed private university established under Government of Maharashtra Act No. VI of 2019 and recognised by the UGC. The university lists approvals from AICTE, the Bar Council of India, the Council of Architecture, the Pharmacy Council of India and MSBTE for the relevant programmes.'
  },
  {
    q: 'Is hostel accommodation available?',
    a: 'Yes. Hostels are on campus, with a mess (breakfast 7:00–8:45 AM, lunch 12:30–2:30 PM, dinner 7:30–9:00 PM), round-the-clock health services, Wi-Fi, power backup and guards at the main hostel gate.'
  },
  {
    q: 'How do I contact the university?',
    a: 'Admissions: +91 844 8444 230. Placements: +91 96079 75999. Email: admissions@dypatiluniversitypune.edu.in.'
  }
];
