import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react';
import { useSite } from '../../context/SiteContext';
import { fetchProductBySlug, saveProduct } from '../../lib/api';
import { calculateDiscountPercent } from '../../utils/format';
import type { PricingType } from '../../types/database';
import PageMeta from '../../components/PageMeta';
import MediaUploader from '../../components/admin/MediaUploader';

const FURNITURE_TYPES = [
  'Corner Storage Unit',
  'Corner Shelf',
  'Bedside Table',
  'Bed Frame',
  'Wardrobe',
  'Dressing Unit',
  'TV Unit',
  'Display Cabinet',
  'Dining Table',
  'Dining Chair',
  'Sideboard',
  'Study Desk',
  'Writing Desk',
  'Bookshelf',
  'Console Table',
  'Coffee Table',
  'Sofa',
  'Custom Storage',
];

export default function AdminProductFormPage() {
  const { id } = useParams<{ id: string }>();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const { rooms, furnitureCategories } = useSite();

  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [category, setCategory] = useState('Custom Furniture');
  const [categoryId, setCategoryId] = useState('');
  const [subcategory, setSubcategory] = useState('');
  const [sku, setSku] = useState('');
  const [stockQuantity, setStockQuantity] = useState('1');
  const [furnitureType, setFurnitureType] = useState('');
  const [pricingType, setPricingType] = useState<PricingType>('fixed');
  const [priceInr, setPriceInr] = useState('');
  const [startingPriceInr, setStartingPriceInr] = useState('');
  const [originalPriceInr, setOriginalPriceInr] = useState('');
  const [tag, setTag] = useState('');
  const [description, setDescription] = useState('');
  const [dimensions, setDimensions] = useState('');
  const [material, setMaterial] = useState('');
  const [finishText, setFinishText] = useState('');
  const [colorText, setColorText] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [galleryUrls, setGalleryUrls] = useState<string[]>([]);
  const [roomIds, setRoomIds] = useState<string[]>([]);
  const [zoneIds, setZoneIds] = useState<string[]>([]);
  const [isCustomizable, setIsCustomizable] = useState(true);
  const [isCustomMade, setIsCustomMade] = useState(false);
  const [isFeatured, setIsFeatured] = useState(false);
  const [isPublished, setIsPublished] = useState(true);
  const [isPlaceholderImage, setIsPlaceholderImage] = useState(false);
  const [inStock, setInStock] = useState(true);

  useEffect(() => {
    if (!isEdit && furnitureCategories.length > 0 && !categoryId) {
      setCategory(furnitureCategories[0].name);
      setCategoryId(furnitureCategories[0].id);
    }
  }, [isEdit, furnitureCategories, categoryId]);

  useEffect(() => {
    if (!isEdit || !id) return;
    fetchProductBySlug(id)
      .then((p) => {
        if (!p) {
          setError('Furniture item not found.');
          return;
        }
        setName(p.name);
        setCategory(p.category);
        setCategoryId(p.category_id ?? '');
        setSubcategory(p.subcategory ?? '');
        setSku(p.sku ?? '');
        setStockQuantity(String(p.stock_quantity ?? 1));
        setFurnitureType(p.furniture_type ?? '');
        setPricingType(p.pricing_type);
        setPriceInr(p.price_inr !== null ? String(p.price_inr) : '');
        setStartingPriceInr(p.starting_price_inr !== null ? String(p.starting_price_inr) : '');
        setOriginalPriceInr(p.original_price_inr !== null ? String(p.original_price_inr) : '');
        setTag(p.tag ?? '');
        setDescription(p.description ?? '');
        setDimensions(p.dimensions ?? '');
        setMaterial(p.material ?? '');
        setFinishText(p.finish_options.join(', '));
        setColorText(p.color_options.join(', '));
        setImageUrl(p.image_url);
        setGalleryUrls(p.gallery_urls ?? []);
        setRoomIds(p.room_ids ?? []);
        setZoneIds(p.zone_ids ?? []);
        setIsCustomizable(p.is_customizable);
        setIsCustomMade(p.is_custom_made);
        setIsFeatured(p.is_featured);
        setIsPublished(p.is_published);
        setIsPlaceholderImage(p.is_placeholder_image);
        setInStock(p.in_stock);
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Unable to load product.'))
      .finally(() => setLoading(false));
  }, [id, isEdit]);

  const handleCategorySelect = (nextVal: string) => {
    setCategory(nextVal);
    const match = furnitureCategories.find((c) => c.name === nextVal || c.id === nextVal);
    if (match) {
      setCategory(match.name);
      setCategoryId(match.id);
    } else {
      setCategoryId('');
    }
  };

  const toggleRoom = (rId: string) => {
    setRoomIds((prev) => (prev.includes(rId) ? prev.filter((x) => x !== rId) : [...prev, rId]));
  };

  const toggleZone = (zId: string, parentRoomId: string) => {
    setZoneIds((prev) => {
      const adding = !prev.includes(zId);
      if (adding && !roomIds.includes(parentRoomId)) {
        setRoomIds((rPrev) => [...rPrev, parentRoomId]);
      }
      return adding ? [...prev, zId] : prev.filter((x) => x !== zId);
    });
  };

  const moveGallery = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= galleryUrls.length) return;
    setGalleryUrls((prev) => {
      const next = [...prev];
      const [item] = next.splice(idx, 1);
      next.splice(target, 0, item);
      return next;
    });
  };

  const sellingPreview =
    pricingType === 'fixed'
      ? Number(priceInr || 0)
      : pricingType === 'starting_from'
        ? Number(startingPriceInr || 0)
        : 0;
  const originalPreview = Number(originalPriceInr || 0);
  const discountPreview =
    pricingType === 'on_request'
      ? 0
      : calculateDiscountPercent(originalPreview || null, sellingPreview || null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!name.trim()) return setError('Furniture name is required.');
    if (!imageUrl.trim()) return setError('Primary photograph is required.');

    const parsedFixed = priceInr ? Number(priceInr) : null;
    const parsedStarting = startingPriceInr ? Number(startingPriceInr) : null;
    const parsedOriginal = originalPriceInr ? Number(originalPriceInr) : null;
    const parsedStock = stockQuantity === '' ? 0 : Number(stockQuantity);

    if (
      (parsedFixed !== null && parsedFixed < 0) ||
      (parsedStarting !== null && parsedStarting < 0) ||
      (parsedOriginal !== null && parsedOriginal < 0)
    ) {
      return setError('Prices cannot be negative.');
    }
    if (parsedStock < 0 || !Number.isFinite(parsedStock)) {
      return setError('Available stock quantity cannot be negative.');
    }
    if (pricingType === 'fixed' && (!parsedFixed || parsedFixed <= 0)) {
      return setError('Enter a valid selling price in ₹, or choose "Quotation Only".');
    }
    if (pricingType === 'starting_from' && (!parsedStarting || parsedStarting <= 0)) {
      return setError('Enter a valid starting price in ₹.');
    }

    setSaving(true);
    try {
      await saveProduct({
        id,
        name: name.trim(),
        category: category.trim() || 'Custom Furniture',
        category_id: categoryId || null,
        subcategory: subcategory.trim() || null,
        sku: sku.trim() || null,
        stock_quantity: Math.floor(parsedStock),
        furniture_type: furnitureType.trim() || null,
        pricing_type: pricingType,
        price_inr: pricingType === 'fixed' ? Math.round(parsedFixed!) : null,
        starting_price_inr: pricingType === 'starting_from' ? Math.round(parsedStarting!) : null,
        original_price_inr: parsedOriginal !== null ? Math.round(parsedOriginal) : null,
        image_url: imageUrl.trim(),
        gallery_urls: galleryUrls.filter(Boolean),
        tag: tag.trim() || null,
        description: description.trim() || null,
        dimensions: dimensions.trim() || null,
        material: material.trim() || null,
        finish_options: finishText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        color_options: colorText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        is_customizable: isCustomizable,
        is_custom_made: isCustomMade,
        is_featured: isFeatured,
        is_published: isPublished,
        is_placeholder_image: isPlaceholderImage,
        in_stock: Math.floor(parsedStock) > 0 ? inStock : false,
        primary_room_id: roomIds[0] ?? null,
        room_ids: roomIds,
        zone_ids: zoneIds,
      });
      navigate('/admin/products');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save furniture item.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <p>Loading furniture editor…</p>;

  return (
    <form onSubmit={handleSubmit}>
      <PageMeta title={`${isEdit ? 'Edit' : 'Add'} Furniture — KJL Admin`} />

      <div className="admin-page-head">
        <div>
          <h1>{isEdit ? `Edit: ${name}` : 'New Furniture Piece'}</h1>
          <p>
            Manage category, subcategory, SKU, stock quantity, pricing &amp; MRP discounts,
            photographs, and room/corner assignments.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button
            type="button"
            className="btn btn--outline"
            onClick={() => navigate('/admin/products')}
          >
            Cancel
          </button>
          <button type="submit" className="btn btn--walnut" disabled={saving}>
            {saving ? 'Saving…' : isEdit ? 'Save Changes' : 'Create & Publish'}
          </button>
        </div>
      </div>

      {error && (
        <div className="notice-banner notice-banner--error" style={{ marginBottom: 18 }}>
          {error}
        </div>
      )}

      <div className="admin-panel" style={{ display: 'grid', gap: 18 }}>
        <h2 style={{ fontSize: '1.45rem' }}>Product Details, Inventory &amp; Pricing</h2>

        <div className="form-grid-2">
          <div className="field">
            <label className="field__label" htmlFor="prod-name">
              Furniture Name *
            </label>
            <input
              id="prod-name"
              className="input"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>

          <div className="field">
            <label className="field__label" htmlFor="prod-category">
              Category *
            </label>
            <input
              id="prod-category"
              list="furn-cat-suggestions"
              className="input"
              value={category}
              onChange={(e) => handleCategorySelect(e.target.value)}
              required
            />
            <datalist id="furn-cat-suggestions">
              {furnitureCategories.map((c) => (
                <option key={c.id} value={c.name} />
              ))}
            </datalist>
          </div>
        </div>

        <div className="form-grid-2">
          <div className="field">
            <label className="field__label" htmlFor="prod-subcat">
              Subcategory (Optional)
            </label>
            <input
              id="prod-subcat"
              className="input"
              value={subcategory}
              onChange={(e) => setSubcategory(e.target.value)}
              placeholder="e.g. Corner Cabinets, Platform Beds, Modular Sofas"
            />
          </div>

          <div className="field">
            <label className="field__label" htmlFor="prod-type">
              Furniture Type
            </label>
            <input
              id="prod-type"
              list="type-suggestions"
              className="input"
              value={furnitureType}
              onChange={(e) => setFurnitureType(e.target.value)}
              placeholder="e.g. Corner Storage Unit, Wardrobe, TV Unit"
            />
            <datalist id="type-suggestions">
              {FURNITURE_TYPES.map((t) => (
                <option key={t} value={t} />
              ))}
            </datalist>
          </div>
        </div>

        <div className="form-grid-2">
          <div className="field">
            <label className="field__label" htmlFor="prod-sku">
              SKU / Product ID (Optional)
            </label>
            <input
              id="prod-sku"
              className="input"
              value={sku}
              onChange={(e) => setSku(e.target.value)}
              placeholder="e.g. KJL-BED-012"
            />
          </div>

          <div className="field">
            <label className="field__label" htmlFor="prod-stock">
              Available Quantity *
            </label>
            <input
              id="prod-stock"
              type="number"
              min={0}
              className="input"
              value={stockQuantity}
              onChange={(e) => setStockQuantity(e.target.value)}
              required
            />
          </div>
        </div>

        <div className="form-grid-2">
          <div className="field">
            <label className="field__label" htmlFor="prod-pricing-type">
              Pricing Format *
            </label>
            <select
              id="prod-pricing-type"
              className="select"
              value={pricingType}
              onChange={(e) => setPricingType(e.target.value as PricingType)}
            >
              <option value="fixed">Fixed Selling Price (₹)</option>
              <option value="starting_from">Starting Price (₹)</option>
              <option value="on_request">Quotation Only (Price on Request)</option>
            </select>
          </div>

          <div className="field">
            <label className="field__label" htmlFor="prod-orig-price">
              Original Price / MRP (₹) (Optional)
            </label>
            <input
              id="prod-orig-price"
              type="number"
              min={0}
              className="input"
              disabled={pricingType === 'on_request'}
              value={originalPriceInr}
              onChange={(e) => setOriginalPriceInr(e.target.value)}
              placeholder="e.g. 55000"
            />
          </div>
        </div>

        {pricingType !== 'on_request' && (
          <div className="form-grid-2">
            {pricingType === 'fixed' ? (
              <div className="field">
                <label className="field__label" htmlFor="prod-price">
                  Price (INR) *
                </label>
                <input
                  id="prod-price"
                  type="number"
                  min={0}
                  className="input"
                  value={priceInr}
                  onChange={(e) => setPriceInr(e.target.value)}
                  required
                />
              </div>
            ) : (
              <div className="field">
                <label className="field__label" htmlFor="prod-start-price">
                  Starting Price (INR) *
                </label>
                <input
                  id="prod-start-price"
                  type="number"
                  min={0}
                  className="input"
                  value={startingPriceInr}
                  onChange={(e) => setStartingPriceInr(e.target.value)}
                  required
                />
              </div>
            )}

            <div className="field">
              <label className="field__label">Calculated Discount</label>
              <div style={{ paddingTop: 10 }}>
                {discountPreview > 0 ? (
                  <span className="badge badge--success">{discountPreview}% OFF</span>
                ) : (
                  <span className="field__hint">
                    Enter Original MRP higher than selling price to display a discount.
                  </span>
                )}
              </div>
            </div>
          </div>
        )}

        <div className="field">
          <label className="field__label" htmlFor="prod-tag">
            Highlight Badge (Optional)
          </label>
          <input
            id="prod-tag"
            className="input"
            value={tag}
            onChange={(e) => setTag(e.target.value)}
            placeholder="e.g. Corner Fit, Made to Order, Signature"
          />
        </div>

        <div className="field">
          <label className="field__label" htmlFor="prod-desc">
            Description
          </label>
          <textarea
            id="prod-desc"
            className="textarea"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe joinery, proportions, storage layout, and ideal room placement…"
          />
        </div>

        <div className="form-grid-2">
          <div className="field">
            <label className="field__label" htmlFor="prod-dims">
              Dimensions
            </label>
            <input
              id="prod-dims"
              className="input"
              value={dimensions}
              onChange={(e) => setDimensions(e.target.value)}
              placeholder="e.g. 75 cm × 75 cm × 210 cm (Customisable)"
            />
          </div>
          <div className="field">
            <label className="field__label" htmlFor="prod-mat">
              Materials
            </label>
            <input
              id="prod-mat"
              className="input"
              value={material}
              onChange={(e) => setMaterial(e.target.value)}
              placeholder="e.g. Solid Burma Teak & Brass Hardware"
            />
          </div>
        </div>

        <div className="form-grid-2">
          <div className="field">
            <label className="field__label" htmlFor="prod-finishes">
              Finish Options (comma-separated)
            </label>
            <input
              id="prod-finishes"
              className="input"
              value={finishText}
              onChange={(e) => setFinishText(e.target.value)}
              placeholder="Natural Matte Oil, Deep Walnut, Satin Seal"
            />
          </div>
          <div className="field">
            <label className="field__label" htmlFor="prod-colors">
              Colour Options (comma-separated)
            </label>
            <input
              id="prod-colors"
              className="input"
              value={colorText}
              onChange={(e) => setColorText(e.target.value)}
              placeholder="Walnut, Smoked Teak, Warm Cashmere"
            />
          </div>
        </div>
      </div>

      {/* Photographs */}
      <div className="admin-panel" style={{ display: 'grid', gap: 18 }}>
        <h2 style={{ fontSize: '1.45rem' }}>Photographs</h2>
        <MediaUploader
          label="Primary Display Photograph *"
          category="products"
          value={imageUrl}
          onChange={setImageUrl}
        />

        <div>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: 10,
            }}
          >
            <span className="field__label">Additional Gallery Photographs</span>
            <button
              type="button"
              className="btn btn--outline btn--sm"
              onClick={() => setGalleryUrls((prev) => [...prev, ''])}
            >
              <Plus size={14} /> Add Gallery Image
            </button>
          </div>
          <div style={{ display: 'grid', gap: 12 }}>
            {galleryUrls.map((gUrl, idx) => (
              <div
                key={idx}
                style={{
                  border: '1px solid var(--line)',
                  padding: 12,
                  display: 'grid',
                  gap: 10,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <strong>Gallery Image #{idx + 1}</strong>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button
                      type="button"
                      className="btn btn--outline btn--sm"
                      onClick={() => moveGallery(idx, -1)}
                      disabled={idx === 0}
                    >
                      <ArrowUp size={13} />
                    </button>
                    <button
                      type="button"
                      className="btn btn--outline btn--sm"
                      onClick={() => moveGallery(idx, 1)}
                      disabled={idx === galleryUrls.length - 1}
                    >
                      <ArrowDown size={13} />
                    </button>
                    <button
                      type="button"
                      className="btn btn--danger btn--sm"
                      onClick={() =>
                        setGalleryUrls((prev) => prev.filter((_, i) => i !== idx))
                      }
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
                <MediaUploader
                  category="products"
                  value={gUrl}
                  onChange={(url) =>
                    setGalleryUrls((prev) => prev.map((u, i) => (i === idx ? url : u)))
                  }
                />
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Room & Corner/Zone Assignment */}
      <div className="admin-panel" style={{ display: 'grid', gap: 18 }}>
        <div>
          <h2 style={{ fontSize: '1.45rem' }}>Room &amp; Corner / Zone Assignments</h2>
          <p className="field__hint">
            Checked corners control which items appear in the interactive Room &amp; Corner Finder.
          </p>
        </div>

        <div style={{ display: 'grid', gap: 16 }}>
          {rooms.map((room) => (
            <div
              key={room.id}
              style={{
                padding: 16,
                border: '1px solid var(--line)',
                backgroundColor: 'var(--bg-ivory)',
              }}
            >
              <label
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 8,
                  fontWeight: 700,
                  marginBottom: room.zones.length > 0 ? 12 : 0,
                }}
              >
                <input
                  type="checkbox"
                  checked={roomIds.includes(room.id)}
                  onChange={() => toggleRoom(room.id)}
                />
                <span>{room.name}</span>
              </label>

              {room.zones.length > 0 && (
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fill, minmax(210px, 1fr))',
                    gap: 8,
                    paddingLeft: 22,
                  }}
                >
                  {room.zones.map((zone) => (
                    <label
                      key={zone.id}
                      style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.88rem' }}
                    >
                      <input
                        type="checkbox"
                        checked={zoneIds.includes(zone.id)}
                        onChange={() => toggleZone(zone.id, room.id)}
                      />
                      <span>{zone.name}</span>
                    </label>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Visibility & Flags */}
      <div className="admin-panel" style={{ display: 'grid', gap: 12 }}>
        <h2 style={{ fontSize: '1.45rem' }}>Status &amp; Flags</h2>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 20 }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <input
              type="checkbox"
              checked={isPublished}
              onChange={(e) => setIsPublished(e.target.checked)}
            />
            <span>Active on Public Website</span>
          </label>
          <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <input
              type="checkbox"
              checked={isFeatured}
              onChange={(e) => setIsFeatured(e.target.checked)}
            />
            <span>Featured Product</span>
          </label>
          <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <input
              type="checkbox"
              checked={isCustomizable}
              onChange={(e) => setIsCustomizable(e.target.checked)}
            />
            <span>Dimensions Customisable</span>
          </label>
          <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <input
              type="checkbox"
              checked={isCustomMade}
              onChange={(e) => setIsCustomMade(e.target.checked)}
            />
            <span>Made-to-Order Only</span>
          </label>
          <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <input
              type="checkbox"
              checked={inStock}
              onChange={(e) => setInStock(e.target.checked)}
            />
            <span>In Stock</span>
          </label>
          <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <input
              type="checkbox"
              checked={isPlaceholderImage}
              onChange={(e) => setIsPlaceholderImage(e.target.checked)}
            />
            <span>Sample Visual Placeholder</span>
          </label>
        </div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12 }}>
        <button
          type="button"
          className="btn btn--outline"
          onClick={() => navigate('/admin/products')}
        >
          Cancel
        </button>
        <button type="submit" className="btn btn--walnut btn--lg" disabled={saving}>
          {saving ? 'Saving…' : isEdit ? 'Save Changes' : 'Create & Publish'}
        </button>
      </div>
    </form>
  );
}
