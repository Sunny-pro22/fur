import React, { useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react';
import { useSite } from '../../context/SiteContext';
import {
  deleteFurnitureCategory,
  deleteProjectCategory,
  fetchFurnitureCategories,
  fetchProjectCategories,
  saveFurnitureCategory,
  saveProjectCategory,
} from '../../lib/api';
import type { FurnitureCategory, ProjectCategory } from '../../types/database';
import PageMeta from '../../components/PageMeta';
import MediaUploader from '../../components/admin/MediaUploader';

type Tab = 'furniture' | 'projects';

export default function AdminCategoriesPage() {
  const { refreshSite } = useSite();
  const [tab, setTab] = useState<Tab>('furniture');

  const [furnitureCats, setFurnitureCats] = useState<FurnitureCategory[]>([]);
  const [projectCats, setProjectCats] = useState<ProjectCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [editing, setEditing] = useState<{
    id?: string;
    name: string;
    slug: string;
    description: string;
    image_url: string;
    is_active: boolean;
    sort_order: number;
  } | null>(null);

  const loadAll = async () => {
    setLoading(true);
    setError(null);
    try {
      const [fc, pc] = await Promise.all([
        fetchFurnitureCategories(true),
        fetchProjectCategories(true),
      ]);
      setFurnitureCats(fc);
      setProjectCats(pc);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load categories.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadAll();
  }, []);

  const currentList = tab === 'furniture' ? furnitureCats : projectCats;

  const startNew = () => {
    setMsg(null);
    setError(null);
    setEditing({
      name: '',
      slug: '',
      description: '',
      image_url: '',
      is_active: true,
      sort_order: currentList.length + 1,
    });
  };

  const startEdit = (cat: FurnitureCategory | ProjectCategory) => {
    setMsg(null);
    setError(null);
    setEditing({
      id: cat.id,
      name: cat.name,
      slug: cat.slug,
      description: cat.description ?? '',
      image_url: 'image_url' in cat ? cat.image_url ?? '' : '',
      is_active: cat.is_active,
      sort_order: cat.sort_order,
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || !editing.name.trim()) return;
    setSaving(true);
    setError(null);
    setMsg(null);
    try {
      if (tab === 'furniture') {
        const saved = await saveFurnitureCategory({
          id: editing.id,
          name: editing.name,
          slug: editing.slug,
          description: editing.description || null,
          image_url: editing.image_url || null,
          is_active: editing.is_active,
          sort_order: editing.sort_order,
        });
        setMsg(`Saved furniture category "${saved.name}".`);
      } else {
        const saved = await saveProjectCategory({
          id: editing.id,
          name: editing.name,
          slug: editing.slug,
          description: editing.description || null,
          is_active: editing.is_active,
          sort_order: editing.sort_order,
        });
        setMsg(`Saved project category "${saved.name}".`);
      }
      setEditing(null);
      await Promise.all([loadAll(), refreshSite(false)]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save category.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (cat: FurnitureCategory | ProjectCategory) => {
    if (!window.confirm(`Delete category "${cat.name}"? Linked items keep their text label.`)) {
      return;
    }
    setSaving(true);
    setError(null);
    setMsg(null);
    try {
      if (tab === 'furniture') {
        await deleteFurnitureCategory(cat.id);
      } else {
        await deleteProjectCategory(cat.id);
      }
      setMsg(`Deleted "${cat.name}".`);
      await Promise.all([loadAll(), refreshSite(false)]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete category.');
    } finally {
      setSaving(false);
    }
  };

  const handleMove = async (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= currentList.length) return;
    const a = currentList[idx];
    const b = currentList[target];
    setSaving(true);
    try {
      if (tab === 'furniture') {
        const fa = a as FurnitureCategory;
        const fb = b as FurnitureCategory;
        await Promise.all([
          saveFurnitureCategory({ ...fa, sort_order: fb.sort_order }),
          saveFurnitureCategory({ ...fb, sort_order: fa.sort_order }),
        ]);
      } else {
        const pa = a as ProjectCategory;
        const pb = b as ProjectCategory;
        await Promise.all([
          saveProjectCategory({ ...pa, sort_order: pb.sort_order }),
          saveProjectCategory({ ...pb, sort_order: pa.sort_order }),
        ]);
      }
      await Promise.all([loadAll(), refreshSite(false)]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Reorder failed.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <PageMeta title="Category Management — KJL Admin" />

      <div className="admin-page-head">
        <div>
          <h1>Category Management</h1>
          <p>
            Database-driven furniture categories and project portfolio categories—zero hardcoded
            lists.
          </p>
        </div>
        <button type="button" className="btn btn--walnut" onClick={startNew}>
          <Plus size={16} /> Add {tab === 'furniture' ? 'Furniture' : 'Project'} Category
        </button>
      </div>

      <div className="filter-pills">
        <button
          type="button"
          className={`pill ${tab === 'furniture' ? 'is-active' : ''}`}
          onClick={() => {
            setTab('furniture');
            setEditing(null);
          }}
        >
          Furniture Categories ({furnitureCats.length})
        </button>
        <button
          type="button"
          className={`pill ${tab === 'projects' ? 'is-active' : ''}`}
          onClick={() => {
            setTab('projects');
            setEditing(null);
          }}
        >
          Project Categories ({projectCats.length})
        </button>
      </div>

      {msg && (
        <div className="notice-banner notice-banner--success" style={{ marginBottom: 16 }}>
          {msg}
        </div>
      )}
      {error && (
        <div className="notice-banner notice-banner--error" style={{ marginBottom: 16 }}>
          {error}
        </div>
      )}

      {editing && (
        <form
          className="admin-panel"
          onSubmit={handleSave}
          style={{ display: 'grid', gap: 16, borderColor: 'var(--brass)' }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h2 style={{ fontSize: '1.5rem' }}>
              {editing.id ? `Edit Category: ${editing.name}` : 'New Category'}
            </h2>
            <button type="button" className="btn btn--outline btn--sm" onClick={() => setEditing(null)}>
              Cancel
            </button>
          </div>

          <div className="form-grid-2">
            <div className="field">
              <label className="field__label" htmlFor="cat-name">
                Category Name *
              </label>
              <input
                id="cat-name"
                className="input"
                value={editing.name}
                onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                placeholder={tab === 'furniture' ? 'e.g. Sofas, Wardrobes' : 'e.g. Residential Furniture'}
                required
              />
            </div>

            <div className="field">
              <label className="field__label" htmlFor="cat-slug">
                URL Slug
              </label>
              <input
                id="cat-slug"
                className="input"
                value={editing.slug}
                onChange={(e) => setEditing({ ...editing, slug: e.target.value })}
                placeholder="Auto-generated if blank"
              />
            </div>
          </div>

          <div className="field">
            <label className="field__label" htmlFor="cat-desc">
              Description (Optional)
            </label>
            <input
              id="cat-desc"
              className="input"
              value={editing.description}
              onChange={(e) => setEditing({ ...editing, description: e.target.value })}
            />
          </div>

          {tab === 'furniture' && (
            <MediaUploader
              label="Category Image (Optional)"
              category="rooms"
              value={editing.image_url}
              onChange={(url) => setEditing({ ...editing, image_url: url })}
            />
          )}

          <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <input
              type="checkbox"
              checked={editing.is_active}
              onChange={(e) => setEditing({ ...editing, is_active: e.target.checked })}
            />
            <span>Active on Public Website</span>
          </label>

          <button type="submit" className="btn btn--walnut" disabled={saving}>
            {saving ? 'Saving…' : 'Save Category'}
          </button>
        </form>
      )}

      {loading ? (
        <p>Loading categories…</p>
      ) : currentList.length === 0 ? (
        <div className="state-panel">
          <h3>No Categories Yet</h3>
          <p>Create your first category above.</p>
        </div>
      ) : (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Name</th>
                <th>Slug</th>
                <th>Status</th>
                <th>Order</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {currentList.map((cat, idx) => (
                <tr key={cat.id}>
                  <td>{idx + 1}</td>
                  <td>
                    <strong>{cat.name}</strong>
                    {cat.description && <div className="field__hint">{cat.description}</div>}
                  </td>
                  <td>
                    <code>{cat.slug}</code>
                  </td>
                  <td>
                    <span className={`badge ${cat.is_active ? 'badge--success' : 'badge--warning'}`}>
                      {cat.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: 4 }}>
                      <button
                        type="button"
                        className="btn btn--outline btn--sm"
                        disabled={idx === 0 || saving}
                        onClick={() => void handleMove(idx, -1)}
                        aria-label={`Move ${cat.name} up`}
                      >
                        <ArrowUp size={13} />
                      </button>
                      <button
                        type="button"
                        className="btn btn--outline btn--sm"
                        disabled={idx === currentList.length - 1 || saving}
                        onClick={() => void handleMove(idx, 1)}
                        aria-label={`Move ${cat.name} down`}
                      >
                        <ArrowDown size={13} />
                      </button>
                    </div>
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button
                        type="button"
                        className="btn btn--outline btn--sm"
                        onClick={() => startEdit(cat)}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className="btn btn--danger btn--sm"
                        disabled={saving}
                        onClick={() => void handleDelete(cat)}
                        aria-label={`Delete ${cat.name}`}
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
