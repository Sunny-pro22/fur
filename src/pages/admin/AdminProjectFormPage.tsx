import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowDown, ArrowUp, CheckCircle2, Eye, Plus, Trash2, Upload, X } from 'lucide-react';
import { useSite } from '../../context/SiteContext';
import {
  fetchProjectBySlug,
  saveProject,
  saveProjectCategory,
  uploadMediaAsset,
} from '../../lib/api';
import type { ProjectImage, ProjectLifecycleStatus, ProjectStatus } from '../../types/database';
import PageMeta from '../../components/PageMeta';
import MediaUploader from '../../components/admin/MediaUploader';
import BeforeAfterSlider from '../../components/BeforeAfterSlider';

interface GalleryDraftItem {
  image_url: string;
  caption: string;
  alt_text: string;
  image_role: ProjectImage['image_role'];
}

export default function AdminProjectFormPage() {
  const { id } = useParams<{ id: string }>();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const { rooms, projectCategories, refreshSite } = useSite();

  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [batchUploading, setBatchUploading] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [roomCategory, setRoomCategory] = useState('Residential Furniture');
  const [categoryId, setCategoryId] = useState('');
  const [newCategoryName, setNewCategoryName] = useState('');
  const [addingCategory, setAddingCategory] = useState(false);

  const [roomId, setRoomId] = useState('');
  const [clientLabel, setClientLabel] = useState('');
  const [location, setLocation] = useState('');
  const [projectStatus, setProjectStatus] = useState<ProjectLifecycleStatus>('completed');
  const [startDate, setStartDate] = useState('');
  const [completedOn, setCompletedOn] = useState('');
  const [shortDescription, setShortDescription] = useState('');
  const [description, setDescription] = useState('');
  const [furnitureUsedText, setFurnitureUsedText] = useState('');
  const [highlightsText, setHighlightsText] = useState('');
  const [coverImageUrl, setCoverImageUrl] = useState('');
  const [beforeImageUrl, setBeforeImageUrl] = useState('');
  const [afterImageUrl, setAfterImageUrl] = useState('');
  const [isFeatured, setIsFeatured] = useState(false);
  const [isPublicVisible, setIsPublicVisible] = useState(true);
  const [images, setImages] = useState<GalleryDraftItem[]>([]);

  useEffect(() => {
    if (!isEdit && projectCategories.length > 0 && !categoryId) {
      setRoomCategory(projectCategories[0].name);
      setCategoryId(projectCategories[0].id);
    }
  }, [isEdit, projectCategories, categoryId]);

  useEffect(() => {
    if (!isEdit || !id) return;
    fetchProjectBySlug(id)
      .then((p) => {
        if (!p) {
          setError('Project not found.');
          return;
        }
        setTitle(p.title);
        setRoomCategory(p.room_category);
        setCategoryId(p.category_id ?? '');
        setRoomId(p.room_id ?? '');
        setClientLabel(p.client_label ?? '');
        setLocation(p.location ?? '');
        setProjectStatus(p.project_status || 'completed');
        setStartDate(p.start_date ?? '');
        setCompletedOn(p.completed_on ?? '');
        setShortDescription(p.short_description ?? '');
        setDescription(p.description ?? '');
        setFurnitureUsedText(p.furniture_used.join(', '));
        setHighlightsText(p.highlights.join('\n'));
        setCoverImageUrl(p.cover_image_url);
        setBeforeImageUrl(p.before_image_url ?? '');
        setAfterImageUrl(p.after_image_url ?? '');
        setIsFeatured(p.is_featured);
        setIsPublicVisible(p.status === 'published');
        setImages(
          (p.images ?? []).map((img) => ({
            image_url: img.image_url,
            caption: img.caption ?? '',
            alt_text: img.alt_text ?? '',
            image_role: img.image_role,
          }))
        );
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Unable to load project.'))
      .finally(() => setLoading(false));
  }, [id, isEdit]);

  const handleCategoryChange = (value: string) => {
    setRoomCategory(value);
    const found = projectCategories.find((c) => c.name === value || c.id === value);
    if (found) {
      setRoomCategory(found.name);
      setCategoryId(found.id);
    } else {
      setCategoryId('');
    }
  };

  const handleCreateCustomCategory = async () => {
    const trimmed = newCategoryName.trim();
    if (!trimmed) return;
    setError(null);
    setAddingCategory(true);
    try {
      const created = await saveProjectCategory({
        name: trimmed,
        slug: '',
        description: null,
        is_active: true,
        sort_order: projectCategories.length + 1,
      });
      await refreshSite(false);
      setRoomCategory(created.name);
      setCategoryId(created.id);
      setNewCategoryName('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create custom project category.');
    } finally {
      setAddingCategory(false);
    }
  };

  const handleBatchUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (!files.length) return;
    setBatchUploading(true);
    setError(null);
    try {
      const uploadedUrls: string[] = [];
      for (const file of files) {
        const asset = await uploadMediaAsset(file, { category: 'projects' });
        uploadedUrls.push(asset.public_url);
      }
      if (!coverImageUrl && uploadedUrls[0]) {
        setCoverImageUrl(uploadedUrls[0]);
      }
      setImages((prev) => [
        ...prev,
        ...uploadedUrls.map((url) => ({
          image_url: url,
          caption: '',
          alt_text: title ? `${title} photograph` : '',
          image_role: 'gallery' as const,
        })),
      ]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Batch upload failed.');
    } finally {
      setBatchUploading(false);
      e.target.value = '';
    }
  };

  const moveImage = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= images.length) return;
    setImages((prev) => {
      const next = [...prev];
      const [item] = next.splice(idx, 1);
      next.splice(target, 0, item);
      return next;
    });
  };

  const handleSave = async (overrideStatus?: ProjectStatus) => {
    setError(null);
    if (!title.trim()) return setError('Project title is required.');
    if (!roomCategory.trim()) return setError('Project category is required.');
    if (!coverImageUrl.trim()) return setError('Main cover photograph is required.');

    const targetStatus: ProjectStatus =
      overrideStatus ?? (isPublicVisible ? 'published' : 'draft');

    setSaving(true);
    try {
      await saveProject({
        id,
        title: title.trim(),
        room_category: roomCategory.trim(),
        category_id: categoryId || null,
        room_id: roomId || null,
        client_label: clientLabel.trim() || null,
        location: location.trim() || null,
        short_description: shortDescription.trim() || null,
        description: description.trim() || null,
        furniture_used: furnitureUsedText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        highlights: highlightsText
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean),
        cover_image_url: coverImageUrl.trim(),
        before_image_url: beforeImageUrl.trim() || null,
        after_image_url: afterImageUrl.trim() || null,
        start_date: startDate || null,
        completed_on: completedOn || null,
        project_status: projectStatus,
        is_featured: isFeatured,
        status: targetStatus,
        images: images
          .filter((img) => img.image_url.trim())
          .map((img) => ({
            image_url: img.image_url.trim(),
            caption: img.caption.trim() || null,
            alt_text: img.alt_text.trim() || null,
            image_role: img.image_role,
          })),
      });
      navigate('/admin/projects');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save project.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <p>Loading project editor…</p>;

  return (
    <div>
      <PageMeta title={`${isEdit ? 'Edit' : 'Add'} Project — KJL Admin`} />

      <div className="admin-page-head">
        <div>
          <h1>{isEdit ? `Edit Project: ${title}` : 'Add New Project'}</h1>
          <p>
            Manage ongoing, on-hold, or completed projects, multi-image galleries, captions, cover
            selection, and public visibility.
          </p>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          <button
            type="button"
            className="btn btn--outline"
            onClick={() => navigate('/admin/projects')}
          >
            Cancel
          </button>
          <button
            type="button"
            className="btn btn--outline"
            onClick={() => setPreviewOpen(true)}
            disabled={!title.trim() || !coverImageUrl.trim()}
          >
            <Eye size={14} /> Preview
          </button>
          <button
            type="button"
            className="btn btn--outline"
            disabled={saving}
            onClick={() => void handleSave('draft')}
          >
            Save as Draft
          </button>
          <button
            type="button"
            className="btn btn--walnut"
            disabled={saving}
            onClick={() => void handleSave('published')}
          >
            {saving ? 'Saving…' : 'Publish Project'}
          </button>
        </div>
      </div>

      {error && (
        <div className="notice-banner notice-banner--error" style={{ marginBottom: 18 }}>
          {error}
        </div>
      )}

      <div className="admin-panel" style={{ display: 'grid', gap: 16 }}>
        <h2 style={{ fontSize: '1.45rem' }}>Project Details &amp; Status</h2>

        <div className="form-grid-2">
          <div className="field">
            <label className="field__label" htmlFor="proj-title">
              Project Title *
            </label>
            <input
              id="proj-title"
              className="input"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
          </div>

          <div className="field">
            <label className="field__label" htmlFor="proj-status">
              Project Status *
            </label>
            <select
              id="proj-status"
              className="select"
              value={projectStatus}
              onChange={(e) => setProjectStatus(e.target.value as ProjectLifecycleStatus)}
            >
              <option value="ongoing">Ongoing</option>
              <option value="completed">Completed</option>
              <option value="on_hold">On Hold</option>
            </select>
          </div>
        </div>

        <div className="form-grid-2">
          <div className="field">
            <label className="field__label" htmlFor="proj-cat">
              Project Category *
            </label>
            <input
              id="proj-cat"
              list="proj-cat-list"
              className="input"
              value={roomCategory}
              onChange={(e) => handleCategoryChange(e.target.value)}
              required
            />
            <datalist id="proj-cat-list">
              {projectCategories.map((c) => (
                <option key={c.id} value={c.name} />
              ))}
            </datalist>
            <div style={{ display: 'flex', gap: 6, marginTop: 6 }}>
              <input
                className="input"
                style={{ padding: '7px 10px', fontSize: '0.82rem' }}
                placeholder="Or create custom category…"
                value={newCategoryName}
                onChange={(e) => setNewCategoryName(e.target.value)}
              />
              <button
                type="button"
                className="btn btn--outline btn--sm"
                onClick={() => void handleCreateCustomCategory()}
                disabled={addingCategory || !newCategoryName.trim()}
              >
                + Add
              </button>
            </div>
          </div>

          <div className="field">
            <label className="field__label" htmlFor="proj-room">
              Related Room (Optional)
            </label>
            <select
              id="proj-room"
              className="select"
              value={roomId}
              onChange={(e) => setRoomId(e.target.value)}
            >
              <option value="">Select room…</option>
              {rooms.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="form-grid-2">
          <div className="field">
            <label className="field__label" htmlFor="proj-client">
              Client Name (Optional)
            </label>
            <input
              id="proj-client"
              className="input"
              value={clientLabel}
              onChange={(e) => setClientLabel(e.target.value)}
              placeholder="e.g. Private Residence or client name"
            />
          </div>
          <div className="field">
            <label className="field__label" htmlFor="proj-location">
              Project Location
            </label>
            <input
              id="proj-location"
              className="input"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="e.g. Vashi, Navi Mumbai"
            />
          </div>
        </div>

        <div className="form-grid-2">
          <div className="field">
            <label className="field__label" htmlFor="proj-start">
              Project Start Date (Optional)
            </label>
            <input
              id="proj-start"
              type="date"
              className="input"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />
          </div>

          <div className="field">
            <label className="field__label" htmlFor="proj-date">
              Project Completion Date
            </label>
            <input
              id="proj-date"
              type="date"
              className="input"
              value={completedOn}
              onChange={(e) => setCompletedOn(e.target.value)}
            />
          </div>
        </div>

        <div className="field">
          <label className="field__label" htmlFor="proj-short">
            Short Summary
          </label>
          <input
            id="proj-short"
            className="input"
            value={shortDescription}
            onChange={(e) => setShortDescription(e.target.value)}
          />
        </div>

        <div className="field">
          <label className="field__label" htmlFor="proj-desc">
            Project Description
          </label>
          <textarea
            id="proj-desc"
            className="textarea"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>

        <div className="form-grid-2">
          <div className="field">
            <label className="field__label" htmlFor="proj-furniture">
              Furniture Crafted (comma-separated)
            </label>
            <input
              id="proj-furniture"
              className="input"
              value={furnitureUsedText}
              onChange={(e) => setFurnitureUsedText(e.target.value)}
              placeholder="Floor-to-ceiling wardrobe, Bed frame, Study corner"
            />
          </div>
          <div className="field">
            <label className="field__label" htmlFor="proj-highlights">
              Project Highlights (one per line)
            </label>
            <textarea
              id="proj-highlights"
              className="textarea"
              style={{ minHeight: 80 }}
              value={highlightsText}
              onChange={(e) => setHighlightsText(e.target.value)}
            />
          </div>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 22 }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <input
              type="checkbox"
              checked={isFeatured}
              onChange={(e) => setIsFeatured(e.target.checked)}
            />
            <span>Feature on Homepage Portfolio Showcase</span>
          </label>

          <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <input
              type="checkbox"
              checked={isPublicVisible}
              onChange={(e) => setIsPublicVisible(e.target.checked)}
            />
            <span>Publicly Visible (Published)</span>
          </label>
        </div>
      </div>

      {/* Photography & Gallery */}
      <div className="admin-panel" style={{ display: 'grid', gap: 18 }}>
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 12,
          }}
        >
          <div>
            <h2 style={{ fontSize: '1.45rem' }}>Project Photographs &amp; Gallery</h2>
            <p className="field__hint">
              Upload multiple images at once, choose any image as the main cover, rearrange order,
              replace images, or add captions.
            </p>
          </div>
          <label className="btn btn--walnut btn--sm">
            <Upload size={14} />
            <span>{batchUploading ? 'Uploading Photos…' : 'Batch Upload Gallery Photos'}</span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,image/avif"
              multiple
              hidden
              disabled={batchUploading}
              onChange={(e) => void handleBatchUpload(e)}
            />
          </label>
        </div>

        <MediaUploader
          label="Main Cover Photograph *"
          category="projects"
          value={coverImageUrl}
          onChange={setCoverImageUrl}
        />

        <div className="form-grid-2">
          <MediaUploader
            label="Before Image (Optional)"
            category="projects"
            value={beforeImageUrl}
            onChange={setBeforeImageUrl}
          />
          <MediaUploader
            label="After Image (Optional)"
            category="projects"
            value={afterImageUrl}
            onChange={setAfterImageUrl}
          />
        </div>

        <div>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: 12,
            }}
          >
            <span className="field__label">Ordered Gallery Photographs ({images.length})</span>
            <button
              type="button"
              className="btn btn--outline btn--sm"
              onClick={() =>
                setImages((prev) => [
                  ...prev,
                  { image_url: '', caption: '', alt_text: '', image_role: 'gallery' },
                ])
              }
            >
              <Plus size={14} /> Add Gallery Slot
            </button>
          </div>

          <div style={{ display: 'grid', gap: 12 }}>
            {images.map((img, idx) => {
              const isCover = img.image_url && img.image_url === coverImageUrl;
              return (
                <div
                  key={idx}
                  style={{
                    border: '1px solid var(--line)',
                    padding: 14,
                    display: 'grid',
                    gap: 10,
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 8,
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <strong>Photo #{idx + 1}</strong>
                      {isCover && (
                        <span className="badge badge--success">
                          <CheckCircle2 size={12} /> Main Cover
                        </span>
                      )}
                    </div>
                    <div style={{ display: 'flex', gap: 6 }}>
                      {img.image_url && !isCover && (
                        <button
                          type="button"
                          className="btn btn--outline btn--sm"
                          onClick={() => setCoverImageUrl(img.image_url)}
                        >
                          Set as Cover
                        </button>
                      )}
                      <button
                        type="button"
                        className="btn btn--outline btn--sm"
                        onClick={() => moveImage(idx, -1)}
                        disabled={idx === 0}
                      >
                        <ArrowUp size={13} />
                      </button>
                      <button
                        type="button"
                        className="btn btn--outline btn--sm"
                        onClick={() => moveImage(idx, 1)}
                        disabled={idx === images.length - 1}
                      >
                        <ArrowDown size={13} />
                      </button>
                      <button
                        type="button"
                        className="btn btn--danger btn--sm"
                        onClick={() => setImages((prev) => prev.filter((_, i) => i !== idx))}
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>

                  <MediaUploader
                    category="projects"
                    value={img.image_url}
                    onChange={(url) =>
                      setImages((prev) =>
                        prev.map((row, i) => (i === idx ? { ...row, image_url: url } : row))
                      )
                    }
                  />

                  <div className="form-grid-2">
                    <input
                      className="input"
                      placeholder="Caption (optional)"
                      value={img.caption}
                      onChange={(e) =>
                        setImages((prev) =>
                          prev.map((row, i) =>
                            i === idx ? { ...row, caption: e.target.value } : row
                          )
                        )
                      }
                    />
                    <input
                      className="input"
                      placeholder="Accessible alt text"
                      value={img.alt_text}
                      onChange={(e) =>
                        setImages((prev) =>
                          prev.map((row, i) =>
                            i === idx ? { ...row, alt_text: e.target.value } : row
                          )
                        )
                      }
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Preview Before Publishing Modal */}
      {previewOpen && (
        <div
          className="modal-backdrop"
          onClick={() => setPreviewOpen(false)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="modal-card"
            data-lenis-prevent
            style={{ padding: 28, maxWidth: 920 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: 16,
              }}
            >
              <span className="badge badge--brass">Project Preview ({projectStatus})</span>
              <button type="button" onClick={() => setPreviewOpen(false)} aria-label="Close preview">
                <X size={20} />
              </button>
            </div>
            <h2 style={{ fontSize: '2.1rem', marginBottom: 8 }}>{title}</h2>
            <p className="field__hint" style={{ marginBottom: 16 }}>
              {roomCategory} {location ? `· ${location}` : ''}
            </p>
            {coverImageUrl && (
              <img
                src={coverImageUrl}
                alt={title}
                style={{ width: '100%', maxHeight: 420, objectFit: 'cover', marginBottom: 16 }}
              />
            )}
            <p style={{ color: 'var(--muted)', marginBottom: 18 }}>
              {description || shortDescription}
            </p>
            {beforeImageUrl && afterImageUrl && (
              <div style={{ marginBottom: 18 }}>
                <BeforeAfterSlider
                  beforeUrl={beforeImageUrl}
                  afterUrl={afterImageUrl}
                  title={title}
                />
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
