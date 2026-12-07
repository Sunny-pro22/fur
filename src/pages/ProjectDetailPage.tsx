import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, X } from 'lucide-react';
import { useSite } from '../context/SiteContext';
import { useProjects } from '../hooks/useCatalog';
import { fetchProjectBySlug } from '../lib/api';
import { formatDate, formatProjectStatusLabel } from '../utils/format';
import type { Project } from '../types/database';
import PageMeta from '../components/PageMeta';
import BeforeAfterSlider from '../components/BeforeAfterSlider';

export default function ProjectDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { settings } = useSite();
  const { projects: allProjects } = useProjects(false);
  const [project, setProject] = useState<Project | null>(null);
  const [loading, setLoading] = useState(true);
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);

  const relatedProjects = useMemo(() => {
    if (!project) return [];
    const sameCategory = allProjects.filter(
      (p) => p.id !== project.id && p.room_category === project.room_category
    );
    const others = allProjects.filter(
      (p) => p.id !== project.id && p.room_category !== project.room_category
    );
    return [...sameCategory, ...others].slice(0, 3);
  }, [allProjects, project]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    if (!slug) {
      setProject(null);
      setLoading(false);
      return;
    }

    fetchProjectBySlug(slug)
      .then((data) => {
        if (active) setProject(data);
      })
      .catch(() => {
        if (active) setProject(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [slug]);

  if (loading) {
    return (
      <section className="section">
        <div className="container">
          <div className="state-panel">
            <p>Loading project details…</p>
          </div>
        </div>
      </section>
    );
  }

  if (!project) {
    return (
      <section className="section">
        <div className="container">
          <div className="state-panel">
            <h2>Project Not Found</h2>
            <p>Explore other finished commissions in our portfolio.</p>
            <Link to="/projects" className="btn btn--walnut">
              Back to Projects
            </Link>
          </div>
        </div>
      </section>
    );
  }

  return (
    <>
      <PageMeta
        title={`${project.title} — Projects — ${settings.business_name}`}
        description={project.short_description || project.description || undefined}
      />

      <section className="page-banner">
        <div className="container">
          <Link
            to="/projects"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              fontSize: '0.84rem',
              marginBottom: 18,
              color: 'var(--muted)',
            }}
          >
            <ArrowLeft size={15} /> All Projects
          </Link>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
            <span className="badge badge--brass">{project.room_category}</span>
            <span
              className={`badge ${
                project.project_status === 'completed' ? 'badge--success' : 'badge--dark'
              }`}
            >
              {formatProjectStatusLabel(project.project_status)}
            </span>
            {project.location && <span className="badge">{project.location}</span>}
            {project.start_date && (
              <span className="badge">Started {formatDate(project.start_date)}</span>
            )}
            {project.completed_on && (
              <span className="badge">Completed {formatDate(project.completed_on)}</span>
            )}
          </div>

          <h1>{project.title}</h1>
          {project.short_description && <p>{project.short_description}</p>}
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div
            style={{
              aspectRatio: '16 / 9',
              overflow: 'hidden',
              border: '1px solid var(--line)',
              marginBottom: 40,
            }}
          >
            <img
              src={project.cover_image_url}
              alt={project.title}
              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
            />
          </div>

          <div className="split-layout" style={{ marginBottom: 48 }}>
            <div className="info-stack">
              {project.client_label && (
                <div className="info-box">
                  <h3>Project Scope</h3>
                  <p style={{ color: 'var(--muted)' }}>{project.client_label}</p>
                </div>
              )}
              {project.furniture_used.length > 0 && (
                <div className="info-box">
                  <h3>Furniture Crafted</h3>
                  <div className="chip-list">
                    {project.furniture_used.map((f) => (
                      <span className="badge badge--brass" key={f}>
                        {f}
                      </span>
                    ))}
                  </div>
                </div>
              )}
              {project.highlights.length > 0 && (
                <div className="info-box">
                  <h3>Project Highlights</h3>
                  <ul style={{ paddingLeft: 18, display: 'grid', gap: 6, color: 'var(--muted)' }}>
                    {project.highlights.map((h) => (
                      <li key={h}>{h}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            <div className="enquiry-panel">
              <h2 style={{ fontSize: '2rem', marginBottom: 14 }}>About This Space</h2>
              <p style={{ color: 'var(--muted)', whiteSpace: 'pre-line', lineHeight: 1.75 }}>
                {project.description || project.short_description}
              </p>
              <div style={{ marginTop: 26 }}>
                <Link
                  to={`/custom-enquiry?project=${project.id}&projectName=${encodeURIComponent(
                    project.title
                  )}`}
                  className="btn btn--walnut"
                >
                  Enquire About a Similar Project
                </Link>
              </div>
            </div>
          </div>

          {project.before_image_url && project.after_image_url && (
            <div style={{ marginBottom: 56 }}>
              <h2 style={{ fontSize: '2rem', marginBottom: 16 }}>
                Before &amp; After <em>Transformation</em>
              </h2>
              <BeforeAfterSlider
                beforeUrl={project.before_image_url}
                afterUrl={project.after_image_url}
                title={project.title}
              />
            </div>
          )}

          {project.images && project.images.length > 0 && (
            <div>
              <h2 style={{ fontSize: '2rem', marginBottom: 20 }}>Project Gallery</h2>
              <div className="projects-grid">
                {project.images.map((img) => (
                  <button
                    type="button"
                    key={img.id}
                    className="project-card"
                    style={{ textAlign: 'left' }}
                    onClick={() => setLightboxUrl(img.image_url)}
                  >
                    <div className="project-card__img">
                      <img
                        src={img.image_url}
                        alt={img.alt_text || img.caption || project.title}
                        loading="lazy"
                      />
                    </div>
                    {img.caption && (
                      <div className="project-card__body">
                        <p className="project-card__desc">{img.caption}</p>
                      </div>
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}

          {relatedProjects.length > 0 && (
            <div style={{ marginTop: 56 }}>
              <h2 style={{ fontSize: '2rem', marginBottom: 20 }}>Related Projects</h2>
              <div className="projects-grid">
                {relatedProjects.map((rp) => (
                  <Link to={`/projects/${rp.slug}`} key={rp.id} className="project-card">
                    <div className="project-card__img">
                      <img src={rp.cover_image_url} alt={rp.title} loading="lazy" />
                      <div className="project-card__badges">
                        <span className="badge badge--dark">{rp.room_category}</span>
                        <span className="badge badge--brass">
                          {formatProjectStatusLabel(rp.project_status)}
                        </span>
                      </div>
                    </div>
                    <div className="project-card__body">
                      <h3>{rp.title}</h3>
                      <div className="project-card__meta">
                        <span>{rp.location || rp.client_label || 'KJL Workshop'}</span>
                        <span>{rp.completed_on ? formatDate(rp.completed_on) : 'View →'}</span>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {lightboxUrl && (
        <div
          className="modal-backdrop"
          onClick={() => setLightboxUrl(null)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="modal-card"
            style={{ backgroundColor: 'var(--walnut-950)', padding: 12, maxWidth: 960 }}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setLightboxUrl(null)}
              aria-label="Close gallery preview"
              style={{
                position: 'absolute',
                top: 16,
                right: 16,
                backgroundColor: 'rgba(22,16,12,0.85)',
                color: '#fff',
                padding: 8,
                borderRadius: '50%',
              }}
            >
              <X size={20} />
            </button>
            <img
              src={lightboxUrl}
              alt={project.title}
              style={{ width: '100%', maxHeight: '82vh', objectFit: 'contain' }}
            />
          </div>
        </div>
      )}
    </>
  );
}
