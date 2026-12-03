import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { supabase } from '../../lib/supabase.js';
import ImageUploader from '../../components/ImageUploader.jsx';

const EMPTY = { name: '', category: '', price_inr: '', image_url: '', tag: '', description: '', in_stock: true };
const CATS = ['Lounge Chair', 'Sofa', 'Armchair', 'Dining', 'Storage', 'Lighting', 'Bedroom', 'Occasional'];

export default function ProductForm() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const [form, setForm] = useState(EMPTY);
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isEdit) return;
    (async () => {
      const { data, error } = await supabase.from('products').select('*').eq('id', id).single();
      if (error) setError(error.message);
      else setForm({
        name: data.name ?? '', category: data.category ?? '',
        price_inr: data.price_inr ?? '', image_url: data.image_url ?? '',
        tag: data.tag ?? '', description: data.description ?? '',
        in_stock: data.in_stock ?? true,
      });
      setLoading(false);
    })();
  }, [id, isEdit]);

  const update = (key, value) => setForm((f) => ({ ...f, [key]: value }));

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.name.trim()) return setError('Name is required');
    if (!form.category.trim()) return setError('Category is required');
    const price = parseInt(String(form.price_inr).replace(/\D/g, ''), 10);
    if (!price || price <= 0) return setError('Enter a valid price in rupees');
    if (!form.image_url) return setError('Image is required');
    setSaving(true);
    const payload = {
      name: form.name.trim(), category: form.category.trim(), price_inr: price,
      image_url: form.image_url, tag: form.tag.trim() || null,
      description: form.description.trim() || null, in_stock: form.in_stock,
    };
    const { error: err } = isEdit
      ? await supabase.from('products').update(payload).eq('id', id)
      : await supabase.from('products').insert(payload);
    setSaving(false);
    if (err) return setError(err.message);
    navigate('/admin/products');
  };

  if (loading) return <div className="admin-loading"><span className="admin-spinner" /> Loading...</div>;

  return (
    <div className="admin-page">
      <div className="admin-page__head">
        <h1>{isEdit ? 'Edit Product' : 'New Product'}</h1>
        <p>Fields marked * are required.</p>
      </div>
      <form onSubmit={submit} className="admin-form">
        <div className="admin-form__row">
          <label>Name *<input value={form.name} onChange={(e) => update('name', e.target.value)} required /></label>
          <label>Category *
            <input list="cat-list" value={form.category} onChange={(e) => update('category', e.target.value)} required />
            <datalist id="cat-list">{CATS.map((c) => <option key={c} value={c} />)}</datalist>
          </label>
        </div>
        <div className="admin-form__row">
          <label>Price (Rs) *<input type="number" min="0" step="1" value={form.price_inr} onChange={(e) => update('price_inr', e.target.value)} required /></label>
          <label>Tag (optional)<input value={form.tag} onChange={(e) => update('tag', e.target.value)} placeholder="Bestseller, New, Limited..." /></label>
        </div>
        <label>Description<textarea rows={4} value={form.description} onChange={(e) => update('description', e.target.value)} placeholder="A short description" /></label>
        <label>Image *<ImageUploader value={form.image_url} onChange={(v) => update('image_url', v)} /></label>
        <label className="admin-check"><input type="checkbox" checked={form.in_stock} onChange={(e) => update('in_stock', e.target.checked)} /><span>In stock</span></label>
        {error && <p className="admin-form__error">{error}</p>}
        <div className="admin-form__actions">
          <button type="button" className="btn btn--ghost" onClick={() => navigate('/admin/products')}>Cancel</button>
          <button type="submit" className="btn btn--solid" disabled={saving}>{saving ? 'Saving...' : isEdit ? 'Save changes' : 'Create product'}</button>
        </div>
      </form>
    </div>
  );
}
