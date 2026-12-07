import React, { useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react';
import { useSite } from '../../context/SiteContext';
import { fetchSiteBootstrap, saveBusinessSettings, saveHomepageSections } from '../../lib/api';
import type {
  CraftsmanshipPillar,
  HomepageSection,
  LegacyMilestone,
} from '../../types/database';
import PageMeta from '../../components/PageMeta';
import MediaUploader from '../../components/admin/MediaUploader';

export default function AdminHomepagePage() {
  const { settings, refreshSite } = useSite();

  const [sections, setSections] = useState<HomepageSection[]>([]);
  const [milestones, setMilestones] = useState<LegacyMilestone[]>([]);
  const [pillars, setPillars] = useState<CraftsmanshipPillar[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchSiteBootstrap(true)
      .then((res) => {
        setSections(res.sections);
        setMilestones(res.settings.legacy_milestones);
        setPillars(res.settings.craftsmanship_pillars);
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Load failed'))
      .finally(() => setLoading(false));
  }, []);

  const updateSection = (idx: number, patch: Partial<HomepageSection>) => {
    setSections((prev) => prev.map((s, i) => (i === idx ? { ...s, ...patch } : s)));
  };

  const moveSection = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= sections.length) return;
    setSections((prev) => {
      const next = [...prev];
      const [item] = next.splice(idx, 1);
      next.splice(target, 0, item);
      return next.map((s, i) => ({ ...s, sort_order: i + 1 }));
    });
  };

  const updateMilestone = (idx: number, patch: Partial<LegacyMilestone>) => {
    setMilestones((prev) => prev.map((m, i) => (i === idx ? { ...m, ...patch } : m)));
  };

  const moveMilestone = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= milestones.length) return;
    setMilestones((prev) => {
      const next = [...prev];
      const [item] = next.splice(idx, 1);
      next.splice(target, 0, item);
      return next;
    });
  };

  const addMilestone = () => {
    setMilestones((prev) => [
      ...prev,
      {
        id: `ms-${Date.now()}`,
        phase: `Chapter 0${prev.length + 1}`,
        title: 'New Milestone',
        description: '',
        image_url: '/images/placeholders/craft-workshop.jpg',
      },
    ]);
  };

  const removeMilestone = (idx: number) => {
    setMilestones((prev) => prev.filter((_, i) => i !== idx));
  };

  const updatePillar = (idx: number, patch: Partial<CraftsmanshipPillar>) => {
    setPillars((prev) => prev.map((p, i) => (i === idx ? { ...p, ...patch } : p)));
  };

  const handleSaveAll = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMsg(null);
    setError(null);
    try {
      await saveHomepageSections(sections);
      await saveBusinessSettings({
        ...settings,
        legacy_milestones: milestones,
        craftsmanship_pillars: pillars,
      });
      await refreshSite(false);
      setMsg('Homepage sections, hero, legacy timeline, and craftsmanship showcase saved.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save homepage changes.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <p>Loading homepage configuration…</p>;

  return (
    <form onSubmit={handleSaveAll}>
      <PageMeta title="Homepage & Hero Management — KJL Admin" />

      <div className="admin-page-head">
        <div>
          <h1>Homepage &amp; Hero Management</h1>
          <p>
            Reorder sections, toggle visibility, update Hero images &amp; CTAs, and edit your
            Our Legacy timeline and craftsmanship pillars.
          </p>
        </div>
        <button type="submit" className="btn btn--walnut" disabled={saving}>
          {saving ? 'Saving Changes…' : 'Save All Homepage Changes'}
        </button>
      </div>

      {msg && <div className="notice-banner notice-banner--success" style={{ marginBottom: 20 }}>{msg}</div>}
      {error && <div className="notice-banner notice-banner--error" style={{ marginBottom: 20 }}>{error}</div>}

      {/* Sections Order & Content */}
      {sections.map((sec, idx) => (
        <div className="admin-panel" key={sec.section_key}>
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 12,
              marginBottom: 18,
              paddingBottom: 14,
              borderBottom: '1px solid var(--line)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <span className="badge badge--brass">#{idx + 1}</span>
              <h2 style={{ fontSize: '1.5rem' }}>{sec.label}</h2>
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '0.86rem' }}>
                <input
                  type="checkbox"
                  checked={sec.is_enabled}
                  onChange={(e) => updateSection(idx, { is_enabled: e.target.checked })}
                />
                <span>Enabled on Homepage</span>
              </label>
            </div>
            <div style={{ display: 'flex', gap: 6 }}>
              <button
                type="button"
                className="btn btn--outline btn--sm"
                onClick={() => moveSection(idx, -1)}
                disabled={idx === 0}
                aria-label={`Move ${sec.label} up`}
              >
                <ArrowUp size={14} />
              </button>
              <button
                type="button"
                className="btn btn--outline btn--sm"
                onClick={() => moveSection(idx, 1)}
                disabled={idx === sections.length - 1}
                aria-label={`Move ${sec.label} down`}
              >
                <ArrowDown size={14} />
              </button>
            </div>
          </div>

          <div style={{ display: 'grid', gap: 14 }}>
            <div className="form-grid-2">
              <div className="field">
                <label className="field__label">Eyebrow</label>
                <input
                  className="input"
                  value={sec.eyebrow ?? ''}
                  onChange={(e) => updateSection(idx, { eyebrow: e.target.value })}
                />
              </div>
              <div className="field">
                <label className="field__label">Headline</label>
                <input
                  className="input"
                  value={sec.headline ?? ''}
                  onChange={(e) => updateSection(idx, { headline: e.target.value })}
                />
              </div>
            </div>

            <div className="form-grid-2">
              <div className="field">
                <label className="field__label">Subheadline</label>
                <input
                  className="input"
                  value={sec.subheadline ?? ''}
                  onChange={(e) => updateSection(idx, { subheadline: e.target.value })}
                />
              </div>
              <div className="field">
                <label className="field__label">Description</label>
                <input
                  className="input"
                  value={sec.description ?? ''}
                  onChange={(e) => updateSection(idx, { description: e.target.value })}
                />
              </div>
            </div>

            <div className="form-grid-2">
              <div className="field">
                <label className="field__label">Primary CTA Label &amp; Link</label>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                  <input
                    className="input"
                    placeholder="Button text"
                    value={sec.primary_cta_label ?? ''}
                    onChange={(e) => updateSection(idx, { primary_cta_label: e.target.value })}
                  />
                  <input
                    className="input"
                    placeholder="/furniture"
                    value={sec.primary_cta_href ?? ''}
                    onChange={(e) => updateSection(idx, { primary_cta_href: e.target.value })}
                  />
                </div>
              </div>
              <div className="field">
                <label className="field__label">Secondary CTA Label &amp; Link</label>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                  <input
                    className="input"
                    placeholder="Optional button text"
                    value={sec.secondary_cta_label ?? ''}
                    onChange={(e) => updateSection(idx, { secondary_cta_label: e.target.value })}
                  />
                  <input
                    className="input"
                    placeholder="/our-story"
                    value={sec.secondary_cta_href ?? ''}
                    onChange={(e) => updateSection(idx, { secondary_cta_href: e.target.value })}
                  />
                </div>
              </div>
            </div>

            {(sec.section_key === 'hero' ||
              sec.section_key === 'legacy' ||
              sec.section_key === 'room_finder' ||
              sec.image_url) && (
              <MediaUploader
                label={`${sec.label} Feature Photograph`}
                category="homepage"
                value={sec.image_url ?? ''}
                onChange={(url) => updateSection(idx, { image_url: url })}
              />
            )}
          </div>
        </div>
      ))}

      {/* Editable Our Legacy Timeline */}
      <div className="admin-panel">
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 18,
          }}
        >
          <div>
            <h2 style={{ fontSize: '1.6rem' }}>Our Legacy — Chronological Milestones</h2>
            <p className="field__hint">Edit or reorder genuine milestones shown on Homepage and Our Story.</p>
          </div>
          <button type="button" className="btn btn--outline btn--sm" onClick={addMilestone}>
            <Plus size={14} /> Add Milestone
          </button>
        </div>

        <div style={{ display: 'grid', gap: 16 }}>
          {milestones.map((m, idx) => (
            <div
              key={m.id}
              style={{
                padding: 16,
                border: '1px solid var(--line)',
                backgroundColor: 'var(--bg-ivory)',
                display: 'grid',
                gap: 12,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <strong>Chapter #{idx + 1}</strong>
                <div style={{ display: 'flex', gap: 6 }}>
                  <button
                    type="button"
                    className="btn btn--outline btn--sm"
                    onClick={() => moveMilestone(idx, -1)}
                    disabled={idx === 0}
                  >
                    <ArrowUp size={13} />
                  </button>
                  <button
                    type="button"
                    className="btn btn--outline btn--sm"
                    onClick={() => moveMilestone(idx, 1)}
                    disabled={idx === milestones.length - 1}
                  >
                    <ArrowDown size={13} />
                  </button>
                  <button
                    type="button"
                    className="btn btn--danger btn--sm"
                    onClick={() => removeMilestone(idx)}
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
              <div className="form-grid-2">
                <input
                  className="input"
                  value={m.phase}
                  onChange={(e) => updateMilestone(idx, { phase: e.target.value })}
                  placeholder="Chapter / Year"
                />
                <input
                  className="input"
                  value={m.title}
                  onChange={(e) => updateMilestone(idx, { title: e.target.value })}
                  placeholder="Milestone title"
                />
              </div>
              <textarea
                className="textarea"
                style={{ minHeight: 72 }}
                value={m.description}
                onChange={(e) => updateMilestone(idx, { description: e.target.value })}
              />
            </div>
          ))}
        </div>
      </div>

      {/* Craftsmanship Pillars */}
      <div className="admin-panel">
        <h2 style={{ fontSize: '1.6rem', marginBottom: 16 }}>Craftsmanship Showcase Cards</h2>
        <div style={{ display: 'grid', gap: 18 }}>
          {pillars.map((p, idx) => (
            <div
              key={p.id}
              style={{
                padding: 16,
                border: '1px solid var(--line)',
                backgroundColor: 'var(--bg-ivory)',
                display: 'grid',
                gap: 12,
              }}
            >
              <div className="form-grid-2">
                <input
                  className="input"
                  value={p.title}
                  onChange={(e) => updatePillar(idx, { title: e.target.value })}
                  placeholder="Title"
                />
                <input
                  className="input"
                  value={p.subtitle}
                  onChange={(e) => updatePillar(idx, { subtitle: e.target.value })}
                  placeholder="Subtitle"
                />
              </div>
              <textarea
                className="textarea"
                style={{ minHeight: 72 }}
                value={p.description}
                onChange={(e) => updatePillar(idx, { description: e.target.value })}
              />
              <MediaUploader
                category="homepage"
                value={p.image_url}
                onChange={(url) => updatePillar(idx, { image_url: url })}
              />
            </div>
          ))}
        </div>
      </div>

      <button type="submit" className="btn btn--walnut btn--lg" disabled={saving}>
        {saving ? 'Saving Changes…' : 'Save All Homepage Changes'}
      </button>
    </form>
  );
}
