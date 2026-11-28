// Demo data for the project demo and defense. Safe to run many times:
// INSERT OR IGNORE means nothing is duplicated.
require('dotenv').config();
const bcrypt = require('bcryptjs');
const db = require('./config/db');

const DEMO_PASSWORD = 'Password123'; // demo only - change before any real use

// 1. Demo accounts (department/level/gender feed the admin panel).
const password_hash = bcrypt.hashSync(DEMO_PASSWORD, 10);
db.prepare(`
  INSERT OR IGNORE INTO users (full_name, email, password_hash, role, department, level, gender)
  VALUES (?, ?, ?, ?, ?, ?, ?)
`).run('[PLACEHOLDER] Demo Course Rep', 'rep@example.com', password_hash, 'rep', 'Computer Science', '300', 'male');
db.prepare(`
  INSERT OR IGNORE INTO users (full_name, email, password_hash, role, department, level, gender)
  VALUES (?, ?, ?, ?, ?, ?, ?)
`).run('[PLACEHOLDER] Demo Student', 'student@example.com', password_hash, 'student', 'Computer Science', '200', 'female');

// 2. Demo courses (generic placeholders used in the project demo).
const courses = [
  ['DEMO101', '[PLACEHOLDER] Introduction to Computing', '100'],
  ['DEMO102', '[PLACEHOLDER] Introduction to Programming', '100'],
  ['DEMO201', '[PLACEHOLDER] Data Structures', '200']
];
const insertCourse = db.prepare('INSERT OR IGNORE INTO courses (code, title, level) VALUES (?, ?, ?)');
for (const [code, title, level] of courses) insertCourse.run(code, title, level);

// 2b. Course catalog: official UNN department course lists.
// Each entry auto-enrolls new students who register with that department
// and level. Major courses only (electives/ancillaries/GSP left out).
// Sources (review before a real deployment; lists can change by session):
//   - Computer Science: physicalscs.unn.edu.ng "...course-modules/" page
//   - Mathematics:      physicalscs.unn.edu.ng "mathematics-course-module/"
//   - Physics and Astronomy: physicalscs.unn.edu.ng "...course-modules/" page
//   - Statistics, Geology, Pure & Industrial Chemistry: no public list on
//     the faculty site yet ("Coming Soon") - add from the portal when available.
const CATALOG = {
  'Computer Science': [
    ['COS101', 'Introduction to Computer Science', '100'],
    ['COS102', 'Introduction to Computer System', '100'],
    ['COS104', 'Computing Practice', '100'],
    ['COS201', 'Computer Programming I', '200'],
    ['COS202', 'Computer Programming II', '200'],
    ['COS222', 'File Processing', '200'],
    ['COS251', 'Machine and Assembly Language', '200'],
    ['COS301', 'Introduction to Digital Design', '300'],
    ['COS303', 'Introduction to Micro Computer Systems', '300'],
    ['COS311', 'Numerical Methods I', '300'],
    ['COS331', 'Compiler Construction', '300'],
    ['COS333', 'Operating Systems I', '300'],
    ['COS341', 'Computer Architecture', '300'],
    ['COS352', 'Data Structures', '300'],
    ['COS372', 'Laboratory for Digital Design', '300'],
    ['COS374', 'Student Industrial Work Experience', '300'],
    ['COS451', 'Algorithms', '400'],
    ['COS461', 'Organisation of Programming Languages', '400'],
    ['COS452', 'Computer Centre Management', '400'],
    ['COS462', 'Structured Programming', '400'],
    ['COS471', 'Project', '400']
  ],
  'Mathematics': [
    ['MTH111', 'Elementary Mathematics I', '100'],
    ['MTH121', 'Elementary Mathematics II', '100'],
    ['MTH122', 'Elementary Mathematics III', '100'],
    ['MTH132', 'Elementary Mechanics I', '100'],
    ['MTH211', 'Set, Logic and Algebra', '200'],
    ['MTH215', 'Linear Algebra I', '200'],
    ['MTH218', 'Three-Dimensional Analytic Geometry', '200'],
    ['MTH216', 'Linear Algebra II', '200'],
    ['MTH221', 'Real Analysis I', '200'],
    ['MTH222', 'Elementary Differential Equations I', '200'],
    ['MTH224', 'Introduction to Numerical Analysis', '200'],
    ['MTH231', 'Elementary Mechanics II', '200'],
    ['MTH242', 'Mathematical Methods I', '200'],
    ['MTH311', 'Abstract Algebra I', '300'],
    ['MTH321', 'Metric Space Topology', '300'],
    ['MTH323', 'Complex Analysis I', '300'],
    ['MTH327', 'Elementary Differential Equation II', '300'],
    ['MTH331', 'Introduction to Mathematical Modelling', '300'],
    ['MTH312', 'Abstract Algebra II', '300'],
    ['MTH324', 'Vector and Tensor Analysis', '300'],
    ['MTH326', 'Real Analysis II', '300'],
    ['MTH328', 'Complex Analysis II', '300'],
    ['MTH421', 'Ordinary Differential Equation', '400'],
    ['MTH424', 'General Topology', '400'],
    ['MTH425', 'Lebesgue Measure and Integration', '400'],
    ['MTH428', 'Partial Differential Equations', '400'],
    ['MTH429', 'Functional Analysis', '400'],
    ['MTH452', 'Project', '400']
  ],
  'Physics and Astronomy': [
    ['PHY121', 'Fundamentals of Physics I', '100'],
    ['PHY122', 'Fundamentals of Physics II', '100'],
    ['PHY124', 'Fundamentals of Physics III', '100'],
    ['PHY195', 'Practical Physics II', '100'],
    ['PHY196', 'Practical Physics III', '100'],
    ['PHY211', 'Structure of Matter', '200'],
    ['PHY221', 'Mechanics', '200'],
    ['PHY241', 'Waves', '200'],
    ['PHY242', 'Physical Optics', '200'],
    ['PHY251', 'Electromagnetism', '200'],
    ['PHY262', 'Introduction to Atomic and Nuclear Physics', '200'],
    ['PHY292', 'Practical Physics IV', '200'],
    ['PHY301', 'Methods of Theoretical Physics I', '300'],
    ['PHY302', 'Methods of Theoretical Physics II', '300'],
    ['PHY311', 'Solid State Physics I', '300'],
    ['PHY321', 'Relativity Physics', '300'],
    ['PHY331', 'Thermal Physics', '300'],
    ['PHY351', 'Electronics', '300'],
    ['PHY362', 'Quantum Mechanics I', '300'],
    ['PHY382', 'Introduction to Nanoscience and Nanotechnology', '300'],
    ['PHY391', 'Practical Physics V', '300'],
    ['PHY392', 'Practical Physics VI', '300'],
    ['PHY393', 'Workshop Course I (Mechanical)', '300'],
    ['PHY394', 'Workshop Course II (Electronics)', '300'],
    ['PHY396', 'Measurements and Instrumentation', '300'],
    ['PHY401', 'Computational Physics', '400'],
    ['PHY403', 'General Physics', '400'],
    ['PHY416', 'Solid State Physics', '400'],
    ['PHY421', 'Analytical Mechanics', '400'],
    ['PHY438', 'Statistical Physics', '400'],
    ['PHY451', 'Electromagnetic Theory', '400'],
    ['PHY461', 'Quantum Mechanics II', '400'],
    ['PHY462', 'Nuclear Physics', '400'],
    ['PHY491', 'Practical Physics VII', '400'],
    ['PHY492', 'Practical Physics VIII', '400'],
    ['PHY494', 'Project', '400']
  ]
};

const insertCatalogCourse = db.prepare(
  'INSERT OR IGNORE INTO courses (code, title, level, department) VALUES (?, ?, ?, ?)'
);
for (const [department, courseList] of Object.entries(CATALOG)) {
  for (const [code, title, level] of courseList) {
    insertCatalogCourse.run(code, title, level, department);
  }
}

// 3. The demo student follows DEMO101 and DEMO102.
const student = db.prepare('SELECT id FROM users WHERE email = ?').get('student@example.com');
const demo101 = db.prepare('SELECT id FROM courses WHERE code = ?').get('DEMO101');
const demo102 = db.prepare('SELECT id FROM courses WHERE code = ?').get('DEMO102');
const insertEnrollment = db.prepare('INSERT OR IGNORE INTO enrollments (user_id, course_id) VALUES (?, ?)');
insertEnrollment.run(student.id, demo101.id);
insertEnrollment.run(student.id, demo102.id);

// 4. Three timetable entries, only when the timetable is still empty.
const entryCount = db.prepare('SELECT COUNT(*) AS n FROM timetable_entries').get().n;
if (entryCount === 0) {
  const rep = db.prepare('SELECT id FROM users WHERE email = ?').get('rep@example.com');
  const demo201 = db.prepare('SELECT id FROM courses WHERE code = ?').get('DEMO201');
  const insertEntry = db.prepare(`
    INSERT INTO timetable_entries (course_id, day_of_week, start_time, end_time, venue, lecturer, created_by)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  insertEntry.run(demo101.id, 'Monday', '08:00', '10:00', '[PLACEHOLDER] Lecture Hall A1', '[PLACEHOLDER] Lecturer One', rep.id);
  insertEntry.run(demo102.id, 'Tuesday', '10:00', '12:00', '[PLACEHOLDER] Lecture Hall B2', '[PLACEHOLDER] Lecturer Two', rep.id);
  insertEntry.run(demo201.id, 'Thursday', '14:00', '16:00', '[PLACEHOLDER] Computer Lab 1', '[PLACEHOLDER] Lecturer Three', rep.id);
}

// 5. One example academic event a week from now (only if the table is empty).
const eventCount = db.prepare('SELECT COUNT(*) AS n FROM events').get().n;
if (eventCount === 0) {
  const rep = db.prepare('SELECT id FROM users WHERE email = ?').get('rep@example.com');
  const inOneWeek = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  db.prepare(`
    INSERT INTO events (course_id, title, description, event_type, event_date, event_time, created_by)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(
    demo101.id, '[PLACEHOLDER] Test 1',
    'First test covering weeks 1 to 4. Come with your calculator and ID card.',
    'test', inOneWeek, '09:00', rep.id
  );
}

console.log('Seed complete.');
console.log('Demo rep:     rep@example.com / ' + DEMO_PASSWORD);
console.log('Demo student: student@example.com / ' + DEMO_PASSWORD);
