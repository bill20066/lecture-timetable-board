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

// 2b. Course catalog: official UNN BSc Computer Science core courses.
// Source: physicalscs.unn.edu.ng "Computer Science Department - Course
// Modules" (review before a real deployment; courses can change by session).
// New students who register with department "Computer Science" and a level
// below automatically follow ALL these courses of that level.
// General studies (GSP) and elective ancillary courses are intentionally
// left out - paste more lists from the portal to extend the catalog.
const CS = 'Computer Science';
const unnCsCatalog = [
  // 100 level
  ['COS101', 'Introduction to Computer Science', '100'],
  ['COS102', 'Introduction to Computer System', '100'],
  ['COS104', 'Computing Practice', '100'],
  // 200 level
  ['COS201', 'Computer Programming I', '200'],
  ['COS202', 'Computer Programming II', '200'],
  ['COS222', 'File Processing', '200'],
  ['COS251', 'Machine and Assembly Language', '200'],
  // 300 level
  ['COS301', 'Introduction to Digital Design', '300'],
  ['COS303', 'Introduction to Micro Computer Systems', '300'],
  ['COS311', 'Numerical Methods I', '300'],
  ['COS331', 'Compiler Construction', '300'],
  ['COS333', 'Operating Systems I', '300'],
  ['COS341', 'Computer Architecture', '300'],
  ['COS352', 'Data Structures', '300'],
  ['COS372', 'Laboratory for Digital Design', '300'],
  ['COS374', 'Student Industrial Work Experience', '300'],
  // 400 level
  ['COS451', 'Algorithms', '400'],
  ['COS461', 'Organisation of Programming Languages', '400'],
  ['COS452', 'Computer Centre Management', '400'],
  ['COS462', 'Structured Programming', '400'],
  ['COS471', 'Project', '400']
];
const insertCatalogCourse = db.prepare(
  'INSERT OR IGNORE INTO courses (code, title, level, department) VALUES (?, ?, ?, ?)'
);
for (const [code, title, level] of unnCsCatalog) insertCatalogCourse.run(code, title, level, CS);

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
