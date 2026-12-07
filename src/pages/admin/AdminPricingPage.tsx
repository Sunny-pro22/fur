import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useProducts } from '../../hooks/useCatalog';
import { fetchPriceHistory, updateProductPricing } from '../../lib/api';
import { calculateDiscountPercent, formatDate, formatINR } from '../../utils/format';
import type { PricingType, ProductPriceHistory } from '../../types/database';
import PageMeta from '../../components/PageMeta';

interface DraftPriceRow {
  pricing_type: PricingType;
  original_price_inr: string;
  selling_price_inr: string;
  change_reason: string;
}

export default function AdminPricingPage() {
  const { products, loading, error, reload } = useProducts(true);
  const [drafts, setDrafts] = useState<Record<string, DraftPriceRow>>({});
  const [history, setHistory] = useState<ProductPriceHistory[]>([]);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const loadHistory = async () => {
    try {
      const rows = await fetchPriceHistory();
      setHistory(rows);
    } catch {
      // ignore if table hasn't been migrated yet
    }
  };

  useEffect(() => {
    const map: Record<string, DraftPriceRow> = {};
    for (const p of products) {
      const sell = p.pricing_type === 'starting_from' ? p.starting_price_inr : p.price_inr;
      map[p.id] = {
        pricing_type: p.pricing_type,
        original_price_inr: p.original_price_inr ? String(p.original_price_inr) : '',
        selling_price_inr: sell ? String(sell) : '',
        change_reason: '',
      };
    }
    setDrafts(map);
  }, [products]);

  useEffect(() => {
    void loadHistory();
  }, []);

  const updateRow = (id: string, patch: Partial<DraftPriceRow>) => {
    setDrafts((prev) => ({ ...prev, [id]: { ...prev[id], ...patch } }));
  };

  const handleSavePrice = async (productId: string, name: string) => {
    const row = drafts[productId];
    if (!row) return;
    setMsg(null);
    setActionError(null);

    const parsedSell = row.selling_price_inr.trim() ? Number(row.selling_price_inr) : null;
    const parsedOrig = row.original_price_inr.trim() ? Number(row.original_price_inr) : null;

    if ((parsedSell !== null && parsedSell < 0) || (parsedOrig !== null && parsedOrig < 0)) {
      setActionError(`Negative prices are not allowed for "${name}".`);
      return;
    }

    if (row.pricing_type !== 'on_request' && (!parsedSell || parsedSell <= 0)) {
      setActionError(`Please enter a valid selling price (₹) for "${name}".`);
      return;
    }

    setBusyId(productId);
    try {
      await updateProductPricing(productId, {
        pricing_type: row.pricing_type,
        price_inr: row.pricing_type === 'fixed' ? Math.round(parsedSell!) : null,
        starting_price_inr: row.pricing_type === 'starting_from' ? Math.round(parsedSell!) : null,
        original_price_inr: parsedOrig !== null ? Math.round(parsedOrig) : null,
        change_reason: row.change_reason || 'Updated in Price Management',
      });
      await Promise.all([reload(), loadHistory()]);
      setMsg(`Updated pricing for "${name}" and recorded change history.`);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Unable to update price.');
    } finally {
      setBusyId(null);
    }
  };

  const productNameById = (id: string) =>
    products.find((p) => p.id === id)?.name || id.slice(0, 8);

  return (
    <div>
      <PageMeta title="Price Management — KJL Admin" />

      <div className="admin-page-head">
        <div>
          <h1>Price Management</h1>
          <p>
            Control selling prices, original MRP, automatic discount percentages, and inspect full
            price change history in ₹ (INR).
          </p>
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
        <p>Loading furniture prices…</p>
      ) : (
        <div className="admin-table-wrap" style={{ marginBottom: 32 }}>
          <table className="admin-table">
            <thead>
              <tr>
                <th>Furniture</th>
                <th>Pricing Mode</th>
                <th>Original MRP (₹)</th>
                <th>Selling / Starting (₹)</th>
                <th>Discount</th>
                <th>Note</th>
                <th>Save</th>
              </tr>
            </thead>
            <tbody>
              {products.map((p) => {
                const row = drafts[p.id] ?? {
                  pricing_type: p.pricing_type,
                  original_price_inr: p.original_price_inr ? String(p.original_price_inr) : '',
                  selling_price_inr: '',
                  change_reason: '',
                };
                const origNum = row.original_price_inr ? Number(row.original_price_inr) : null;
                const sellNum = row.selling_price_inr ? Number(row.selling_price_inr) : null;
                const discount =
                  row.pricing_type === 'on_request'
                    ? 0
                    : calculateDiscountPercent(origNum, sellNum);

                return (
                  <tr key={p.id}>
                    <td>
                      <Link to={`/admin/products/${p.id}`} style={{ fontWeight: 600 }}>
                        {p.name}
                      </Link>
                      <div className="field__hint">{p.category}</div>
                    </td>
                    <td>
                      <select
                        className="select"
                        style={{ padding: '7px 10px', minWidth: 145 }}
                        aria-label={`Pricing mode for ${p.name}`}
                        value={row.pricing_type}
                        onChange={(e) =>
                          updateRow(p.id, { pricing_type: e.target.value as PricingType })
                        }
                      >
                        <option value="fixed">Fixed Price</option>
                        <option value="starting_from">Starting From</option>
                        <option value="on_request">On Request</option>
                      </select>
                    </td>
                    <td>
                      <input
                        type="number"
                        min={0}
                        className="input"
                        style={{ width: 120, padding: '7px 9px' }}
                        aria-label={`Original MRP for ${p.name}`}
                        value={row.original_price_inr}
                        disabled={row.pricing_type === 'on_request'}
                        onChange={(e) => updateRow(p.id, { original_price_inr: e.target.value })}
                        placeholder="Optional"
                      />
                    </td>
                    <td>
                      <input
                        type="number"
                        min={0}
                        className="input"
                        style={{ width: 120, padding: '7px 9px' }}
                        aria-label={`Selling price for ${p.name}`}
                        value={row.selling_price_inr}
                        disabled={row.pricing_type === 'on_request'}
                        onChange={(e) => updateRow(p.id, { selling_price_inr: e.target.value })}
                        placeholder={row.pricing_type === 'on_request' ? 'On Request' : '₹'}
                      />
                    </td>
                    <td>
                      {discount > 0 ? (
                        <span className="badge badge--success">{discount}% OFF</span>
                      ) : (
                        <span className="field__hint">—</span>
                      )}
                    </td>
                    <td>
                      <input
                        className="input"
                        style={{ minWidth: 130, padding: '7px 9px' }}
                        value={row.change_reason}
                        onChange={(e) => updateRow(p.id, { change_reason: e.target.value })}
                        placeholder="Reason (optional)"
                      />
                    </td>
                    <td>
                      <button
                        type="button"
                        className="btn btn--walnut btn--sm"
                        disabled={busyId === p.id}
                        onClick={() => void handleSavePrice(p.id, p.name)}
                      >
                        {busyId === p.id ? 'Saving…' : 'Update'}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Price Change History Audit Log */}
      <div className="admin-panel">
        <h2 style={{ fontSize: '1.5rem', marginBottom: 12 }}>Price Change History</h2>
        {history.length === 0 ? (
          <p className="field__hint">
            No price edits recorded yet. Updates made above or in the product editor appear here
            automatically.
          </p>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Furniture</th>
                  <th>Previous</th>
                  <th>New Price</th>
                  <th>Reason</th>
                  <th>By</th>
                </tr>
              </thead>
              <tbody>
                {history.slice(0, 30).map((h) => (
                  <tr key={h.id}>
                    <td>{formatDate(h.created_at)}</td>
                    <td>
                      <strong>{productNameById(h.product_id)}</strong>
                    </td>
                    <td>{h.previous_price_inr ? formatINR(h.previous_price_inr) : 'On Request'}</td>
                    <td>
                      <strong>{h.new_price_inr ? formatINR(h.new_price_inr) : 'On Request'}</strong>
                      {h.new_original_price_inr && (
                        <span className="field__hint"> (MRP {formatINR(h.new_original_price_inr)})</span>
                      )}
                    </td>
                    <td>{h.change_reason || '—'}</td>
                    <td className="field__hint">{h.changed_by_email || 'Admin'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
