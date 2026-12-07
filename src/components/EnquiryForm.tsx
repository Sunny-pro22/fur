import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Upload } from 'lucide-react';
import { useSite } from '../context/SiteContext';
import { submitEnquiry, uploadEnquiryReferencePhoto } from '../lib/api';
import { buildEnquiryWhatsAppMessage, buildWhatsAppUrl } from '../utils/format';
import type { ProductWithRelations } from '../types/database';
import WhatsAppIcon from './WhatsAppIcon';

interface EnquiryFormProps {
  mode?: 'custom' | 'contact';
  initialRoomId?: string;
  initialZoneId?: string;
  initialProductId?: string;
  initialProductName?: string;
  initialProjectId?: string;
  initialProjectName?: string;
  initialDimensions?: string;
  products?: ProductWithRelations[];
}

export default function EnquiryForm({
  mode = 'custom',
  initialRoomId = '',
  initialZoneId = '',
  initialProductId = '',
  initialProductName = '',
  initialProjectId = '',
  initialProjectName = '',
  initialDimensions = '',
  products = [],
}: EnquiryFormProps) {
  const { rooms, settings } = useSite();

  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [roomId, setRoomId] = useState(initialRoomId);
  const [zoneId, setZoneId] = useState(initialZoneId);
  const [productId, setProductId] = useState(initialProductId);
  const [customProductName, setCustomProductName] = useState(initialProductName);
  const [projectId, setProjectId] = useState(initialProjectId);
  const [projectName, setProjectName] = useState(initialProjectName);
  const [dimensions, setDimensions] = useState(initialDimensions);
  const [materialPref, setMaterialPref] = useState('');
  const [budgetRange, setBudgetRange] = useState('');
  const [message, setMessage] = useState('');

  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [referenceStoredPath, setReferenceStoredPath] = useState<string | null>(null);
  const [referencePreviewUrl, setReferencePreviewUrl] = useState<string | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<{
    id: string;
    whatsappMessage: string;
    roomName: string | null;
    zoneName: string | null;
    productName: string | null;
    projectName: string | null;
  } | null>(null);

  useEffect(() => {
    if (initialRoomId) setRoomId(initialRoomId);
  }, [initialRoomId]);

  useEffect(() => {
    if (initialZoneId) setZoneId(initialZoneId);
  }, [initialZoneId]);

  useEffect(() => {
    if (initialProductId) setProductId(initialProductId);
  }, [initialProductId]);

  useEffect(() => {
    if (initialProductName) setCustomProductName(initialProductName);
  }, [initialProductName]);

  useEffect(() => {
    if (initialProjectId) setProjectId(initialProjectId);
  }, [initialProjectId]);

  useEffect(() => {
    if (initialProjectName) setProjectName(initialProjectName);
  }, [initialProjectName]);

  const selectedRoom = useMemo(
    () => rooms.find((r) => r.id === roomId || r.slug === roomId) ?? null,
    [rooms, roomId]
  );

  const availableZones = useMemo(() => selectedRoom?.zones ?? [], [selectedRoom]);

  const selectedZone = useMemo(
    () => availableZones.find((z) => z.id === zoneId || z.slug === zoneId) ?? null,
    [availableZones, zoneId]
  );

  const selectedProduct = useMemo(
    () => products.find((p) => p.id === productId || p.slug === productId) ?? null,
    [products, productId]
  );

  const handleRoomChange = (nextRoomId: string) => {
    setRoomId(nextRoomId);
    setZoneId('');
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setUploadingPhoto(true);
    try {
      const stored = await uploadEnquiryReferencePhoto(file);
      setReferenceStoredPath(stored);
      const localUrl = URL.createObjectURL(file);
      setReferencePreviewUrl(localUrl);
    } catch (err) {
      setError(
        err instanceof Error
          ? `Reference image upload failed: ${err.message}`
          : 'Could not upload reference image.'
      );
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!customerName.trim() || !phone.trim()) {
      setError('Please enter your name and phone / WhatsApp number.');
      return;
    }

    const resolvedProductName = selectedProduct?.name || customProductName.trim() || null;
    const resolvedProjectName = projectName.trim() || null;
    const whatsappMessage = buildEnquiryWhatsAppMessage({
      customerName: customerName.trim(),
      roomName: selectedRoom?.name ?? null,
      zoneName: selectedZone?.name ?? null,
      productName: resolvedProductName,
      projectName: resolvedProjectName,
      dimensions: dimensions.trim() || null,
      materialPreference: materialPref.trim() || null,
      budgetRange: budgetRange.trim() || null,
      message: message.trim() || null,
    });

    setSubmitting(true);
    try {
      const res = await submitEnquiry({
        enquiry_type: mode === 'contact' ? 'general_contact' : 'custom_furniture',
        customer_name: customerName.trim(),
        phone: phone.trim(),
        email: email.trim() || undefined,
        room_id: selectedRoom?.id ?? null,
        room_name: selectedRoom?.name ?? null,
        zone_id: selectedZone?.id ?? null,
        zone_name: selectedZone?.name ?? null,
        product_id: selectedProduct?.id ?? null,
        product_name: resolvedProductName,
        project_id: projectId || null,
        project_name: resolvedProjectName,
        dimensions: dimensions.trim() || undefined,
        material_preference: materialPref.trim() || undefined,
        budget_range: budgetRange.trim() || undefined,
        message: message.trim() || undefined,
        reference_image_url: referenceStoredPath,
        whatsapp_message: whatsappMessage,
      });

      setConfirmation({
        id: res.id,
        whatsappMessage,
        roomName: selectedRoom?.name ?? null,
        zoneName: selectedZone?.name ?? null,
        productName: resolvedProductName,
        projectName: resolvedProjectName,
      });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'We could not save your enquiry to the database. Please message us directly on WhatsApp.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (confirmation) {
    const waUrl = buildWhatsAppUrl(settings.whatsapp_number, confirmation.whatsappMessage);
    return (
      <div className="enquiry-panel" data-testid="enquiry-confirmation">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 14 }}>
          <CheckCircle2 size={28} color="var(--success)" />
          <div>
            <span className="badge badge--success">Enquiry Recorded</span>
            <h3 style={{ fontSize: '1.9rem', marginTop: 6 }}>
              Thank you, {customerName}. We have received your enquiry.
            </h3>
          </div>
        </div>

        <p style={{ color: 'var(--muted)', marginBottom: 18 }}>
          Reference ID: <code>{confirmation.id.slice(0, 8)}</code>
        </p>

        <div
          style={{
            padding: 16,
            backgroundColor: 'var(--bg-linen)',
            border: '1px solid var(--line)',
            marginBottom: 20,
            display: 'grid',
            gap: 6,
            fontSize: '0.92rem',
          }}
        >
          {confirmation.roomName && (
            <div>
              <strong>Room:</strong> {confirmation.roomName}
            </div>
          )}
          {confirmation.zoneName && (
            <div>
              <strong>Corner / Area:</strong> {confirmation.zoneName}
            </div>
          )}
          {confirmation.productName && (
            <div>
              <strong>Furniture Interest:</strong> {confirmation.productName}
            </div>
          )}
          {confirmation.projectName && (
            <div>
              <strong>Inspiration Project:</strong> {confirmation.projectName}
            </div>
          )}
          {dimensions && (
            <div>
              <strong>Approximate Dimensions:</strong> {dimensions}
            </div>
          )}
          {referenceStoredPath && (
            <div>
              <strong>Reference Photo:</strong> Attached for workshop review
            </div>
          )}
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
          <a
            href={waUrl}
            target="_blank"
            rel="noreferrer"
            className="btn btn--wa btn--lg"
            data-testid="enquiry-whatsapp-link"
          >
            <WhatsAppIcon size={18} /> Continue on WhatsApp
          </a>
          <button
            type="button"
            className="btn btn--outline"
            onClick={() => {
              setConfirmation(null);
              setMessage('');
              setDimensions('');
              setReferenceStoredPath(null);
              setReferencePreviewUrl(null);
            }}
          >
            Submit Another Enquiry
          </button>
        </div>
      </div>
    );
  }

  return (
    <form className="enquiry-panel" onSubmit={handleSubmit} style={{ display: 'grid', gap: 18 }}>
      {projectName && (
        <div className="notice-banner notice-banner--success" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
          <span>
            Project inspiration attached: <strong>{projectName}</strong>
          </span>
          <button
            type="button"
            className="btn btn--ghost btn--sm"
            onClick={() => {
              setProjectId('');
              setProjectName('');
            }}
          >
            Clear
          </button>
        </div>
      )}
      <div className="form-grid-2">
        <div className="field">
          <label className="field__label" htmlFor="enq-name">
            Your Name *
          </label>
          <input
            id="enq-name"
            className="input"
            value={customerName}
            onChange={(e) => setCustomerName(e.target.value)}
            placeholder="Full name"
            required
          />
        </div>
        <div className="field">
          <label className="field__label" htmlFor="enq-phone">
            Phone / WhatsApp Number *
          </label>
          <input
            id="enq-phone"
            className="input"
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+91 ..."
            required
          />
        </div>
      </div>

      <div className="form-grid-2">
        <div className="field">
          <label className="field__label" htmlFor="enq-email">
            Email Address (Optional)
          </label>
          <input
            id="enq-email"
            className="input"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
          />
        </div>
        <div className="field">
          <label className="field__label" htmlFor="enq-budget">
            Budget Range (Optional)
          </label>
          <input
            id="enq-budget"
            className="input"
            value={budgetRange}
            onChange={(e) => setBudgetRange(e.target.value)}
            placeholder="e.g. ₹40,000 – ₹75,000"
          />
        </div>
      </div>

      <div className="form-grid-2">
        <div className="field">
          <label className="field__label" htmlFor="enq-room">
            Selected Room
          </label>
          <select
            id="enq-room"
            className="select"
            value={selectedRoom?.id ?? ''}
            onChange={(e) => handleRoomChange(e.target.value)}
          >
            <option value="">Select a room (optional)</option>
            {rooms.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </select>
        </div>

        <div className="field">
          <label className="field__label" htmlFor="enq-zone">
            Selected Corner / Area
          </label>
          <select
            id="enq-zone"
            className="select"
            value={selectedZone?.id ?? ''}
            onChange={(e) => setZoneId(e.target.value)}
            disabled={!selectedRoom || availableZones.length === 0}
          >
            <option value="">
              {!selectedRoom
                ? 'Select a room first'
                : availableZones.length === 0
                  ? 'Entire room / open layout'
                  : 'Select corner or wall area'}
            </option>
            {availableZones.map((z) => (
              <option key={z.id} value={z.id}>
                {z.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="form-grid-2">
        <div className="field">
          <label className="field__label" htmlFor="enq-product">
            Furniture Item of Interest
          </label>
          {products.length > 0 ? (
            <select
              id="enq-product"
              className="select"
              value={selectedProduct?.id ?? ''}
              onChange={(e) => setProductId(e.target.value)}
            >
              <option value="">Custom design / Not listed yet</option>
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          ) : (
            <input
              id="enq-product"
              className="input"
              value={customProductName}
              onChange={(e) => setCustomProductName(e.target.value)}
              placeholder="e.g. Corner Storage Tower, Wardrobe, Study Desk"
            />
          )}
        </div>

        <div className="field">
          <label className="field__label" htmlFor="enq-dimensions">
            Approximate Space / Dimensions
          </label>
          <input
            id="enq-dimensions"
            className="input"
            value={dimensions}
            onChange={(e) => setDimensions(e.target.value)}
            placeholder="e.g. 90 cm × 60 cm corner, height 210 cm"
          />
        </div>
      </div>

      {products.length > 0 && !selectedProduct && (
        <div className="field">
          <label className="field__label" htmlFor="enq-custom-piece">
            Or Describe the Custom Piece Needed
          </label>
          <input
            id="enq-custom-piece"
            className="input"
            value={customProductName}
            onChange={(e) => setCustomProductName(e.target.value)}
            placeholder="e.g. Built-in corner crockery unit with glass doors"
          />
        </div>
      )}

      <div className="field">
        <label className="field__label" htmlFor="enq-material">
          Wood, Material or Finish Preference
        </label>
        <input
          id="enq-material"
          className="input"
          value={materialPref}
          onChange={(e) => setMaterialPref(e.target.value)}
          placeholder="e.g. Solid teak, deep walnut matte finish, brass handles"
        />
      </div>

      <div className="field">
        <label className="field__label" htmlFor="enq-message">
          Tell Us About Your Room &amp; Requirements
        </label>
        <textarea
          id="enq-message"
          className="textarea"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Share room layout notes, storage needs, doorway clearances, or preferred timeline…"
        />
      </div>

      <div className="field">
        <label className="field__label">Reference Photo of Your Room / Corner (Optional)</label>
        <div className="uploader-box">
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 12 }}>
            <label className="btn btn--outline btn--sm">
              <Upload size={14} />
              <span>{uploadingPhoto ? 'Optimizing & uploading…' : 'Upload room photo'}</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handlePhotoUpload}
                hidden
                disabled={uploadingPhoto}
              />
            </label>
            <span className="field__hint">
              Photos help our craftspeople understand skirting, windows, and corner angles.
            </span>
          </div>
          {referencePreviewUrl && (
            <img
              src={referencePreviewUrl}
              alt="Uploaded room reference preview"
              className="uploader-preview"
            />
          )}
        </div>
      </div>

      {error && <div className="notice-banner notice-banner--error">{error}</div>}

      <button type="submit" className="btn btn--walnut btn--lg" disabled={submitting || uploadingPhoto}>
        {submitting ? 'Saving Enquiry…' : 'Submit Furniture Enquiry'}
      </button>
    </form>
  );
}
