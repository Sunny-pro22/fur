import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Plus, Star, Trash2 } from 'lucide-react';
import { useSite } from '../../context/SiteContext';
import { useProducts } from '../../hooks/useCatalog';
import {
  checkProductEnquiryCount,
  deleteProduct,
  toggleProductField,
} from '../../lib/api';
import { formatINR, formatPricing, getEffectiveSellingPrice } from '../../utils/format';
import PageMeta from '../../components/PageMeta';

export default function AdminProductsPage() {
  const { furnitureCategories } = useSite();
  const { products, loading, error, reload } = useProducts(true);
  const navigate = useNavigate();

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [priceFilter, setPriceFilter] = useState<'all' | 'under_30k' | '30k_75k' | 'above_75k' | 'on_request'>('all');
  const [availabilityFilter, setAvailabilityFilter] = useState<'all' | 'in_stock' | 'out_of_stock' | 'active' | 'inactive'>('all');
  const [sortBy, setSortBy] = useState<'newest' | 'oldest' | 'price_asc' | 'price_desc'>('newest');

  const [busyId, setBusyId] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const categoryOptions = useMemo(() => {
    const names = new Set<string>(furnitureCategories.map((c) => c.name));
    products.forEach((p) => {
      if (p.category) names.add(p.category);
    });
    return Array.from(names);
  }, [furnitureCategories, products]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = products.filter((p) => {
      if (
        q &&
        !`${p.name} ${p.sku ?? ''} ${p.category} ${p.subcategory ?? ''} ${p.furniture_type ?? ''}`
          .toLowerCase()
          .includes(q)
      ) {
        return false;
      }

      if (categoryFilter !== 'all' && p.category !== categoryFilter) return false;

      if (availabilityFilter === 'in_stock' && (!p.in_stock || p.stock_quantity <= 0)) return false;
      if (availabilityFilter === 'out_of_stock' && p.in_stock && p.stock_quantity > 0) return false;
      if (availabilityFilter === 'active' && !p.is_published) return false;
      if (availabilityFilter === 'inactive' && p.is_published) return false;

      if (priceFilter !== 'all') {
        const eff = getEffectiveSellingPrice(p);
        if (priceFilter === 'on_request') return eff === null;
        if (eff === null) return false;
        if (priceFilter === 'under_30k' && eff >= 30000) return false;
        if (priceFilter === '30k_75k' && (eff < 30000 || eff > 75000)) return false;
        if (priceFilter === 'above_75k' && eff <= 75000) return false;
      }

      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'newest') {
        return (b.created_at || '').localeCompare(a.created_at || '');
      }
      if (sortBy === 'oldest') {
        return (a.created_at || '').localeCompare(b.created_at || '');
      }
      const pa = getEffectiveSellingPrice(a) ?? Number.MAX_SAFE_INTEGER;
      const pb = getEffectiveSellingPrice(b) ?? Number.MAX_SAFE_INTEGER;
      return sortBy === 'price_asc' ? pa - pb : pb - pa;
    });
  }, [products, search, categoryFilter, priceFilter, availabilityFilter, sortBy]);

  const handleToggle = async (
    id: string,
    field: 'is_published' | 'is_featured',
    nextValue: boolean
  ) => {
    setBusyId(id);
    setActionError(null);
    setMsg(null);
    try {
      await toggleProductField(id, { [field]: nextValue });
      await reload();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Update failed.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (id: string, name: string) => {
    setBusyId(id);
    setActionError(null);
    setMsg(null);
    try {
      const refCount = await checkProductEnquiryCount(id);
      const confirmMsg =
        refCount > 0
          ? `"${name}" is referenced by ${refCount} customer enquiry/enquiries. Deleting this product keeps existing enquiry records intact while removing the listing permanently. Continue?`
          : `Delete "${name}" permanently? This cannot be undone.`;
      if (!window.confirm(confirmMsg)) {
        setBusyId(null);
        return;
      }
      await deleteProduct(id);
      await reload();
      setMsg(`Deleted "${name}".`);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Delete failed.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div>
      <PageMeta title="Furniture Management — KJL Admin" />

      <div className="admin-page-head">
        <div>
          <h1>Furniture Management</h1>
          <p>{products.length} furniture items across inventory, categories, and rooms.</p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <Link to="/admin/pricing" className="btn btn--outline">
            Update Prices
          </Link>
          <button
            type="button"
            className="btn btn--walnut"
            onClick={() => navigate('/admin/products/new')}
          >
            <Plus size={16} /> Add Furniture
          </button>
        </div>
      </div>

      <div className="admin-panel" style={{ display: 'grid', gap: 12 }}>
        <div style={{ display: 'grid', gridTemplateColumns: '2fr repeat(4, 1fr)', gap: 10 }}>
          <input
            type="search"
            className="input"
            placeholder="Search by product name or SKU…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select
            className="select"
            aria-label="Filter by category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
          >
            <option value="all">All Categories</option>
            {categoryOptions.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <select
            className="select"
            aria-label="Filter by price"
            value={priceFilter}
            onChange={(e) => setPriceFilter(e.target.value as typeof priceFilter)}
          >
            <option value="all">All Prices</option>
            <option value="under_30k">Under ₹30,000</option>
            <option value="30k_75k">₹30,000 – ₹75,000</option>
            <option value="above_75k">Above ₹75,000</option>
            <option value="on_request">Price on Request</option>
          </select>

          <select
            className="select"
            aria-label="Filter by availability"
            value={availabilityFilter}
            onChange={(e) => setAvailabilityFilter(e.target.value as typeof availabilityFilter)}
          >
            <option value="all">All Availability</option>
            <option value="in_stock">In Stock</option>
            <option value="out_of_stock">Out of Stock</option>
            <option value="active">Active (Published)</option>
            <option value="inactive">Inactive (Hidden)</option>
          </select>

          <select
            className="select"
            aria-label="Sort products"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
          >
            <option value="newest">Sort: Newest</option>
            <option value="oldest">Sort: Oldest</option>
            <option value="price_asc">Price: Low → High</option>
            <option value="price_desc">Price: High → Low</option>
          </select>
        </div>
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
        <p>Loading furniture items…</p>
      ) : filtered.length === 0 ? (
        <div className="state-panel">
          <h3>No Furniture Items Found</h3>
          <p>Add a new piece or reset your filters.</p>
          <Link to="/admin/products/new" className="btn btn--walnut">
            + Add Furniture
          </Link>
        </div>
      ) : (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Photo</th>
                <th>Furniture &amp; SKU</th>
                <th>Category</th>
                <th>Price &amp; Discount</th>
                <th>Stock</th>
                <th>Status</th>
                <th>Featured</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((p) => (
                <tr key={p.id}>
                  <td>
                    <img src={p.image_url} alt={p.name} className="admin-thumb" />
                  </td>
                  <td>
                    <Link to={`/admin/products/${p.id}`} style={{ fontWeight: 600 }}>
                      {p.name}
                    </Link>
                    <div className="field__hint">
                      {p.sku ? `SKU: ${p.sku}` : 'No SKU'}
                      {p.subcategory ? ` · ${p.subcategory}` : ''}
                    </div>
                  </td>
                  <td>{p.category}</td>
                  <td>
                    <strong>{formatPricing(p)}</strong>
                    {p.original_price_inr && p.discount_percent > 0 && (
                      <div className="field__hint">
                        MRP <del>{formatINR(p.original_price_inr)}</del> ({p.discount_percent}% OFF)
                      </div>
                    )}
                  </td>
                  <td>
                    <span
                      className={`badge ${
                        p.in_stock && p.stock_quantity > 0 ? 'badge--success' : 'badge--danger'
                      }`}
                    >
                      {p.in_stock && p.stock_quantity > 0 ? `${p.stock_quantity} in stock` : 'Out'}
                    </span>
                  </td>
                  <td>
                    <button
                      type="button"
                      className={`btn btn--sm ${p.is_published ? 'btn--outline' : 'btn--ghost'}`}
                      disabled={busyId === p.id}
                      onClick={() => void handleToggle(p.id, 'is_published', !p.is_published)}
                    >
                      {p.is_published ? <Eye size={14} /> : <EyeOff size={14} />}
                      <span>{p.is_published ? 'Active' : 'Inactive'}</span>
                    </button>
                  </td>
                  <td>
                    <button
                      type="button"
                      className={`btn btn--sm ${p.is_featured ? 'btn--brass' : 'btn--outline'}`}
                      disabled={busyId === p.id}
                      onClick={() => void handleToggle(p.id, 'is_featured', !p.is_featured)}
                    >
                      <Star size={14} fill={p.is_featured ? 'currentColor' : 'none'} />
                    </button>
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <Link to={`/admin/products/${p.id}`} className="btn btn--outline btn--sm">
                        Edit
                      </Link>
                      <button
                        type="button"
                        className="btn btn--danger btn--sm"
                        disabled={busyId === p.id}
                        onClick={() => void handleDelete(p.id, p.name)}
                        aria-label={`Delete ${p.name}`}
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
