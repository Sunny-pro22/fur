import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { fetchDashboardMetrics, fetchEnquiries } from '../../lib/api';
import { useProducts, useProjects } from '../../hooks/useCatalog';
import { useSite } from '../../context/SiteContext';
import { formatDate, formatPricing, formatProjectStatusLabel } from '../../utils/format';
import type { DashboardMetrics, Enquiry } from '../../types/database';
import PageMeta from '../../components/PageMeta';

export default function AdminDashboardPage() {
  const { products } = useProducts(true);
  const { projects } = useProjects(true);
  const { furnitureCategories, projectCategories } = useSite();
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [recentEnquiries, setRecentEnquiries] = useState<Enquiry[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([fetchDashboardMetrics(), fetchEnquiries()])
      .then(([m, enqs]) => {
        setMetrics(m);
        setRecentEnquiries(enqs.slice(0, 5));
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : 'Unable to fetch dashboard metrics.');
      });
  }, []);

  const recentlyUpdatedProjects = [...projects]
    .sort((a, b) => (b.updated_at || b.created_at || '').localeCompare(a.updated_at || a.created_at || ''))
    .slice(0, 5);

  const recentlyAddedProducts = [...products]
    .sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''))
    .slice(0, 5);

  return (
    <div>
      <PageMeta title="Owner Dashboard — KJL Furniture" />

      <div className="admin-page-head">
        <div>
          <h1>Owner Business Dashboard</h1>
          <p>
            Manage furniture inventory, pricing, categories, ongoing and completed projects,
            enquiries, and website content.
          </p>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          <Link to="/admin/products/new" className="btn btn--walnut btn--sm">
            + Add Furniture
          </Link>
          <Link to="/admin/projects/new" className="btn btn--walnut btn--sm">
            + Add New Project
          </Link>
          <Link to="/admin/pricing" className="btn btn--outline btn--sm">
            Update Prices
          </Link>
          <Link to="/admin/categories" className="btn btn--outline btn--sm">
            Manage Categories
          </Link>
          <Link to="/admin/enquiries" className="btn btn--outline btn--sm">
            View Enquiries
          </Link>
        </div>
      </div>

      {error && (
        <div className="notice-banner notice-banner--error" style={{ marginBottom: 20 }}>
          {error}
        </div>
      )}

      <div className="kpi-grid">
        <div className="kpi-card">
          <span className="kpi-card__label">Total Furniture</span>
          <span className="kpi-card__value">{metrics?.totalProducts ?? products.length}</span>
          <Link to="/admin/products" className="kpi-card__link">
            {metrics?.activeProducts ?? products.filter((p) => p.is_published).length} active →
          </Link>
        </div>

        <div className="kpi-card">
          <span className="kpi-card__label">Out of Stock</span>
          <span className="kpi-card__value">{metrics?.outOfStockProducts ?? 0}</span>
          <Link to="/admin/inventory" className="kpi-card__link">
            Manage inventory →
          </Link>
        </div>

        <div className="kpi-card">
          <span className="kpi-card__label">Total Categories</span>
          <span className="kpi-card__value">
            {metrics?.totalCategories ?? furnitureCategories.length + projectCategories.length}
          </span>
          <Link to="/admin/categories" className="kpi-card__link">
            {furnitureCategories.length} furniture · {projectCategories.length} project →
          </Link>
        </div>

        <div className="kpi-card">
          <span className="kpi-card__label">Total Projects</span>
          <span className="kpi-card__value">{metrics?.totalProjects ?? projects.length}</span>
          <Link to="/admin/projects" className="kpi-card__link">
            {metrics?.ongoingProjects ?? 0} ongoing · {metrics?.completedProjects ?? 0} completed →
          </Link>
        </div>
      </div>

      <div className="kpi-grid" style={{ marginBottom: 28 }}>
        <div className="kpi-card">
          <span className="kpi-card__label">Ongoing Projects</span>
          <span className="kpi-card__value">{metrics?.ongoingProjects ?? 0}</span>
          <Link to="/admin/projects" className="kpi-card__link">
            Track progress →
          </Link>
        </div>

        <div className="kpi-card">
          <span className="kpi-card__label">Completed Projects</span>
          <span className="kpi-card__value">{metrics?.completedProjects ?? 0}</span>
          <Link to="/admin/projects" className="kpi-card__link">
            {metrics?.draftProjects ?? 0} unpublished drafts →
          </Link>
        </div>

        <div className="kpi-card">
          <span className="kpi-card__label">Customer Enquiries</span>
          <span className="kpi-card__value">{metrics?.newEnquiries ?? 0}</span>
          <Link to="/admin/enquiries" className="kpi-card__link">
            New enquiries awaiting reply →
          </Link>
        </div>

        <div className="kpi-card">
          <span className="kpi-card__label">Approved Reviews</span>
          <span className="kpi-card__value">{metrics?.approvedReviews ?? 0}</span>
          <Link to="/admin/reviews" className="kpi-card__link">
            {metrics?.pendingReviews ?? 0} pending moderation →
          </Link>
        </div>
      </div>

      {/* Recent Enquiries */}
      <div className="admin-panel">
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 16,
          }}
        >
          <h2 style={{ fontSize: '1.5rem' }}>Recent Customer Enquiries</h2>
          <Link to="/admin/enquiries" className="btn btn--ghost btn--sm">
            All Enquiries →
          </Link>
        </div>

        {recentEnquiries.length === 0 ? (
          <p className="field__hint">No customer enquiries recorded yet.</p>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Customer</th>
                  <th>Related Item / Project</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {recentEnquiries.map((e) => (
                  <tr key={e.id}>
                    <td>{formatDate(e.created_at)}</td>
                    <td>
                      <strong>{e.customer_name}</strong>
                      <div className="field__hint">{e.phone}</div>
                    </td>
                    <td>
                      {e.product_name ||
                        e.project_name ||
                        [e.room_name, e.zone_name].filter(Boolean).join(' → ') ||
                        'General enquiry'}
                    </td>
                    <td>
                      <span className="badge badge--brass">{e.status.replace(/_/g, ' ')}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="form-grid-2">
        {/* Recently Added Furniture */}
        <div className="admin-panel">
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: 14,
            }}
          >
            <h2 style={{ fontSize: '1.4rem' }}>Recently Added Furniture</h2>
            <Link to="/admin/products" className="btn btn--ghost btn--sm">
              Manage →
            </Link>
          </div>
          {recentlyAddedProducts.length === 0 ? (
            <p className="field__hint">No furniture pieces yet.</p>
          ) : (
            <div style={{ display: 'grid', gap: 10 }}>
              {recentlyAddedProducts.map((p) => (
                <div
                  key={p.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 12,
                    padding: 10,
                    border: '1px solid var(--line)',
                  }}
                >
                  <img src={p.image_url} alt={p.name} className="admin-thumb" />
                  <div style={{ flex: 1 }}>
                    <Link to={`/admin/products/${p.id}`} style={{ fontWeight: 600 }}>
                      {p.name}
                    </Link>
                    <div className="field__hint">
                      {p.category} · {formatPricing(p)}
                    </div>
                  </div>
                  <span className={`badge ${p.in_stock ? 'badge--success' : 'badge--danger'}`}>
                    {p.in_stock ? `Stock: ${p.stock_quantity}` : 'Out'}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recently Updated Projects */}
        <div className="admin-panel">
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: 14,
            }}
          >
            <h2 style={{ fontSize: '1.4rem' }}>Recently Updated Projects</h2>
            <Link to="/admin/projects" className="btn btn--ghost btn--sm">
              Manage →
            </Link>
          </div>
          {recentlyUpdatedProjects.length === 0 ? (
            <p className="field__hint">No projects created yet.</p>
          ) : (
            <div style={{ display: 'grid', gap: 10 }}>
              {recentlyUpdatedProjects.map((proj) => (
                <div
                  key={proj.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 12,
                    padding: 10,
                    border: '1px solid var(--line)',
                  }}
                >
                  <img src={proj.cover_image_url} alt={proj.title} className="admin-thumb" />
                  <div style={{ flex: 1 }}>
                    <Link to={`/admin/projects/${proj.id}`} style={{ fontWeight: 600 }}>
                      {proj.title}
                    </Link>
                    <div className="field__hint">
                      {proj.room_category}
                      {proj.location ? ` · ${proj.location}` : ''}
                    </div>
                  </div>
                  <span className="badge badge--brass">
                    {formatProjectStatusLabel(proj.project_status)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
