import React, { useEffect, useState } from 'react';
import { useSite } from '../../context/SiteContext';
import { fetchSiteBootstrap, saveBusinessSettings } from '../../lib/api';
import type { BusinessSettings } from '../../types/database';
import PageMeta from '../../components/PageMeta';
import MediaUploader from '../../components/admin/MediaUploader';

export default function AdminSettingsPage() {
  const { refreshSite } = useSite();
  const [form, setForm] = useState<BusinessSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchSiteBootstrap(true)
      .then((res) => setForm(res.settings))
      .catch((err) => setError(err instanceof Error ? err.message : 'Load failed.'))
      .finally(() => setLoading(false));
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form) return;
    setSaving(true);
    setMsg(null);
    setError(null);
    try {
      const updated = await saveBusinessSettings(form);
      setForm(updated);
      await refreshSite(false);
      setMsg('Business settings saved and updated across the public website.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save settings.');
    } finally {
      setSaving(false);
    }
  };

  if (loading || !form) return <p>Loading business settings…</p>;

  const updateSocial = (key: string, value: string) => {
    setForm((prev) =>
      prev ? { ...prev, social_links: { ...(prev.social_links ?? {}), [key]: value } } : prev
    );
  };

  return (
    <form onSubmit={handleSubmit}>
      <PageMeta title="Website & Business Settings — KJL Admin" />

      <div className="admin-page-head">
        <div>
          <h1>Business Information &amp; Website Settings</h1>
          <p>
            Update brand name, logo, heritage statement, story, workshop address, WhatsApp number,
            opening hours, social links, and footer content.
          </p>
        </div>
        <button type="submit" className="btn btn--walnut" disabled={saving}>
          {saving ? 'Saving…' : 'Save Settings'}
        </button>
      </div>

      {msg && <div className="notice-banner notice-banner--success" style={{ marginBottom: 18 }}>{msg}</div>}
      {error && <div className="notice-banner notice-banner--error" style={{ marginBottom: 18 }}>{error}</div>}

      <div className="admin-panel" style={{ display: 'grid', gap: 16 }}>
        <h2 style={{ fontSize: '1.45rem' }}>Brand Identity &amp; Heritage</h2>

        <div className="form-grid-2">
          <div className="field">
            <label className="field__label">Business Name *</label>
            <input
              className="input"
              value={form.business_name}
              onChange={(e) => setForm({ ...form, business_name: e.target.value })}
              required
            />
          </div>
          <div className="field">
            <label className="field__label">Heritage Statement *</label>
            <input
              className="input"
              value={form.heritage_statement}
              onChange={(e) => setForm({ ...form, heritage_statement: e.target.value })}
              required
            />
          </div>
        </div>

        <div className="form-grid-2">
          <div className="field">
            <label className="field__label">Founded Year</label>
            <input
              type="number"
              className="input"
              value={form.founded_year}
              onChange={(e) => setForm({ ...form, founded_year: Number(e.target.value) || 1986 })}
            />
          </div>
          <div className="field">
            <label className="field__label">Tagline</label>
            <input
              className="input"
              value={form.tagline}
              onChange={(e) => setForm({ ...form, tagline: e.target.value })}
            />
          </div>
        </div>

        <MediaUploader
          label="Brand Logo"
          category="homepage"
          value={form.logo_url ?? ''}
          onChange={(url) => setForm({ ...form, logo_url: url })}
        />

        <div className="field">
          <label className="field__label">About Us Heading</label>
          <input
            className="input"
            value={form.about_heading ?? ''}
            onChange={(e) => setForm({ ...form, about_heading: e.target.value })}
          />
        </div>

        <div className="field">
          <label className="field__label">About Us Summary</label>
          <textarea
            className="textarea"
            value={form.about_body ?? ''}
            onChange={(e) => setForm({ ...form, about_body: e.target.value })}
          />
        </div>

        <div className="field">
          <label className="field__label">Business History Narrative</label>
          <textarea
            className="textarea"
            value={form.business_history ?? ''}
            onChange={(e) => setForm({ ...form, business_history: e.target.value })}
          />
        </div>
      </div>

      <div className="admin-panel" style={{ display: 'grid', gap: 16 }}>
        <h2 style={{ fontSize: '1.45rem' }}>Contact, Workshop &amp; Social Channels</h2>

        <div className="form-grid-2">
          <div className="field">
            <label className="field__label">Phone Number</label>
            <input
              className="input"
              value={form.phone ?? ''}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
            />
          </div>
          <div className="field">
            <label className="field__label">WhatsApp Number (digits with country code)</label>
            <input
              className="input"
              value={form.whatsapp_number ?? ''}
              onChange={(e) => setForm({ ...form, whatsapp_number: e.target.value })}
              placeholder="919152971707"
            />
          </div>
        </div>

        <div className="form-grid-2">
          <div className="field">
            <label className="field__label">Primary Email</label>
            <input
              type="email"
              className="input"
              value={form.email ?? ''}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
          </div>
          <div className="field">
            <label className="field__label">Secondary Email</label>
            <input
              type="email"
              className="input"
              value={form.secondary_email ?? ''}
              onChange={(e) => setForm({ ...form, secondary_email: e.target.value })}
            />
          </div>
        </div>

        <div className="form-grid-2">
          <div className="field">
            <label className="field__label">Workshop / Showroom Address</label>
            <input
              className="input"
              value={form.address ?? ''}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
            />
          </div>
          <div className="field">
            <label className="field__label">Opening Hours</label>
            <input
              className="input"
              value={form.opening_hours ?? ''}
              onChange={(e) => setForm({ ...form, opening_hours: e.target.value })}
            />
          </div>
        </div>

        <div className="form-grid-2">
          <div className="field">
            <label className="field__label">Instagram URL</label>
            <input
              type="url"
              className="input"
              value={form.social_links?.instagram ?? ''}
              onChange={(e) => updateSocial('instagram', e.target.value)}
              placeholder="https://instagram.com/..."
            />
          </div>
          <div className="field">
            <label className="field__label">Pinterest URL</label>
            <input
              type="url"
              className="input"
              value={form.social_links?.pinterest ?? ''}
              onChange={(e) => updateSocial('pinterest', e.target.value)}
            />
          </div>
          <div className="field">
            <label className="field__label">Facebook URL</label>
            <input
              type="url"
              className="input"
              value={form.social_links?.facebook ?? ''}
              onChange={(e) => updateSocial('facebook', e.target.value)}
            />
          </div>
          <div className="field">
            <label className="field__label">YouTube URL</label>
            <input
              type="url"
              className="input"
              value={form.social_links?.youtube ?? ''}
              onChange={(e) => updateSocial('youtube', e.target.value)}
            />
          </div>
        </div>

        <div className="field">
          <label className="field__label">Footer Description</label>
          <textarea
            className="textarea"
            style={{ minHeight: 80 }}
            value={form.footer_content ?? ''}
            onChange={(e) => setForm({ ...form, footer_content: e.target.value })}
          />
        </div>
      </div>

      <div className="admin-panel" style={{ display: 'grid', gap: 16 }}>
        <h2 style={{ fontSize: '1.45rem' }}>Promotional Banner &amp; Public Visibility</h2>

        <label style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <input
            type="checkbox"
            checked={Boolean(form.promo_banner_enabled)}
            onChange={(e) => setForm({ ...form, promo_banner_enabled: e.target.checked })}
          />
          <span>Show Promotional / Seasonal Banner on Public Homepage</span>
        </label>

        <div className="field">
          <label className="field__label">Promotional Banner Message</label>
          <input
            className="input"
            value={form.promo_banner_text ?? ''}
            onChange={(e) => setForm({ ...form, promo_banner_text: e.target.value })}
            placeholder="e.g. Custom solid-teak orders now open for home consultations across Mumbai & Thane."
          />
        </div>

        <div className="form-grid-2">
          <div className="field">
            <label className="field__label">Banner Button Label</label>
            <input
              className="input"
              value={form.promo_banner_cta_label ?? ''}
              onChange={(e) => setForm({ ...form, promo_banner_cta_label: e.target.value })}
              placeholder="Request Consultation"
            />
          </div>
          <div className="field">
            <label className="field__label">Banner Button Link</label>
            <input
              className="input"
              value={form.promo_banner_cta_href ?? ''}
              onChange={(e) => setForm({ ...form, promo_banner_cta_href: e.target.value })}
              placeholder="/custom-enquiry"
            />
          </div>
        </div>

        <div className="form-grid-2">
          <label style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <input
              type="checkbox"
              checked={form.show_catalogue_public !== false}
              onChange={(e) => setForm({ ...form, show_catalogue_public: e.target.checked })}
            />
            <span>Show Public Furniture Catalogue (/furniture)</span>
          </label>
          <label style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <input
              type="checkbox"
              checked={form.show_portfolio_public !== false}
              onChange={(e) => setForm({ ...form, show_portfolio_public: e.target.checked })}
            />
            <span>Show Public Project Portfolio (/projects)</span>
          </label>
        </div>
      </div>

      <button type="submit" className="btn btn--walnut btn--lg" disabled={saving}>
        {saving ? 'Saving…' : 'Save Business Settings'}
      </button>
    </form>
  );
}
