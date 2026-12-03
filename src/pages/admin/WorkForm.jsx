import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { supabase } from '../../lib/supabase.js';
import ImageUploader from '../../components/ImageUploader.jsx';

const EMPTY = { title: '', client: '', category: '', description: '', cover_image_url: '', gallery_urls_text: '', completed_on: '', featured: false };
const CATS = ['Residential', 'Hospitality', 'Commercial', 'Bespoke'];

export default function WorkForm() {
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
      const { data, error } = await supabase.from('works').select('*').eq('id', id).single();
      if (error) setError(error.message);
      else setForm({
        title: data.title ?? '', client: data.client ?? '', category: data.category ?? '',
        description: data.description ?? '', cover_image_url: data.cover_image_url ?? '',
        gallery_urls_text: (data.gallery_urls ?? []).join('\n'),
        completed_on: data.completed_on ?? '', featured: data.featured ?? false,
      });
      setLoading(false);
    })();
  }, [id, isEdit]);

  const update = (key, value) => setForm((f) => ({ ...f, [key]: value }));

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.title.trim()) return setError('Title is required');
    if (!form.category.trim()) return setError('Category is required');
    if (!form.cover_image_url) return setError('Cover image is required');
    const gallery = form.gallery_urls_text.split('\n').map((s) => s.trim()).filter(Boolean);
    setSaving(true);
    const payload = {
      title: form.title.trim(), client: form.client.trim() || null,
      category: form.category.trim(), description: form.description.trim() || null,
      cover_image_url: form.cover_image_url, gallery_urls: gallery,
      completed_on: form.completed_on || null, featured: !!form.featured,
    };
    const { error: err } = isEdit
      ? await supabase.from('works').update(payload).eq('id', id)
      : await supabase.from('works').insert(payload);
    setSaving(false);
    if (err) return setError(err.message);
    navigate('/admin/works');
  };

  if (loading) return <div className="admin-loading"><span className="admin-spinner" /> Loading...</div>;

  return (
    <div className="admin-page">
      <div className="admin-page__head">
        <h1>{isEdit ? 'Edit Past Work' : 'New Past Work'}</h1>
        <p>Fields marked * are required.</p>
      </div>
      <form onSubmit={submit} className="admin-form">
        <div className="admin-form__row">
          <label>Title *<input value={form.title} onChange={(e) => update('title', e.target.value)} required /></label>
          <label>Client (optional)<input value={form.client} onChange={(e) => update('client', e.target.value)} /></label>
        </div>
        <div className="admin-form__row">
          <label>Category *
            <input list="work-cats" value={form.category} onChange={(e) => update('category', e.target.value)} required />
            <datalist id="work-cats">{CATS.map((c) => <option key={c} value={c} />)}</datalist>
          </label>
          <label>Completed on (optional)<input type="date" value={form.completed_on} onChange={(e) => update('completed_on', e.target.value)} /></label>
        </div>
        <label>Description<textarea rows={4} value={form.description} onChange={(e) => update('description', e.target.value)} /></label>
        <label>Cover image *<ImageUploader value={form.cover_image_url} onChange={(v) => update('cover_image_url', v)} /></label>
        <label>Gallery image URLs (one per line)<textarea rows={4} value={form.gallery_urls_text} onChange={(e) => update('gallery_urls_text', e.target.value)} placeholder="https://..." /></label>
        <label className="admin-check"><input type="checkbox" checked={form.featured} onChange={(e) => update('featured', e.target.checked)} /><span>Feature on the home page</span></label>
        {error && <p className="admin-form__error">{error}</p>}
        <div className="admin-form__actions">
          <button type="button" className="btn btn--ghost" onClick={() => navigate('/admin/works')}>Cancel</button>
          <button type="submit" className="btn btn--solid" disabled={saving}>{saving ? 'Saving...' : isEdit ? 'Save changes' : 'Create work'}</button>
        </div>
      </form>
    </div>
  );
}
