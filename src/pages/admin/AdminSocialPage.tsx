import React, { useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, ExternalLink, Trash2 } from 'lucide-react';
import { useSite } from '../../context/SiteContext';
import {
  deleteSocialMediaLink,
  fetchSocialMediaLinks,
  saveSocialMediaLinks,
} from '../../lib/api';
import {
  getSocialPlatformLabel,
  isValidSocialUrl,
  mergeSocialPlatforms,
  SOCIAL_PLATFORM_META,
} from '../../utils/social';
import type { SocialMediaLink, SocialPlatform } from '../../types/database';
import PageMeta from '../../components/PageMeta';
import SocialIcon from '../../components/SocialIcons';
import SocialLinksBar from '../../components/SocialLinksBar';

export default function AdminSocialPage() {
  const { refreshSite } = useSite();
  const [items, setItems] = useState<SocialMediaLink[]>(() => mergeSocialPlatforms([]));
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [busyPlatform, setBusyPlatform] = useState<SocialPlatform | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const rows = await fetchSocialMediaLinks(true);
      setItems(mergeSocialPlatforms(rows));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load social media profiles.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const updateItem = (platform: SocialPlatform, patch: Partial<SocialMediaLink>) => {
    setItems((prev) =>
      prev.map((row) => (row.platform === platform ? { ...row, ...patch } : row))
    );
  };

  const moveRow = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= items.length) return;
    setItems((prev) => {
      const next = [...prev];
      const [moved] = next.splice(index, 1);
      next.splice(target, 0, moved);
      return next.map((row, idx) => ({ ...row, display_order: idx + 1 }));
    });
  };

  const handleRemove = async (row: SocialMediaLink) => {
    const label = getSocialPlatformLabel(row.platform);
    if (
      row.id &&
      !window.confirm(`Remove the saved ${label} profile URL and handle from the database?`)
    ) {
      return;
    }
    setBusyPlatform(row.platform);
    setError(null);
    setMsg(null);
    try {
      if (row.id) {
        await deleteSocialMediaLink(row.platform);
        await refreshSite(false);
      }
      updateItem(row.platform, {
        id: undefined,
        username: '',
        profile_url: '',
        is_active: false,
      });
      setMsg(`Removed ${label} link.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : `Unable to remove ${label}.`);
    } finally {
      setBusyPlatform(null);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    setError(null);

    for (const row of items) {
      const url = row.profile_url?.trim() || '';
      if (url && !isValidSocialUrl(url)) {
        setError(
          `Please enter a valid http:// or https:// profile URL for ${getSocialPlatformLabel(row.platform)}.`
        );
        return;
      }
      if (row.is_active && !url) {
        setError(
          `Please enter a profile URL before enabling ${getSocialPlatformLabel(row.platform)}.`
        );
        return;
      }
    }

    setSaving(true);
    try {
      const ordered = items.map((row, idx) => ({
        ...row,
        display_order: idx + 1,
      }));
      const saved = await saveSocialMediaLinks(ordered);
      setItems(mergeSocialPlatforms(saved));
      await refreshSite(false);
      setMsg('Social media profiles saved and updated across the public website.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save social media profiles.');
    } finally {
      setSaving(false);
    }
  };

  const metaByPlatform = new Map(SOCIAL_PLATFORM_META.map((m) => [m.platform, m]));

  return (
    <form onSubmit={handleSave}>
      <PageMeta title="Social Media Settings — KJL Admin" />

      <div className="admin-page-head">
        <div>
          <h1>Social Media Settings</h1>
          <p>
            Configure KJL Furniture&apos;s official social media profiles, handles, visibility
            toggles, and display order across the Header, Footer, and Contact sections.
          </p>
        </div>
        <button type="submit" className="btn btn--walnut" disabled={saving || loading}>
          {saving ? 'Saving…' : 'Save Social Media Settings'}
        </button>
      </div>

      {msg && (
        <div className="notice-banner notice-banner--success" style={{ marginBottom: 18 }}>
          {msg}
        </div>
      )}
      {error && (
        <div className="notice-banner notice-banner--error" style={{ marginBottom: 18 }}>
          {error}
        </div>
      )}

      {/* Live Website Preview */}
      <div className="admin-panel" style={{ display: 'grid', gap: 16 }}>
        <div>
          <h2 style={{ fontSize: '1.45rem' }}>Live Website Preview</h2>
          <p className="field__hint">
            Only enabled platforms with valid profile URLs appear on the live website in the exact
            order below.
          </p>
        </div>

        <div className="form-grid-2">
          <div
            style={{
              padding: 18,
              backgroundColor: 'var(--walnut-900)',
              color: 'var(--bg-ivory)',
              border: '1px solid var(--walnut-700)',
              display: 'grid',
              gap: 10,
            }}
          >
            <span
              style={{
                fontSize: '0.7rem',
                letterSpacing: '0.16em',
                textTransform: 'uppercase',
                color: 'var(--brass-soft)',
              }}
            >
              Footer &amp; Dark Drawer Appearance
            </span>
            <SocialLinksBar
              links={items}
              variant="preview-dark"
              ariaLabel="Footer social preview"
            />
          </div>

          <div
            style={{
              padding: 18,
              backgroundColor: 'var(--bg-linen)',
              border: '1px solid var(--line)',
              display: 'grid',
              gap: 10,
            }}
          >
            <span className="field__label">Contact Page Appearance</span>
            <SocialLinksBar
              links={items}
              variant="preview-light"
              showHandles
              ariaLabel="Contact page social preview"
            />
          </div>
        </div>
      </div>

      {/* Platform Editors */}
      {loading ? (
        <p>Loading social media settings…</p>
      ) : (
        <div style={{ display: 'grid', gap: 16, marginBottom: 24 }}>
          {items.map((row, idx) => {
            const meta = metaByPlatform.get(row.platform)!;
            const trimmedUrl = row.profile_url?.trim() || '';
            const urlValid = !trimmedUrl || isValidSocialUrl(trimmedUrl);
            const activeAndReady = row.is_active && isValidSocialUrl(trimmedUrl);

            return (
              <div
                key={row.platform}
                className="admin-panel"
                style={{
                  display: 'grid',
                  gap: 14,
                  marginBottom: 0,
                  borderColor: activeAndReady ? 'var(--line-strong)' : 'var(--line)',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 12,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <span
                      style={{
                        width: 40,
                        height: 40,
                        borderRadius: '50%',
                        backgroundColor: 'var(--bg-linen)',
                        border: '1px solid var(--line-strong)',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: 'var(--walnut-800)',
                      }}
                    >
                      <SocialIcon platform={row.platform} size={18} />
                    </span>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <strong style={{ fontSize: '1.05rem' }}>{meta.label}</strong>
                        <span
                          className={`badge ${
                            activeAndReady ? 'badge--success' : 'badge'
                          }`}
                        >
                          {activeAndReady ? 'Visible on Site' : 'Hidden'}
                        </span>
                      </div>
                      <span className="field__hint">Display Order: #{idx + 1}</span>
                    </div>
                  </div>

                  <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
                    <button
                      type="button"
                      className="btn btn--outline btn--sm"
                      disabled={idx === 0 || saving}
                      onClick={() => moveRow(idx, -1)}
                      aria-label={`Move ${meta.label} up`}
                      title="Move up"
                    >
                      <ArrowUp size={14} />
                    </button>
                    <button
                      type="button"
                      className="btn btn--outline btn--sm"
                      disabled={idx === items.length - 1 || saving}
                      onClick={() => moveRow(idx, 1)}
                      aria-label={`Move ${meta.label} down`}
                      title="Move down"
                    >
                      <ArrowDown size={14} />
                    </button>

                    {isValidSocialUrl(trimmedUrl) && (
                      <a
                        href={trimmedUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn btn--outline btn--sm"
                      >
                        <ExternalLink size={13} /> Open
                      </a>
                    )}

                    <button
                      type="button"
                      className="btn btn--outline btn--sm"
                      disabled={busyPlatform === row.platform || (!row.id && !trimmedUrl && !row.username)}
                      onClick={() => void handleRemove(row)}
                      aria-label={`Remove ${meta.label}`}
                      style={{ color: 'var(--danger)' }}
                    >
                      <Trash2 size={14} /> Remove
                    </button>
                  </div>
                </div>

                <div className="form-grid-2">
                  <div className="field">
                    <label className="field__label" htmlFor={`social-url-${row.platform}`}>
                      {meta.label} Profile URL
                    </label>
                    <input
                      id={`social-url-${row.platform}`}
                      type="text"
                      className="input"
                      value={row.profile_url ?? ''}
                      onChange={(e) => {
                        const val = e.target.value;
                        updateItem(row.platform, {
                          profile_url: val,
                          is_active: val.trim() ? row.is_active : false,
                        });
                      }}
                      placeholder={meta.urlPlaceholder}
                    />
                    {!urlValid && (
                      <span style={{ fontSize: '0.78rem', color: 'var(--danger)' }}>
                        URL must start with https:// or http://
                      </span>
                    )}
                  </div>

                  <div className="field">
                    <label className="field__label" htmlFor={`social-user-${row.platform}`}>
                      {meta.label} Username / Handle
                    </label>
                    <input
                      id={`social-user-${row.platform}`}
                      type="text"
                      className="input"
                      value={row.username ?? ''}
                      onChange={(e) => updateItem(row.platform, { username: e.target.value })}
                      placeholder={meta.handlePlaceholder}
                    />
                  </div>
                </div>

                <label style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
                  <input
                    type="checkbox"
                    checked={row.is_active}
                    onChange={(e) =>
                      updateItem(row.platform, { is_active: e.target.checked })
                    }
                    aria-label={`Enable ${meta.label}`}
                  />
                  <span>Show {meta.label} on public website</span>
                </label>
              </div>
            );
          })}
        </div>
      )}

      <button type="submit" className="btn btn--walnut btn--lg" disabled={saving || loading}>
        {saving ? 'Saving…' : 'Save Changes'}
      </button>
    </form>
  );
}
