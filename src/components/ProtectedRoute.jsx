import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function ProtectedRoute({ children }) {
  const { session, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="admin-loading">
        <span className="admin-spinner" /> Loading…
      </div>
    );
  }
  if (!session) {
    return <Navigate to="/admin" replace state={{ from: location }} />;
  }
  return children;
}