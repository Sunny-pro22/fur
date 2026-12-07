import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Minus, Plus } from 'lucide-react';
import { useProducts } from '../../hooks/useCatalog';
import { updateProductInventory } from '../../lib/api';
import PageMeta from '../../components/PageMeta';

type StockFilter = 'all' | 'in_stock' | 'low_stock' | 'out_of_stock' | 'inactive';

export default function AdminInventoryPage() {
  const { products, loading, error, reload } = useProducts(true);
  const [filter, setFilter] = useState<StockFilter>('all');
  const [search, setSearch] = useState('');
  const [draftQty, setDraftQty] = useState<Record<string, number>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    const map: Record<string, number> = {};
    for (const p of products) {
      map[p.id] = p.stock_quantity;
    }
    setDraftQty(map);
  }, [products]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (q && !`${p.name} ${p.sku ?? ''} ${p.category}`.toLowerCase().includes(q)) return false;
      if (filter === 'in_stock') return p.in_stock && p.stock_quantity > 0;
      if (filter === 'low_stock') return p.stock_quantity > 0 && p.stock_quantity <= 3;
      if (filter === 'out_of_stock') return !p.in_stock || p.stock_quantity <= 0;
      if (filter === 'inactive') return !p.is_published;
      return true;
    });
  }, [products, filter, search]);

  const saveStock = async (productId: string, nextQty: number, activeState?: boolean) => {
    setBusyId(productId);
    setMsg(null);
    setActionError(null);
    try {
      const clamped = Math.max(0, Math.floor(nextQty));
      await updateProductInventory(productId, {
        stock_quantity: clamped,
        in_stock: clamped > 0,
        is_published: activeState,
      });
      await reload();
      setMsg('Inventory updated in Supabase.');
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Unable to update stock.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div>
      <PageMeta title="Inventory Management — KJL Admin" />

      <div className="admin-page-head">
        <div>
          <h1>Inventory Management</h1>
          <p>Track available stock quantities, SKUs, low-stock items, and out-of-stock status.</p>
        </div>
        <Link to="/admin/products/new" className="btn btn--walnut">
          + Add Furniture
        </Link>
      </div>

      <div className="admin-panel" style={{ display: 'grid', gap: 14 }}>
        <input
          type="search"
          className="input"
          placeholder="Search by product name, SKU, or category…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <div className="filter-pills" style={{ marginBottom: 0 }}>
          {(
            [
              ['all', 'All Items'],
              ['in_stock', 'In Stock'],
              ['low_stock', 'Low Stock (≤ 3)'],
              ['out_of_stock', 'Out of Stock'],
              ['inactive', 'Unpublished'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              className={`pill ${filter === key ? 'is-active' : ''}`}
              onClick={() => setFilter(key)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {msg && (
        <div className="notice-banner notice-banner--success" style={{ marginBottom: 16 }}>
          {msg}
        </div>
      )}
      {(error || actionError) && (
        <div className="notice-banner notice-banner--error" style={{ marginBottom: 16 }}>
          {error || actionError}
        </div>
      )}

      {loading ? (
        <p>Loading inventory…</p>
      ) : filtered.length === 0 ? (
        <div className="state-panel">
          <h3>No Items Match This Stock Filter</h3>
          <p>Adjust your stock filter or add new furniture pieces.</p>
        </div>
      ) : (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Product</th>
                <th>SKU</th>
                <th>Availability</th>
                <th>Quantity</th>
                <th>Public Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((p) => {
                const qty = draftQty[p.id] ?? p.stock_quantity;
                return (
                  <tr key={p.id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <img src={p.image_url} alt={p.name} className="admin-thumb" />
                        <div>
                          <Link to={`/admin/products/${p.id}`} style={{ fontWeight: 600 }}>
                            {p.name}
                          </Link>
                          <div className="field__hint">{p.category}</div>
                        </div>
                      </div>
                    </td>
                    <td>
                      <code>{p.sku || '—'}</code>
                    </td>
                    <td>
                      <span
                        className={`badge ${
                          p.stock_quantity <= 0 || !p.in_stock
                            ? 'badge--danger'
                            : p.stock_quantity <= 3
                              ? 'badge--warning'
                              : 'badge--success'
                        }`}
                      >
                        {p.stock_quantity <= 0 || !p.in_stock
                          ? 'Out of Stock'
                          : p.stock_quantity <= 3
                            ? 'Low Stock'
                            : 'In Stock'}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <button
                          type="button"
                          className="btn btn--outline btn--sm"
                          disabled={busyId === p.id || qty <= 0}
                          onClick={() => setDraftQty((prev) => ({ ...prev, [p.id]: Math.max(0, qty - 1) }))}
                          aria-label={`Decrease stock for ${p.name}`}
                        >
                          <Minus size={13} />
                        </button>
                        <input
                          type="number"
                          min={0}
                          className="input"
                          style={{ width: 76, padding: '6px 8px', textAlign: 'center' }}
                          value={qty}
                          aria-label={`Quantity for ${p.name}`}
                          onChange={(e) =>
                            setDraftQty((prev) => ({
                              ...prev,
                              [p.id]: Math.max(0, parseInt(e.target.value || '0', 10) || 0),
                            }))
                          }
                        />
                        <button
                          type="button"
                          className="btn btn--outline btn--sm"
                          disabled={busyId === p.id}
                          onClick={() => setDraftQty((prev) => ({ ...prev, [p.id]: qty + 1 }))}
                          aria-label={`Increase stock for ${p.name}`}
                        >
                          <Plus size={13} />
                        </button>
                      </div>
                    </td>
                    <td>
                      <button
                        type="button"
                        className={`btn btn--sm ${p.is_published ? 'btn--outline' : 'btn--ghost'}`}
                        disabled={busyId === p.id}
                        onClick={() => void saveStock(p.id, qty, !p.is_published)}
                      >
                        {p.is_published ? 'Active' : 'Inactive'}
                      </button>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="btn btn--walnut btn--sm"
                        disabled={busyId === p.id}
                        onClick={() => void saveStock(p.id, qty)}
                      >
                        {busyId === p.id ? 'Saving…' : 'Save Stock'}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
