// The main page: follow courses, see the weekly timetable, filter by course.
import { useEffect, useState } from 'react';
import {
  courses as fetchCourses,
  timetable as fetchTimetable,
  follow,
  unfollow
} from '../services/api';
import { Loading, ErrorMessage, Success } from '../components/Feedback';
import PushButton from '../components/PushButton';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

export default function Timetable() {
  const [courses, setCourses] = useState([]);
  const [entries, setEntries] = useState([]);
  const [courseFilter, setCourseFilter] = useState('');
  const [loadingCourses, setLoadingCourses] = useState(true);
  const [loadingEntries, setLoadingEntries] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  // Load the course list (for the follow list and the filter dropdown).
  useEffect(() => {
    let alive = true;
    setLoadingCourses(true);
    fetchCourses()
      .then((data) => { if (alive) setCourses(data); })
      .catch((err) => { if (alive) setError(err.message); })
      .finally(() => { if (alive) setLoadingCourses(false); });
    return () => { alive = false; };
  }, []);

  // Load timetable entries. The request is cancelled when the filter changes
  // so a slow older response can never overwrite a newer one.
  useEffect(() => {
    const controller = new AbortController();
    setLoadingEntries(true);
    fetchTimetable(courseFilter, controller.signal)
      .then((data) => {
        setEntries(data);
        setError('');
        setLoadingEntries(false);
      })
      .catch((err) => {
        if (err.name === 'AbortError') return; // replaced by a newer request
        setError(err.message);
        setLoadingEntries(false);
      });
    return () => controller.abort();
  }, [courseFilter]);

  async function toggleFollow(course) {
    setError('');
    setNotice('');
    try {
      const data = course.followed ? await unfollow(course.id) : await follow(course.id);
      setNotice(data.message);
      setCourses((prev) => prev.map((c) => (
        c.id === course.id ? { ...c, followed: !course.followed } : c
      )));
    } catch (err) {
      setError(err.message);
    }
  }

  // Group entries Monday to Sunday, skipping empty days.
  const grouped = DAYS
    .map((day) => ({ day, items: entries.filter((e) => e.day_of_week === day) }))
    .filter((group) => group.items.length > 0);

  return (
    <>
      <h1>Timetable</h1>
      <ErrorMessage message={error} />
      <Success message={notice} />

      <PushButton />

      <section className="card">
        <h2>Courses I follow</h2>
        <p className="hint">Follow a course to get an email when its timetable changes.</p>
        {loadingCourses ? (
          <Loading />
        ) : courses.length === 0 ? (
          <p className="empty-state">No courses have been added yet. A course rep can add courses on the dashboard.</p>
        ) : (
          <ul className="course-list">
            {courses.map((course) => (
              <li key={course.id}>
                <span className="course-code">{course.code}</span>
                <span className="course-title">
                  {course.title}
                  {course.level ? <span className="course-level"> · Level {course.level}</span> : null}
                </span>
                <button
                  type="button"
                  className={course.followed ? 'btn btn-small' : 'btn btn-small btn-primary'}
                  onClick={() => toggleFollow(course)}
                >
                  {course.followed ? 'Unfollow' : 'Follow'}
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="card">
        <h2>Weekly timetable</h2>
        <label htmlFor="course-filter">Show course</label>
        <select
          id="course-filter"
          value={courseFilter}
          onChange={(e) => setCourseFilter(e.target.value)}
        >
          <option value="">All courses</option>
          {courses.map((course) => (
            <option key={course.id} value={course.id}>{course.code} — {course.title}</option>
          ))}
        </select>

        {loadingEntries ? (
          <Loading />
        ) : grouped.length === 0 ? (
          <p className="empty-state">No classes to show yet. Check back after your course rep posts the timetable.</p>
        ) : (
          grouped.map((group) => (
            <div className="day-group" key={group.day}>
              <h3>{group.day}</h3>
              {group.items.map((entry) => (
                <div className="entry" key={entry.id}>
                  <div className="entry-time">{entry.start_time} – {entry.end_time}</div>
                  <div className="entry-course">{entry.course_code} · {entry.course_title}</div>
                  <div className="entry-detail">Venue: {entry.venue}</div>
                  {entry.lecturer ? <div className="entry-detail">Lecturer: {entry.lecturer}</div> : null}
                </div>
              ))}
            </div>
          ))
        )}
      </section>
    </>
  );
}
