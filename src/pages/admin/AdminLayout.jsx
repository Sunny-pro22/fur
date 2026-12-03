import React from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';

export default function AdminLayout() {
  const { signOut, user } = useAuth();
  const navigate = useNavigate();
  const handleLogout = async () => {
    await signOut();
    navigate('/admin', { replace: true });
  };
  return (
    <div className="admin">
      <header className="admin__topbar">
        <Link to="/admin/dashboard" className="admin__brand">
          <span className="nav__brand-mark">K</span>
          <span>KJL Admin</span>
        </Link>
        <nav className="admin__nav">
          <NavLink to="/admin/dashboard" end>Dashboard</NavLink>
          <NavLink to="/admin/products">Products</NavLink>
          <NavLink to="/admin/works">Works</NavLink>
        </nav>
        <div className="admin__actions">
          <span className="admin__user">{user?.email}</span>
          <Link to="/" className="btn btn--ghost">View site</Link>
          <button className="btn btn--solid" onClick={handleLogout}>Logout</button>
        </div>
      </header>
      <main className="admin__main">
        <Outlet />
      </main>
    </div>
  );
}
