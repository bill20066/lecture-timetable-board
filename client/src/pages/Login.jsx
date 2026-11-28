// One card that toggles between Log in and Create account.
import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { login, register } from '../services/api';
import { ErrorMessage } from '../components/Feedback';
import DepartmentsInput from '../components/DepartmentsInput';

export default function Login() {
  const { user, login: saveAuth } = useAuth();
  const navigate = useNavigate();

  const [mode, setMode] = useState('login'); // 'login' or 'register'
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [department, setDepartment] = useState('');
  const [level, setLevel] = useState('');
  const [gender, setGender] = useState('');
  const [repCode, setRepCode] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  // Already logged in? Go straight to the timetable.
  if (user) return <Navigate to="/" replace />;

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    if (mode === 'register' && !department) {
      setError('Choose your department from the list.');
      return;
    }
    setBusy(true);
    try {
      let data;
      if (mode === 'login') {
        data = await login(email.trim(), password);
      } else {
        const payload = {
          full_name: fullName.trim(),
          email: email.trim(),
          password,
          department: department.trim(),
          level,
          gender
        };
        if (repCode.trim()) payload.rep_code = repCode.trim();
        data = await register(payload);
      }
      saveAuth(data.token, data.user);
      navigate('/', { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  function switchMode(nextMode) {
    setMode(nextMode);
    setError('');
  }

  return (
    <section className="card auth-card">
      <h1>{mode === 'login' ? 'Log in' : 'Create account'}</h1>
      <ErrorMessage message={error} />
      <form onSubmit={handleSubmit}>
        {mode === 'register' && (
          <label htmlFor="full-name">Full name
            <input
              id="full-name"
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              required
            />
          </label>
        )}
        <label htmlFor="email">Email
          <input
            id="email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </label>
        <label htmlFor="password">Password
          <input
            id="password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={mode === 'register' ? 8 : undefined}
          />
        </label>
        {mode === 'register' && (
          <>
            <p className="hint">Password must be at least 8 characters.</p>
            <DepartmentsInput
              id="department"
              value={department}
              onChange={setDepartment}
              placeholder="Start typing, e.g. Computer Science..."
            />
            <div className="form-row">
              <label htmlFor="level">Level
                <select
                  id="level"
                  value={level}
                  onChange={(e) => setLevel(e.target.value)}
                  required
                >
                  <option value="" disabled>Choose level</option>
                  {['100', '200', '300', '400', '500'].map((l) => (
                    <option key={l} value={l}>{l}</option>
                  ))}
                </select>
              </label>
              <label htmlFor="gender">Gender
                <select
                  id="gender"
                  value={gender}
                  onChange={(e) => setGender(e.target.value)}
                  required
                >
                  <option value="" disabled>Choose gender</option>
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                </select>
              </label>
            </div>
            <label htmlFor="rep-code">Class rep code <span className="hint-inline">(optional)</span>
              <input
                id="rep-code"
                type="text"
                value={repCode}
                onChange={(e) => setRepCode(e.target.value)}
              />
            </label>
          </>
        )}
        <button type="submit" className="btn btn-primary" disabled={busy}>
          {busy ? 'Please wait...' : mode === 'login' ? 'Log in' : 'Create account'}
        </button>
      </form>
      <p className="switch-mode">
        {mode === 'login' ? (
          <>New here? <button type="button" className="link-button" onClick={() => switchMode('register')}>Create an account</button></>
        ) : (
          <>Already have an account? <button type="button" className="link-button" onClick={() => switchMode('login')}>Log in</button></>
        )}
      </p>
    </section>
  );
}
