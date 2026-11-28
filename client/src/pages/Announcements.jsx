// Announcements feed, newest first, plus academic events (soonest first).
// Timetable changes get an orange border and badge; general notices blue;
// events are labelled by type (test, assignment, exam).
import { useEffect, useState } from 'react';
import {
  announcements as fetchAnnouncements,
  courses as fetchCourses,
  events as fetchEvents
} from '../services/api';
import { Loading, ErrorMessage } from '../components/Feedback';

const EVENT_LABELS = { test: 'Test', assignment: 'Assignment', exam: 'Exam', other: 'Event' };

export default function Announcements() {
  const [courses, setCourses] = useState([]);
  const [items, setItems] = useState([]);
  const [eventItems, setEventItems] = useState([]);
  const [courseFilter, setCourseFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [loadingEvents, setLoadingEvents] = useState(true);
  const [error, setError] = useState('');

  // Load the course list for the filter dropdown.
  useEffect(() => {
    fetchCourses()
      .then(setCourses)
      .catch((err) => setError(err.message));
  }, []);

  // Load announcements; cancel the request when the filter changes.
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    fetchAnnouncements(courseFilter, controller.signal)
      .then((data) => {
        setItems(data);
        setError('');
        setLoading(false);
      })
      .catch((err) => {
        if (err.name === 'AbortError') return;
        setError(err.message);
        setLoading(false);
      });
    return () => controller.abort();
  }, [courseFilter]);

  // Academic events for the same filter, also cancelled on filter change.
  useEffect(() => {
    const controller = new AbortController();
    setLoadingEvents(true);
    fetchEvents(courseFilter, controller.signal)
      .then((data) => {
        setEventItems(data);
        setLoadingEvents(false);
      })
      .catch((err) => {
        if (err.name === 'AbortError') return;
        setError(err.message);
        setLoadingEvents(false);
      });
    return () => controller.abort();
  }, [courseFilter]);

  return (
    <>
      <h1>Announcements</h1>
      <ErrorMessage message={error} />

      <section className="card">
        <label htmlFor="announcement-filter">Show course</label>
        <select
          id="announcement-filter"
          value={courseFilter}
          onChange={(e) => setCourseFilter(e.target.value)}
        >
          <option value="">All courses</option>
          {courses.map((course) => (
            <option key={course.id} value={course.id}>{course.code} — {course.title}</option>
          ))}
        </select>

        {/* Academic events (tests, assignments, exams) - soonest first. */}
        <h2>Academic events</h2>
        {loadingEvents ? (
          <Loading />
        ) : eventItems.length === 0 ? (
          <p className="empty-state">No tests, assignments or exams posted yet.</p>
        ) : (
          eventItems.map((e) => (
            <article key={'event-' + e.id} className="announcement is-event">
              <div className="announcement-head">
                <span className={'badge badge-' + e.event_type}>
                  {EVENT_LABELS[e.event_type] || 'Event'}
                </span>
                <span className="announcement-meta">{e.course_code}</span>
              </div>
              <h3>{e.title}</h3>
              <div className="announcement-meta">
                {new Date(e.event_date + (e.event_time ? 'T' + e.event_time + ':00' : 'T00:00:00'))
                  .toLocaleString('en-NG', {
                    weekday: 'short', day: 'numeric', month: 'short', year: 'numeric',
                    ...(e.event_time ? { hour: '2-digit', minute: '2-digit', hour12: true } : {})
                  })}
                {e.posted_by ? ` · Posted by ${e.posted_by}` : ''}
              </div>
              {e.description ? <p className="announcement-message">{e.description}</p> : null}
            </article>
          ))
        )}

        {/* Regular announcements, newest first. */}
        <h2>Announcements</h2>
        {loading ? (
          <Loading />
        ) : items.length === 0 ? (
          <p className="empty-state">No announcements yet. When your course rep posts a change, it will appear here.</p>
        ) : (
          items.map((a) => (
            <article key={a.id} className={a.type === 'change' ? 'announcement is-change' : 'announcement'}>
              <div className="announcement-head">
                <span className={a.type === 'change' ? 'badge badge-change' : 'badge badge-notice'}>
                  {a.type === 'change' ? 'Timetable change' : 'Notice'}
                </span>
                <span className="announcement-meta">{a.course_code}</span>
              </div>
              <h3>{a.title}</h3>
              <div className="announcement-meta">
                {new Date(a.created_at).toLocaleString('en-NG')}
                {a.posted_by ? ` · Posted by ${a.posted_by}` : ''}
              </div>
              <p className="announcement-message">{a.message}</p>
            </article>
          ))
        )}
      </section>
    </>
  );
}
