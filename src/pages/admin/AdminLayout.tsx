import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Armchair,
  Boxes,
  Compass,
  FolderKanban,
  FolderPlus,
  Home,
  Images,
  Inbox,
  IndianRupee,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquareQuote,
  PlusCircle,
  Settings,
  Share2,
  Tags,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useSite } from '../../context/SiteContext';
import SetupNotice from '../../components/admin/SetupNotice';

const CORE_MANAGEMENT_LINKS = [
  { to: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/products', label: 'Furniture Management', icon: Armchair, end: true },
  { to: '/admin/products/new', label: 'Add Furniture', icon: PlusCircle, end: true },
  { to: '/admin/categories', label: 'Categories', icon: Tags, end: true },
  { to: '/admin/inventory', label: 'Inventory Management', icon: Boxes, end: true },
  { to: '/admin/pricing', label: 'Price Management', icon: IndianRupee, end: true },
  { to: '/admin/projects', label: 'Project Management', icon: FolderKanban, end: true },
  { to: '/admin/projects/new', label: 'Add New Project', icon: FolderPlus, end: true },
  { to: '/admin/enquiries', label: 'Customer Enquiries', icon: Inbox, end: true },
  { to: '/admin/social', label: 'Social Media Settings', icon: Share2, end: true },
  { to: '/admin/settings', label: 'Website Settings', icon: Settings, end: true },
];

const CONTENT_MEDIA_LINKS = [
  { to: '/admin/homepage', label: 'Homepage & Hero', icon: Home },
  { to: '/admin/rooms', label: 'Rooms & Corners', icon: Compass },
  { to: '/admin/reviews', label: 'Customer Reviews', icon: MessageSquareQuote },
  { to: '/admin/media', label: 'Media Library', icon: Images },
];

export default function AdminLayout() {
  const { user, adminProfile, signOut } = useAuth();
  const { settings } = useSite();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = async () => {
    await signOut();
    navigate('/admin', { replace: true });
  };

  return (
    <div className="admin-shell">
      <aside className={`admin-sidebar ${sidebarOpen ? 'is-open' : ''}`} data-lenis-prevent>
        <div className="admin-sidebar__brand">
          <img src={settings.logo_url || '/flogo.png'} alt={settings.business_name} />
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: 600, fontSize: '0.96rem' }}>KJL Admin</div>
            <div style={{ fontSize: '0.72rem', color: 'var(--brass-soft)' }}>
              {settings.heritage_statement}
            </div>
          </div>
          {sidebarOpen && (
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              style={{ color: '#fff' }}
              aria-label="Close sidebar"
            >
              <X size={20} />
            </button>
          )}
        </div>

        <nav className="admin-sidebar__nav" aria-label="Admin sections">
          {CORE_MANAGEMENT_LINKS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) => `admin-nav-item ${isActive ? 'is-active' : ''}`}
              >
                <Icon size={16} />
                <span>{item.label}</span>
              </NavLink>
            );
          })}

          <div
            style={{
              marginTop: 14,
              marginBottom: 4,
              paddingInline: 12,
              fontSize: '0.66rem',
              letterSpacing: '0.16em',
              textTransform: 'uppercase',
              color: 'var(--brass-soft)',
            }}
          >
            Content &amp; Media
          </div>

          {CONTENT_MEDIA_LINKS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) => `admin-nav-item ${isActive ? 'is-active' : ''}`}
              >
                <Icon size={16} />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="admin-sidebar__foot">
          <div>
            <div style={{ color: '#fff', fontWeight: 600 }}>
              {adminProfile?.full_name || user?.email}
            </div>
            <div style={{ textTransform: 'uppercase', fontSize: '0.68rem', letterSpacing: '0.1em' }}>
              Role: {adminProfile?.role ?? 'admin'}
            </div>
          </div>
          <Link to="/" className="btn btn--light-outline btn--sm">
            View Public Website
          </Link>
          <button type="button" className="btn btn--brass btn--sm" onClick={handleLogout}>
            <LogOut size={14} /> Sign Out
          </button>
        </div>
      </aside>

      <div className="admin-workspace">
        <header className="admin-topbar">
          <button
            type="button"
            className="admin-mobile-toggle"
            onClick={() => setSidebarOpen(true)}
            aria-label="Open admin menu"
          >
            <Menu size={20} />
          </button>
          <div style={{ fontSize: '0.86rem', color: 'var(--muted)' }}>
            Managing <strong>{settings.business_name}</strong>
          </div>
          <Link to="/" className="btn btn--outline btn--sm">
            Open Live Site ↗
          </Link>
        </header>

        <main className="admin-content">
          <SetupNotice />
          <Outlet />
        </main>
      </div>
    </div>
  );
}
