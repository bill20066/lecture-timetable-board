// The official list of UNN faculties and their undergraduate departments.
// Compiled from unn.edu.ng (Faculties page and Site-Map). If a department
// is missing or renamed, edit this one file - the signup dropdown, the
// course catalog form and registration validation all read from here.
const UNN_FACULTIES = [
  {
    faculty: 'Agriculture',
    departments: [
      'Agricultural Economics',
      'Agricultural Extension',
      'Animal Science',
      'Crop Science',
      'Food Science and Technology',
      'Home Science, Nutrition and Dietetics',
      'Soil Science'
    ]
  },
  {
    faculty: 'Arts',
    departments: [
      'Archaeology and Tourism',
      'English and Literary Studies',
      'Fine and Applied Arts',
      'Foreign Languages and Literature',
      'History and International Studies',
      'Linguistics and Nigerian Languages',
      'Mass Communication',
      'Music',
      'Theatre and Film Studies'
    ]
  },
  {
    faculty: 'Basic Medical Sciences',
    departments: [
      'Anatomy',
      'Medical Biochemistry',
      'Physiology'
    ]
  },
  {
    faculty: 'Biological Sciences',
    departments: [
      'Biochemistry',
      'Plant Sciences',
      'Microbiology',
      'Zoology'
    ]
  },
  {
    faculty: 'Business Administration',
    departments: [
      'Accountancy',
      'Banking and Finance',
      'Business Administration',
      'Management',
      'Marketing'
    ]
  },
  {
    faculty: 'Dentistry',
    departments: ['Dentistry']
  },
  {
    faculty: 'Education',
    departments: [
      'Adult Education and Extramural Studies',
      'Arts Education',
      'Computer Education',
      'Educational Foundation',
      'Health and Physical Education',
      'Home Economics Education',
      'Library and Information Science',
      'Science Education',
      'Social Sciences Education',
      'Vocational Teacher Education'
    ]
  },
  {
    faculty: 'Engineering',
    departments: [
      'Agricultural and Bioresources Engineering',
      'Civil Engineering',
      'Electrical Engineering',
      'Electronic Engineering',
      'Materials and Metallurgical Engineering',
      'Mechanical Engineering'
    ]
  },
  {
    faculty: 'Environmental Studies',
    departments: [
      'Architecture',
      'Building',
      'Estate Management',
      'Surveying and Geodesy',
      'Urban and Regional Planning'
    ]
  },
  {
    faculty: 'Health Sciences and Technology',
    departments: [
      'Medical Laboratory Science',
      'Medical Rehabilitation',
      'Nursing Sciences'
    ]
  },
  {
    faculty: 'Law',
    departments: [
      'International Law and Jurisprudence',
      'Public and Private Law',
      'Property Law'
    ]
  },
  {
    faculty: 'Medical Sciences',
    departments: ['Medicine and Surgery']
  },
  {
    faculty: 'Pharmaceutical Sciences',
    departments: [
      'Clinical Pharmacy',
      'Pharmaceutics',
      'Pharmaceutical and Medicinal Chemistry',
      'Pharmaceutical Technology',
      'Pharmacognosy',
      'Pharmacognosy and Environmental Medicine',
      'Pharmacology and Toxicology'
    ]
  },
  {
    faculty: 'Physical Sciences',
    departments: [
      'Computer Science',
      'Geology',
      'Mathematics',
      'Physics and Astronomy',
      'Pure and Industrial Chemistry',
      'Statistics'
    ]
  },
  {
    faculty: 'Social Sciences',
    departments: [
      'Economics',
      'Geography',
      'Philosophy',
      'Political Science',
      'Public Administration and Local Government',
      'Psychology',
      'Religious and Cultural Studies',
      'Social Work',
      'Sociology and Anthropology'
    ]
  },
  {
    faculty: 'Veterinary Medicine',
    departments: ['Veterinary Medicine']
  }
];

// Flatten the list to a simple array of department names (no duplicates).
const ALL_DEPARTMENTS = [
  ...new Set(UNN_FACULTIES.flatMap((f) => f.departments))
];

// "  computer   science " -> "computer science"; "&" -> "and"; no periods.
function normalize(name) {
  return String(name || '')
    .toLowerCase()
    .replace(/[.&]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const LOOKUP = new Map(ALL_DEPARTMENTS.map((d) => [normalize(d), d]));

// Returns the canonical department name if it matches the list, else null.
function canonicalDepartment(value) {
  return LOOKUP.get(normalize(value)) || null;
}

module.exports = { UNN_FACULTIES, ALL_DEPARTMENTS, canonicalDepartment };
