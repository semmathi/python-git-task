import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function ProtectedRoute({ children }) {
  const { session, loading } = useAuth();
  if (loading) return <div className="loading-screen">Loading your secure demo banking session…</div>;
  return session ? children : <Navigate to="/login" replace />;
}
