import React from 'react';
import { Link } from 'react-router-dom';
import { useProducts } from '../../hooks/useProducts.js';
import { useWorks } from '../../hooks/useWorks.js';
import { formatINR } from '../../utils/format.js';

export default function AdminDashboard() {
  const { products } = useProducts();
  const { works } = useWorks();
  const totalValue = products.reduce((sum, p) => sum + (p.price_inr || 0), 0);
  return (
    <div className="admin-page">
      <div className="admin-page__head">
        <h1>Dashboard</h1>
        <p>Manage your furniture catalog and past works.</p>
      </div>
      <div className="admin-stats">
        <div className="admin-stat">
          <span className="admin-stat__label">Products</span>
          <strong>{products.length}</strong>
          <Link to="/admin/products">Manage &rarr;</Link>
        </div>
        <div className="admin-stat">
          <span className="admin-stat__label">Past Works</span>
          <strong>{works.length}</strong>
          <Link to="/admin/works">Manage &rarr;</Link>
        </div>
        <div className="admin-stat">
          <span className="admin-stat__label">Catalog value</span>
          <strong>{formatINR(totalValue)}</strong>
          <span className="admin-stat__hint">Sum of all prices</span>
        </div>
      </div>
      <div className="admin-quick">
        <Link to="/admin/products/new" className="btn btn--solid btn--lg">+ New Product</Link>
        <Link to="/admin/works/new" className="btn btn--ghost btn--lg">+ New Past Work</Link>
      </div>
      <div className="admin-recent">
        <h2>Recently added products</h2>
        {products.length === 0 ? (
          <p className="empty-row">No products yet.</p>
        ) : (
          <table className="admin-table">
            <thead>
              <tr><th>Image</th><th>Name</th><th>Category</th><th>Price</th><th></th></tr>
            </thead>
            <tbody>
              {products.slice(-5).reverse().map((p) => (
                <tr key={p.id}>
                  <td><img src={p.image_url} alt="" className="admin-thumb" /></td>
                  <td>{p.name}</td>
                  <td>{p.category}</td>
                  <td>{formatINR(p.price_inr)}</td>
                  <td><Link to={'/admin/products/' + p.id}>Edit</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
