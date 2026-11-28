// Rep/admin dashboard: manage timetable entries, post announcements, add courses.
// Every change notifies the followers of the course by email.
import { useEffect, useState } from 'react';
import {
  courses as fetchCourses,
  timetable as fetchTimetable,
  addCourse,
  addEntry,
  updateEntry,
  deleteEntry,
  addAnnouncement,
  addEvent,
  repCodes as fetchRepCodes,
  createRepCode,
  deleteRepCode,
  departments as fetchDepartments
} from '../services/api';
import { Loading, ErrorMessage, Success } from '../components/Feedback';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const EVENT_TYPES = ['test', 'assignment', 'exam', 'other'];

const EMPTY_ENTRY = { course_id: '', day_of_week: 'Monday', start_time: '', end_time: '', venue: '', lecturer: '' };
const EMPTY_ANNOUNCEMENT = { course_id: '', title: '', message: '' };
const EMPTY_COURSE = { code: '', title: '', level: '', department: '' };
const EMPTY_EVENT = { course_id: '', event_type: 'test', title: '', description: '', event_date: '', event_time: '' };

export default function Dashboard() {
  const [courses, setCourses] = useState([]);
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);

  const [entryForm, setEntryForm] = useState(EMPTY_ENTRY);
  const [editingId, setEditingId] = useState(null); // null = adding, number = editing
  const [announcementForm, setAnnouncementForm] = useState(EMPTY_ANNOUNCEMENT);
  const [courseForm, setCourseForm] = useState(EMPTY_COURSE);
  const [eventForm, setEventForm] = useState(EMPTY_EVENT);
  const [facultyGroups, setFacultyGroups] = useState([]);
  const [codes, setCodes] = useState([]);
  const [codeLabel, setCodeLabel] = useState('');
  const [newCode, setNewCode] = useState(''); // last generated code, shown once

  async function loadData() {
    setLoading(true);
    try {
      const [courseList, entryList] = await Promise.all([fetchCourses(), fetchTimetable()]);
      setCourses(courseList);
      setEntries(entryList);
      setError('');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
    loadCodes();
    fetchDepartments().then((d) => setFacultyGroups(d.faculties)).catch(() => {});
  }, []);

  function loadCodes() {
    fetchRepCodes()
      .then(setCodes)
      .catch((err) => setError(err.message));
  }

  // Runs an action, showing its success or error message.
  async function run(action, successMessage) {
    setError('');
    setNotice('');
    setBusy(true);
    try {
      await action();
      setNotice(successMessage);
      return true;
    } catch (err) {
      setError(err.message);
      return false;
    } finally {
      setBusy(false);
    }
  }

  function startEdit(entry) {
    setEditingId(entry.id);
    setEntryForm({
      course_id: String(entry.course_id),
      day_of_week: entry.day_of_week,
      start_time: entry.start_time,
      end_time: entry.end_time,
      venue: entry.venue,
      lecturer: entry.lecturer || ''
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function cancelEdit() {
    setEditingId(null);
    setEntryForm(EMPTY_ENTRY);
  }

  async function handleEntrySubmit(event) {
    event.preventDefault();
    const payload = {
      course_id: Number(entryForm.course_id),
      day_of_week: entryForm.day_of_week,
      start_time: entryForm.start_time,
      end_time: entryForm.end_time,
      venue: entryForm.venue.trim(),
      lecturer: entryForm.lecturer.trim()
    };
    const ok = editingId
      ? await run(() => updateEntry(editingId, payload), 'Entry updated. Followers are being emailed.')
      : await run(() => addEntry(payload), 'Entry added. Followers are being emailed.');
    if (ok) {
      cancelEdit();
      loadData();
    }
  }

  async function handleDeleteEntry(entry) {
    const sure = window.confirm(
      'Delete the ' + entry.course_code + ' class on ' + entry.day_of_week +
      ' ' + entry.start_time + '-' + entry.end_time + '? Followers will be emailed.'
    );
    if (!sure) return;
    const ok = await run(() => deleteEntry(entry.id), 'Entry deleted. Followers are being emailed.');
    if (ok) {
      if (editingId === entry.id) cancelEdit();
      loadData();
    }
  }

  async function handleAnnouncementSubmit(event) {
    event.preventDefault();
    const payload = {
      course_id: Number(announcementForm.course_id),
      title: announcementForm.title.trim(),
      message: announcementForm.message.trim()
    };
    const ok = await run(
      () => addAnnouncement(payload),
      'Announcement posted. Followers are being emailed.'
    );
    if (ok) setAnnouncementForm(EMPTY_ANNOUNCEMENT);
  }

  async function handleCourseSubmit(event) {
    event.preventDefault();
    const payload = {
      code: courseForm.code.trim(),
      title: courseForm.title.trim()
    };
    if (courseForm.level.trim()) payload.level = courseForm.level.trim();
    if (courseForm.department.trim()) payload.department = courseForm.department.trim();
    const ok = await run(() => addCourse(payload), 'Course added.');
    if (ok) {
      setCourseForm(EMPTY_COURSE);
      loadData();
    }
  }

  async function handleEventSubmit(e) {
    e.preventDefault();
    const payload = {
      course_id: Number(eventForm.course_id),
      event_type: eventForm.event_type,
      title: eventForm.title.trim(),
      description: eventForm.description.trim(),
      event_date: eventForm.event_date,
      event_time: eventForm.event_time
    };
    const ok = await run(() => addEvent(payload), 'Event posted. Followers are being notified.');
    if (ok) setEventForm(EMPTY_EVENT);
  }

  async function handleCreateCode(e) {
    e.preventDefault();
    setError('');
    setNotice('');
    setNewCode('');
    setBusy(true);
    try {
      const created = await createRepCode(codeLabel.trim());
      setNewCode(created.code);
      setCodeLabel('');
      loadCodes();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleDeleteCode(code) {
    if (!window.confirm('Delete code ' + code.code + '? Assistants can no longer register with it.')) return;
    setError('');
    setNotice('');
    setBusy(true);
    try {
      const data = await deleteRepCode(code.id);
      setNotice(data.message);
      loadCodes();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <h1>Rep Dashboard</h1>
      <p className="hint">Changes you save here are emailed to everyone following the course.</p>
      <ErrorMessage message={error} />
      <Success message={notice} />
      {loading ? (
        <Loading />
      ) : (
        <>
          {/* (a) Add or edit a timetable entry */}
          <section className="card">
            <h2>{editingId ? 'Edit timetable entry' : 'Add timetable entry'}</h2>
            <form onSubmit={handleEntrySubmit}>
              <label htmlFor="entry-course">Course
                <select
                  id="entry-course"
                  value={entryForm.course_id}
                  onChange={(e) => setEntryForm({ ...entryForm, course_id: e.target.value })}
                  required
                >
                  <option value="" disabled>Choose a course</option>
                  {courses.map((c) => (
                    <option key={c.id} value={c.id}>{c.code} — {c.title}</option>
                  ))}
                </select>
              </label>
              <div className="form-row-3">
                <label htmlFor="entry-day">Day
                  <select
                    id="entry-day"
                    value={entryForm.day_of_week}
                    onChange={(e) => setEntryForm({ ...entryForm, day_of_week: e.target.value })}
                  >
                    {DAYS.map((day) => (
                      <option key={day} value={day}>{day}</option>
                    ))}
                  </select>
                </label>
                <label htmlFor="entry-start">Start time
                  <input
                    id="entry-start"
                    type="time"
                    value={entryForm.start_time}
                    onChange={(e) => setEntryForm({ ...entryForm, start_time: e.target.value })}
                    required
                  />
                </label>
                <label htmlFor="entry-end">End time
                  <input
                    id="entry-end"
                    type="time"
                    value={entryForm.end_time}
                    onChange={(e) => setEntryForm({ ...entryForm, end_time: e.target.value })}
                    required
                  />
                </label>
              </div>
              <div className="form-row">
                <label htmlFor="entry-venue">Venue
                  <input
                    id="entry-venue"
                    type="text"
                    value={entryForm.venue}
                    onChange={(e) => setEntryForm({ ...entryForm, venue: e.target.value })}
                    required
                  />
                </label>
                <label htmlFor="entry-lecturer">Lecturer (optional)
                  <input
                    id="entry-lecturer"
                    type="text"
                    value={entryForm.lecturer}
                    onChange={(e) => setEntryForm({ ...entryForm, lecturer: e.target.value })}
                  />
                </label>
              </div>
              <div className="button-row">
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={busy || !entryForm.course_id}
                >
                  {editingId ? 'Save change and notify' : 'Add and notify'}
                </button>
                {editingId && (
                  <button type="button" className="btn" onClick={cancelEdit}>Cancel</button>
                )}
              </div>
            </form>
          </section>

          {/* (b2) Post an academic event */}
          <section className="card">
            <h2>Post an academic event</h2>
            <p className="hint">Tests, assignment or project deadlines, exams — followers are notified immediately.</p>
            <form onSubmit={handleEventSubmit}>
              <label htmlFor="event-course">Course
                <select
                  id="event-course"
                  value={eventForm.course_id}
                  onChange={(e) => setEventForm({ ...eventForm, course_id: e.target.value })}
                  required
                >
                  <option value="" disabled>Choose a course</option>
                  {courses.map((c) => (
                    <option key={c.id} value={c.id}>{c.code} — {c.title}</option>
                  ))}
                </select>
              </label>
              <div className="form-row">
                <label htmlFor="event-type">Event type
                  <select
                    id="event-type"
                    value={eventForm.event_type}
                    onChange={(e) => setEventForm({ ...eventForm, event_type: e.target.value })}
                  >
                    <option value="test">Test</option>
                    <option value="assignment">Assignment / Project</option>
                    <option value="exam">Exam</option>
                    <option value="other">Other</option>
                  </select>
                </label>
                <label htmlFor="event-date">Date
                  <input
                    id="event-date"
                    type="date"
                    value={eventForm.event_date}
                    onChange={(e) => setEventForm({ ...eventForm, event_date: e.target.value })}
                    required
                  />
                </label>
              </div>
              <label htmlFor="event-title">Title
                <input
                  id="event-title"
                  type="text"
                  placeholder="e.g. Test 1 — Weeks 1 to 4"
                  value={eventForm.title}
                  onChange={(e) => setEventForm({ ...eventForm, title: e.target.value })}
                  required
                />
              </label>
              <div className="form-row">
                <label htmlFor="event-time">Time (optional)
                  <input
                    id="event-time"
                    type="time"
                    value={eventForm.event_time}
                    onChange={(e) => setEventForm({ ...eventForm, event_time: e.target.value })}
                  />
                </label>
                <span className="form-spacer" aria-hidden="true"></span>
              </div>
              <label htmlFor="event-description">Details (optional)
                <textarea
                  id="event-description"
                  placeholder="What to bring, topics covered, submission format..."
                  value={eventForm.description}
                  onChange={(e) => setEventForm({ ...eventForm, description: e.target.value })}
                />
              </label>
              <div className="button-row">
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={busy || !eventForm.course_id}
                >
                  Post event and notify
                </button>
              </div>
            </form>
          </section>

          {/* (b) Post an announcement */}
          <section className="card">
            <h2>Post an announcement</h2>
            <form onSubmit={handleAnnouncementSubmit}>
              <label htmlFor="ann-course">Course
                <select
                  id="ann-course"
                  value={announcementForm.course_id}
                  onChange={(e) => setAnnouncementForm({ ...announcementForm, course_id: e.target.value })}
                  required
                >
                  <option value="" disabled>Choose a course</option>
                  {courses.map((c) => (
                    <option key={c.id} value={c.id}>{c.code} — {c.title}</option>
                  ))}
                </select>
              </label>
              <label htmlFor="ann-title">Title
                <input
                  id="ann-title"
                  type="text"
                  value={announcementForm.title}
                  onChange={(e) => setAnnouncementForm({ ...announcementForm, title: e.target.value })}
                  required
                />
              </label>
              <label htmlFor="ann-message">Message
                <textarea
                  id="ann-message"
                  value={announcementForm.message}
                  onChange={(e) => setAnnouncementForm({ ...announcementForm, message: e.target.value })}
                  required
                />
              </label>
              <div className="button-row">
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={busy || !announcementForm.course_id}
                >
                  Post and notify
                </button>
              </div>
            </form>
          </section>

          {/* (c) Current timetable with Edit and Delete */}
          <section className="card">
            <h2>Current timetable</h2>
            {entries.length === 0 ? (
              <p className="empty-state">No timetable entries yet. Add the first class above.</p>
            ) : (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Course</th>
                      <th>Day</th>
                      <th>Time</th>
                      <th>Venue</th>
                      <th>Lecturer</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {entries.map((entry) => (
                      <tr key={entry.id}>
                        <td>{entry.course_code}</td>
                        <td>{entry.day_of_week}</td>
                        <td>{entry.start_time}–{entry.end_time}</td>
                        <td>{entry.venue}</td>
                        <td>{entry.lecturer || '—'}</td>
                        <td>
                          <div className="button-row">
                            <button type="button" className="btn btn-small" onClick={() => startEdit(entry)}>Edit</button>
                            <button type="button" className="btn btn-small btn-danger" onClick={() => handleDeleteEntry(entry)}>Delete</button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* (d) Add a course */}
          <section className="card">
            <h2>Add a course</h2>
            <form onSubmit={handleCourseSubmit}>
              <div className="form-row">
                <label htmlFor="course-code">Course code
                  <input
                    id="course-code"
                    type="text"
                    placeholder="e.g. CSC201"
                    value={courseForm.code}
                    onChange={(e) => setCourseForm({ ...courseForm, code: e.target.value })}
                    required
                  />
                </label>
                <label htmlFor="course-level">Level (optional)
                  <input
                    id="course-level"
                    type="text"
                    placeholder="e.g. 200"
                    value={courseForm.level}
                    onChange={(e) => setCourseForm({ ...courseForm, level: e.target.value })}
                  />
                </label>
              </div>
              <label htmlFor="course-title">Course title
                <input
                  id="course-title"
                  type="text"
                  placeholder="e.g. Data Structures"
                  value={courseForm.title}
                  onChange={(e) => setCourseForm({ ...courseForm, title: e.target.value })}
                  required
                />
              </label>
              <label htmlFor="course-department">Department (optional)
                <select
                  id="course-department"
                  value={courseForm.department}
                  onChange={(e) => setCourseForm({ ...courseForm, department: e.target.value })}
                >
                  <option value="">— No department (standalone course) —</option>
                  {facultyGroups.map((group) => (
                    <optgroup key={group.faculty} label={group.faculty + ' Faculty'}>
                      {group.departments.map((dept) => (
                        <option key={dept} value={dept}>{dept}</option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </label>
              <p className="hint">
                Tip: set the department AND level to add the course to the catalog —
                new students registering for that department and level will follow it automatically.
              </p>
              <div className="button-row">
                <button type="submit" className="btn btn-primary" disabled={busy}>Add course</button>
              </div>
            </form>
          </section>

          {/* (e) Assistant rep codes (v2) */}
          <section className="card">
            <h2>Assistant class rep codes</h2>
            <p className="hint">
              Create a code and share it with your assistant. When they register with it,
              they get the same rep powers as you. Revoke a code at any time.
            </p>
            {newCode && (
              <div className="new-code-box" role="status">
                New code: <strong>{newCode}</strong> — share this with your assistant now; it is shown once here.
              </div>
            )}
            <form onSubmit={handleCreateCode}>
              <label htmlFor="code-label">Label (optional)
                <input
                  id="code-label"
                  type="text"
                  placeholder="e.g. Assistant rep 1"
                  value={codeLabel}
                  onChange={(e) => setCodeLabel(e.target.value)}
                />
              </label>
              <div className="button-row">
                <button type="submit" className="btn btn-primary" disabled={busy}>Create code</button>
              </div>
            </form>
            {codes.length === 0 ? (
              <p className="empty-state">No codes yet. Create one to add an assistant.</p>
            ) : (
              <ul className="code-list">
                {codes.map((c) => (
                  <li key={c.id}>
                    <span className="code-value"><strong>{c.code}</strong>{c.label ? ` — ${c.label}` : ''}</span>
                    <button type="button" className="btn btn-small btn-danger" onClick={() => handleDeleteCode(c)} disabled={busy}>
                      Delete
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </>
  );
}
