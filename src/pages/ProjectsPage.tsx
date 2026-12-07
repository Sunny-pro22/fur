import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Layers } from 'lucide-react';
import { useSite } from '../context/SiteContext';
import { useProjects } from '../hooks/useCatalog';
import { formatDate, formatProjectStatusLabel } from '../utils/format';
import type { Project, ProjectLifecycleStatus } from '../types/database';
import PageMeta from '../components/PageMeta';

type PortfolioTab = 'all' | 'recent' | 'ongoing' | 'completed' | 'past';

const RECENT_WINDOW_MS = 180 * 24 * 60 * 60 * 1000;

function getProjectSortTimestamp(project: Project): number {
  const candidate = project.completed_on || project.start_date || project.created_at;
  const parsed = candidate ? Date.parse(candidate) : NaN;
  return Number.isNaN(parsed) ? 0 : parsed;
}

function isRecentProject(project: Project): boolean {
  const refDate = project.completed_on || project.start_date || project.created_at;
  if (!refDate) return false;
  const ts = Date.parse(refDate);
  if (Number.isNaN(ts)) return false;
  return Date.now() - ts <= RECENT_WINDOW_MS;
}

function isPastProject(project: Project): boolean {
  if (project.project_status === 'ongoing') return false;
  const refDate = project.completed_on || project.created_at;
  if (!refDate) return project.project_status === 'completed';
  const ts = Date.parse(refDate);
  if (Number.isNaN(ts)) return project.project_status === 'completed';
  return Date.now() - ts > RECENT_WINDOW_MS;
}

export default function ProjectsPage() {
  const { settings, projectCategories } = useSite();
  const { projects, loading, error, reload } = useProjects(false);
  const [tab, setTab] = useState<PortfolioTab>('all');
  const [category, setCategory] = useState('All');
  const [statusFilter, setStatusFilter] = useState<'all' | ProjectLifecycleStatus>('all');

  const categories = useMemo(() => {
    const names = new Set<string>();
    for (const c of projectCategories) {
      if (c.is_active) names.add(c.name);
    }
    for (const p of projects) {
      if (p.room_category) names.add(p.room_category);
    }
    return ['All', ...Array.from(names)];
  }, [projectCategories, projects]);

  const sortedNewest = useMemo(
    () =>
      [...projects].sort(
        (a, b) => getProjectSortTimestamp(b) - getProjectSortTimestamp(a)
      ),
    [projects]
  );

  const visible = useMemo(() => {
    return sortedNewest.filter((p) => {
      if (tab === 'recent' && !isRecentProject(p)) return false;
      if (tab === 'ongoing' && p.project_status !== 'ongoing') return false;
      if (tab === 'completed' && p.project_status !== 'completed') return false;
      if (tab === 'past' && !isPastProject(p)) return false;
      if (category !== 'All' && p.room_category !== category) return false;
      if (statusFilter !== 'all' && p.project_status !== statusFilter) return false;
      return true;
    });
  }, [sortedNewest, tab, category, statusFilter]);

  const flagship = visible.find((p) => p.is_featured) ?? visible[0] ?? null;
  const remaining = flagship ? visible.filter((p) => p.id !== flagship.id) : [];

  if (settings.show_portfolio_public === false) {
    return (
      <section className="section">
        <div className="container">
          <div className="state-panel">
            <h2>Portfolio Temporarily Private</h2>
            <p>
              Our project gallery is currently being curated. Please reach out to our atelier to view
              relevant finished installations during a consultation.
            </p>
            <Link to="/custom-enquiry" className="btn btn--walnut">
              Request Consultation
            </Link>
          </div>
        </div>
      </section>
    );
  }

  return (
    <>
      <PageMeta
        title={`Our Projects & Portfolio — ${settings.business_name}`}
        description="Explore recent, ongoing, completed, and past residential and commercial furniture projects handcrafted by KJL Furniture."
      />

      <section className="page-banner">
        <div className="container">
          <div className="eyebrow">
            <span className="eyebrow__line" />
            <span>Workshop Portfolio</span>
          </div>
          <h1>
            Spaces We've Had the Privilege to <em>Create</em>
          </h1>
          <p>
            Browse recent commissions, ongoing installations, completed rooms, and past projects
            crafted across homes and commercial spaces.
          </p>
        </div>
      </section>

      <section className="section">
        <div className="container">
          {/* Collection Lifecycle Tabs */}
          <div className="filter-pills" style={{ marginBottom: 14 }}>
            {(
              [
                ['all', `All Projects (${projects.length})`],
                ['recent', 'Recent Projects'],
                ['ongoing', 'Ongoing Projects'],
                ['completed', 'Completed Projects'],
                ['past', 'Past Projects'],
              ] as Array<[PortfolioTab, string]>
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                className={`pill ${tab === key ? 'is-active' : ''}`}
                onClick={() => setTab(key)}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="filter-bar" style={{ marginBottom: 24 }}>
            <select
              className="select"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              aria-label="Filter projects by category"
            >
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat === 'All' ? 'All Project Categories' : cat}
                </option>
              ))}
            </select>

            <select
              className="select"
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value as 'all' | ProjectLifecycleStatus)
              }
              aria-label="Filter projects by status"
            >
              <option value="all">All Project Statuses</option>
              <option value="ongoing">Ongoing</option>
              <option value="completed">Completed</option>
              <option value="on_hold">On Hold</option>
            </select>
          </div>

          {error ? (
            <div className="state-panel">
              <h3>Could Not Load Portfolio</h3>
              <p>{error}</p>
              <button type="button" className="btn btn--walnut" onClick={() => void reload()}>
                Retry
              </button>
            </div>
          ) : loading ? (
            <div className="state-panel">
              <p>Loading completed projects…</p>
            </div>
          ) : visible.length === 0 ? (
            <div className="state-panel">
              <h3>Real Project Photographs Coming Soon</h3>
              <p>
                We never present stock imagery or generic renders as completed KJL Furniture
                commissions. Real projects appear here as soon as our team uploads and publishes
                them from the workshop archive.
              </p>
              <div style={{ display: 'flex', justifyContent: 'center', gap: 12, flexWrap: 'wrap' }}>
                <Link to="/room-finder" className="btn btn--walnut">
                  Explore Room &amp; Corner Finder
                </Link>
                <Link to="/custom-enquiry" className="btn btn--outline">
                  Discuss Your Project
                </Link>
              </div>
            </div>
          ) : (
            <>
              {flagship && (
                <article className="featured-project">
                  <div className="featured-project__media">
                    <img src={flagship.cover_image_url} alt={flagship.title} />
                  </div>
                  <div className="featured-project__body">
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                      <span className="badge badge--brass">{flagship.room_category}</span>
                      <span
                        className={`badge ${
                          flagship.project_status === 'completed'
                            ? 'badge--success'
                            : 'badge--dark'
                        }`}
                      >
                        {formatProjectStatusLabel(flagship.project_status)}
                      </span>
                      {flagship.is_featured && <span className="badge badge--dark">Featured</span>}
                      {flagship.location && <span className="badge">{flagship.location}</span>}
                      {flagship.completed_on && (
                        <span className="badge">{formatDate(flagship.completed_on)}</span>
                      )}
                      {flagship.before_image_url && flagship.after_image_url && (
                        <span className="badge">
                          <Layers size={13} /> Before &amp; After
                        </span>
                      )}
                    </div>
                    <h2>{flagship.title}</h2>
                    {flagship.short_description && (
                      <p style={{ color: 'var(--muted)' }}>{flagship.short_description}</p>
                    )}
                    {flagship.furniture_used.length > 0 && (
                      <div className="chip-list">
                        {flagship.furniture_used.map((f) => (
                          <span className="badge" key={f}>
                            {f}
                          </span>
                        ))}
                      </div>
                    )}
                    <div style={{ marginTop: 8 }}>
                      <Link to={`/projects/${flagship.slug}`} className="btn btn--walnut">
                        Explore Project Details →
                      </Link>
                    </div>
                  </div>
                </article>
              )}

              {remaining.length > 0 && (
                <div className="projects-grid">
                  {remaining.map((p) => (
                    <Link to={`/projects/${p.slug}`} key={p.id} className="project-card">
                      <div className="project-card__img">
                        <img src={p.cover_image_url} alt={p.title} loading="lazy" />
                        <div className="project-card__badges">
                          <span className="badge badge--dark">{p.room_category}</span>
                          <span
                            className={`badge ${
                              p.project_status === 'completed'
                                ? 'badge--success'
                                : 'badge--brass'
                            }`}
                          >
                            {formatProjectStatusLabel(p.project_status)}
                          </span>
                        </div>
                      </div>
                      <div className="project-card__body">
                        <h3>{p.title}</h3>
                        {p.short_description && (
                          <p className="project-card__desc">{p.short_description}</p>
                        )}
                        <div className="project-card__meta">
                          <span>{p.location || p.client_label || 'KJL Workshop'}</span>
                          <span>
                            {p.completed_on
                              ? formatDate(p.completed_on)
                              : p.start_date
                              ? `Started ${formatDate(p.start_date)}`
                              : 'View →'}
                          </span>
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </section>
    </>
  );
}
