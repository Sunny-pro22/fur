import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase.js';
import { useProducts } from '../../hooks/useProducts.js';
import { formatINR } from '../../utils/format.js';

export default function AdminProducts() {
  const { products, loading, reload } = useProducts();
  const [busy, setBusy] = useState(null);
  const navigate = useNavigate();
  const del = async (p) => {
    if (!confirm('Delete "' + p.name + '"? This cannot be undone.')) return;
    setBusy(p.id);
    const { error } = await supabase.from('products').delete().eq('id', p.id);
    setBusy(null);
    if (error) return alert(error.message);
    reload();
  };
  return (
    <div className="admin-page">
      <div className="admin-page__head admin-page__head--row">
        <div>
          <h1>Products</h1>
          <p>{products.length} item{products.length === 1 ? '' : 's'} in the catalog.</p>
        </div>
        <button className="btn btn--solid" onClick={() => navigate('/admin/products/new')}>+ New Product</button>
      </div>
      {loading ? (
        <div className="admin-loading"><span className="admin-spinner" /> Loading...</div>
      ) : products.length === 0 ? (
        <div className="empty-row">No products yet. Create your first one.</div>
      ) : (
        <table className="admin-table">
          <thead>
            <tr><th>Image</th><th>Name</th><th>Category</th><th>Price</th><th>Tag</th><th>Actions</th></tr>
          </thead>
          <tbody>
            {products.map((p) => (
              <tr key={p.id}>
                <td><img src={p.image_url} alt="" className="admin-thumb" /></td>
                <td><Link to={'/admin/products/' + p.id}>{p.name}</Link></td>
                <td>{p.category}</td>
                <td>{formatINR(p.price_inr)}</td>
                <td>{p.tag || '\u2014'}</td>
                <td className="admin-table__actions">
                  <Link to={'/admin/products/' + p.id} className="btn btn--ghost">Edit</Link>
                  <button className="btn btn--ghost admin-btn--danger" onClick={() => del(p)} disabled={busy === p.id}>
                    {busy === p.id ? '...' : 'Delete'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
