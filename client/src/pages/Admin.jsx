// Admin panel (v2): records of everyone registered - department, level,
// gender - plus totals. Admin-only; the server enforces it too.
import { useEffect, useMemo, useState } from 'react';
import { adminRecords } from '../services/api';
import { Loading, ErrorMessage } from '../components/Feedback';

export default function Admin() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('');
  const [levelFilter, setLevelFilter] = useState('');
  const [genderFilter, setGenderFilter] = useState('');

  useEffect(() => {
    adminRecords()
      .then((d) => {
        setData(d);
        setLoading(false);
      })
      .catch((err) => {
        setError(err.message);
        setLoading(false);
      });
  }, []);

  // Unique, sorted filter options from the data itself.
  const options = useMemo(() => {
    if (!data) return { departments: [], levels: [], genders: [] };
    const uniq = (list) => [...new Set(list.filter(Boolean))].sort();
    return {
      departments: uniq(data.users.map((u) => u.department)),
      levels: uniq(data.users.map((u) => u.level)),
      genders: uniq(data.users.map((u) => u.gender))
    };
  }, [data]);

  if (loading) return <Loading />;
  if (error) return <ErrorMessage message={error} />;
  if (!data) return null;

  const filtered = data.users.filter((u) =>
    (!departmentFilter || u.department === departmentFilter) &&
    (!levelFilter || u.level === levelFilter) &&
    (!genderFilter || u.gender === genderFilter)
  );

  return (
    <>
      <h1>Admin panel</h1>
      <p className="hint">Records of everyone registered on the board, by department, level and gender.</p>

      <section className="card">
        <h2>Overview</h2>
        <div className="stats-grid">
          <div className="stat-card"><strong>{data.total}</strong><span>Total registered</span></div>
          {data.counts.by_role.map((r) => (
            <div className="stat-card" key={r.name}>
              <strong>{r.n}</strong><span>{r.name === 'rep' ? 'Course reps' : r.name === 'admin' ? 'Admins' : 'Students'}</span>
            </div>
          ))}
          {data.counts.by_gender.map((g) => (
            <div className="stat-card" key={g.name}>
              <strong>{g.n}</strong><span>{g.name === 'male' ? 'Male' : 'Female'}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="card">
        <h2>By department</h2>
        {data.counts.by_department.length === 0 ? (
          <p className="empty-state">No departments yet.</p>
        ) : (
          <ul className="stat-list">
            {data.counts.by_department.map((d) => (
              <li key={d.name || 'none'}>{d.name || '(not set)'} <span>{d.n}</span></li>
            ))}
          </ul>
        )}
        <h2>By level</h2>
        <ul className="stat-list">
          {data.counts.by_level.map((l) => (
            <li key={l.name || 'none'}>Level {l.name || '(not set)'} <span>{l.n}</span></li>
          ))}
        </ul>
      </section>

      <section className="card">
        <h2>Registered users</h2>
        <div className="form-row">
          <label htmlFor="filter-department">Department
            <select id="filter-department" value={departmentFilter} onChange={(e) => setDepartmentFilter(e.target.value)}>
              <option value="">All departments</option>
              {options.departments.map((d) => <option key={d} value={d}>{d}</option>)}
            </select>
          </label>
          <label htmlFor="filter-level">Level
            <select id="filter-level" value={levelFilter} onChange={(e) => setLevelFilter(e.target.value)}>
              <option value="">All levels</option>
              {options.levels.map((l) => <option key={l} value={l}>{l}</option>)}
            </select>
          </label>
          <label htmlFor="filter-gender">Gender
            <select id="filter-gender" value={genderFilter} onChange={(e) => setGenderFilter(e.target.value)}>
              <option value="">All</option>
              {options.genders.map((g) => <option key={g} value={g}>{g === 'male' ? 'Male' : 'Female'}</option>)}
            </select>
          </label>
        </div>
        <p className="hint">{filtered.length} of {data.total} shown</p>
        {filtered.length === 0 ? (
          <p className="empty-state">Nobody matches these filters.</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Department</th>
                  <th>Level</th>
                  <th>Gender</th>
                  <th>Joined</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((u) => (
                  <tr key={u.id}>
                    <td>{u.full_name}</td>
                    <td>{u.email}</td>
                    <td>{u.role}</td>
                    <td>{u.department || '—'}</td>
                    <td>{u.level || '—'}</td>
                    <td>{u.gender ? (u.gender === 'male' ? 'Male' : 'Female') : '—'}</td>
                    <td>{new Date(u.created_at).toLocaleString('en-NG', { day: 'numeric', month: 'short', year: 'numeric' })}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
