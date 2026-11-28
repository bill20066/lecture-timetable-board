// Top navigation, hidden when logged out. Active link is highlighted.
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, isRep, logout } = useAuth();
  const navigate = useNavigate();

  if (!user) return null;

  function handleLogout() {
    logout();
    navigate('/login');
  }

  return (
    <header className="navbar">
      <nav className="navbar-inner container" aria-label="Main navigation">
        <NavLink to="/" className="brand">Lecture Board</NavLink>
        <NavLink to="/" end className="nav-link">Timetable</NavLink>
        <NavLink to="/announcements" className="nav-link">Announcements</NavLink>
        {isRep && <NavLink to="/dashboard" className="nav-link">Rep Dashboard</NavLink>}
        {user.role === 'admin' && <NavLink to="/admin" className="nav-link">Admin</NavLink>}
        <span className="nav-user">{user.full_name}</span>
        <button type="button" className="btn btn-small" onClick={handleLogout}>Log out</button>
      </nav>
    </header>
  );
}
