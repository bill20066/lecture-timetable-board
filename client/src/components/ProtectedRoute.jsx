// Guards protected pages. Not logged in -> redirect to /login.
// repOnly and the user is not rep/admin -> redirect to /.
// adminOnly and the user is not admin -> redirect to /.
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function ProtectedRoute({ children, repOnly = false, adminOnly = false }) {
  const { user, isRep } = useAuth();
  const location = useLocation();

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }
  if (repOnly && !isRep) {
    return <Navigate to="/" replace />;
  }
  if (adminOnly && user.role !== 'admin') {
    return <Navigate to="/" replace />;
  }
  return children;
}
