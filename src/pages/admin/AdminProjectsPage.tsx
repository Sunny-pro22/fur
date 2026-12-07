import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Plus, Star, Trash2 } from 'lucide-react';
import { useSite } from '../../context/SiteContext';
import { useProjects } from '../../hooks/useCatalog';
import { deleteProject, updateProjectQuickFields } from '../../lib/api';
import { formatDate } from '../../utils/format';
import type { ProjectLifecycleStatus } from '../../types/database';
import PageMeta from '../../components/PageMeta';

export default function AdminProjectsPage() {
  const { projectCategories } = useSite();
  const { projects, loading, error, reload } = useProjects(true);
  const navigate = useNavigate();

  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('all');
  const [lifecycleFilter, setLifecycleFilter] = useState<'all' | ProjectLifecycleStatus>('all');
  const [visibilityFilter, setVisibilityFilter] = useState<'all' | 'published' | 'draft'>('all');

  const [busyId, setBusyId] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const categoryNames = useMemo(() => {
    const set = new Set<string>(projectCategories.map((c) => c.name));
    projects.forEach((p) => {
      if (p.room_category) set.add(p.room_category);
    });
    return Array.from(set);
  }, [projectCategories, projects]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return projects.filter((p) => {
      if (
        q &&
        !`${p.title} ${p.location ?? ''} ${p.client_label ?? ''} ${p.room_category}`
          .toLowerCase()
          .includes(q)
      ) {
        return false;
      }
      if (catFilter !== 'all' && p.room_category !== catFilter) return false;
      if (lifecycleFilter !== 'all' && p.project_status !== lifecycleFilter) return false;
      if (visibilityFilter !== 'all' && p.status !== visibilityFilter) return false;
      return true;
    });
  }, [projects, search, catFilter, lifecycleFilter, visibilityFilter]);

  const quickUpdate = async (
    id: string,
    patch: Parameters<typeof updateProjectQuickFields>[1],
    note: string
  ) => {
    setBusyId(id);
    setActionError(null);
    setMsg(null);
    try {
      await updateProjectQuickFields(id, patch);
      await reload();
      setMsg(note);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Unable to update project.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (id: string, title: string) => {
    if (!window.confirm(`Delete project "${title}" and its gallery images permanently?`)) return;
    setBusyId(id);
    setMsg(null);
    setActionError(null);
    try {
      await deleteProject(id);
      await reload();
      setMsg(`Deleted project "${title}".`);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Delete failed.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div>
      <PageMeta title="Project Management — KJL Admin" />

      <div className="admin-page-head">
        <div>
          <h1>Project Management</h1>
          <p>
            Manage recent, ongoing, on-hold, and past completed furniture projects and control
            homepage featuring and visibility.
          </p>
        </div>
        <button
          type="button"
          className="btn btn--walnut"
          onClick={() => navigate('/admin/projects/new')}
        >
          <Plus size={16} /> Add New Project
        </button>
      </div>

      <div className="admin-panel" style={{ display: 'grid', gridTemplateColumns: '2fr repeat(3, 1fr)', gap: 10 }}>
        <input
          type="search"
          className="input"
          placeholder="Search projects by title, location, or client…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />

        <select
          className="select"
          aria-label="Filter by project category"
          value={catFilter}
          onChange={(e) => setCatFilter(e.target.value)}
        >
          <option value="all">All Categories</option>
          {categoryNames.map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </select>

        <select
          className="select"
          aria-label="Filter by project status"
          value={lifecycleFilter}
          onChange={(e) => setLifecycleFilter(e.target.value as typeof lifecycleFilter)}
        >
          <option value="all">All Project Statuses</option>
          <option value="ongoing">Ongoing</option>
          <option value="completed">Completed</option>
          <option value="on_hold">On Hold</option>
        </select>

        <select
          className="select"
          aria-label="Filter by visibility"
          value={visibilityFilter}
          onChange={(e) => setVisibilityFilter(e.target.value as typeof visibilityFilter)}
        >
          <option value="all">All Visibility</option>
          <option value="published">Published Only</option>
          <option value="draft">Unpublished / Draft</option>
        </select>
      </div>

      {msg && (
        <div className="notice-banner notice-banner--success" style={{ marginBottom: 16 }}>
          {msg}
        </div>
      )}
      {(error || actionError) && (
        <div className="notice-banner notice-banner--error" style={{ marginBottom: 18 }}>
          {error || actionError}
        </div>
      )}

      {loading ? (
        <p>Loading projects…</p>
      ) : filtered.length === 0 ? (
        <div className="state-panel">
          <h3>No Projects Found</h3>
          <p>
            Create an ongoing or completed residential/commercial project with photographs to
            showcase KJL Furniture craftsmanship.
          </p>
          <Link to="/admin/projects/new" className="btn btn--walnut">
            + Add New Project
          </Link>
        </div>
      ) : (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Cover</th>
                <th>Project &amp; Location</th>
                <th>Category</th>
                <th>Project Status</th>
                <th>Visibility</th>
                <th>Featured</th>
                <th>Dates</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((p) => (
                <tr key={p.id}>
                  <td>
                    <img src={p.cover_image_url} alt={p.title} className="admin-thumb" />
                  </td>
                  <td>
                    <Link to={`/admin/projects/${p.id}`} style={{ fontWeight: 600 }}>
                      {p.title}
                    </Link>
                    <div className="field__hint">
                      {[p.location, p.client_label].filter(Boolean).join(' · ') || '—'}
                    </div>
                  </td>
                  <td>{p.room_category}</td>
                  <td>
                    <select
                      className="select"
                      style={{ padding: '6px 9px', minWidth: 125 }}
                      aria-label={`Project status for ${p.title}`}
                      value={p.project_status}
                      disabled={busyId === p.id}
                      onChange={(e) =>
                        void quickUpdate(
                          p.id,
                          { project_status: e.target.value as ProjectLifecycleStatus },
                          `Updated status for "${p.title}".`
                        )
                      }
                    >
                      <option value="ongoing">Ongoing</option>
                      <option value="completed">Completed</option>
                      <option value="on_hold">On Hold</option>
                    </select>
                  </td>
                  <td>
                    <button
                      type="button"
                      className={`btn btn--sm ${p.status === 'published' ? 'btn--outline' : 'btn--ghost'}`}
                      disabled={busyId === p.id}
                      onClick={() =>
                        void quickUpdate(
                          p.id,
                          { status: p.status === 'published' ? 'draft' : 'published' },
                          p.status === 'published'
                            ? `Unpublished "${p.title}".`
                            : `Published "${p.title}".`
                        )
                      }
                    >
                      {p.status === 'published' ? <Eye size={14} /> : <EyeOff size={14} />}
                      <span>{p.status === 'published' ? 'Published' : 'Unpublished'}</span>
                    </button>
                  </td>
                  <td>
                    <button
                      type="button"
                      className={`btn btn--sm ${p.is_featured ? 'btn--brass' : 'btn--outline'}`}
                      disabled={busyId === p.id}
                      onClick={() =>
                        void quickUpdate(
                          p.id,
                          { is_featured: !p.is_featured },
                          `Updated featured flag for "${p.title}".`
                        )
                      }
                      aria-label={`Toggle featured for ${p.title}`}
                    >
                      <Star size={14} fill={p.is_featured ? 'currentColor' : 'none'} />
                    </button>
                  </td>
                  <td>
                    {p.completed_on ? formatDate(p.completed_on) : p.start_date ? `Started ${formatDate(p.start_date)}` : '—'}
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <Link to={`/admin/projects/${p.id}`} className="btn btn--outline btn--sm">
                        Edit
                      </Link>
                      <button
                        type="button"
                        className="btn btn--danger btn--sm"
                        disabled={busyId === p.id}
                        onClick={() => void handleDelete(p.id, p.title)}
                        aria-label={`Delete ${p.title}`}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
