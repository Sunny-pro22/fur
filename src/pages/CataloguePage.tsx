import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useSite } from '../context/SiteContext';
import { useProducts } from '../hooks/useCatalog';
import PageMeta from '../components/PageMeta';
import ProductCard from '../components/ProductCard';

export default function CataloguePage() {
  const { rooms, settings, furnitureCategories } = useSite();
  const { products, loading, error, reload } = useProducts(false);

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [roomId, setRoomId] = useState('all');
  const [zoneId, setZoneId] = useState('all');
  const [furnitureType, setFurnitureType] = useState('all');
  const [material, setMaterial] = useState('all');
  const [pricingFilter, setPricingFilter] = useState('all');
  const [customOnly, setCustomOnly] = useState(false);
  const [sortBy, setSortBy] = useState<'featured' | 'newest' | 'price_asc' | 'price_desc'>(
    'featured'
  );

  const categoryOptions = useMemo(() => {
    const names = new Map<string, string>();
    for (const c of furnitureCategories) {
      if (c.is_active) names.set(c.name.toLowerCase(), c.name);
    }
    for (const p of products) {
      if (p.category && !names.has(p.category.toLowerCase())) {
        names.set(p.category.toLowerCase(), p.category);
      }
    }
    return Array.from(names.values());
  }, [furnitureCategories, products]);

  const availableZones = useMemo(() => {
    if (roomId === 'all') {
      return rooms.flatMap((r) => r.zones.map((z) => ({ ...z, roomName: r.name })));
    }
    const r = rooms.find((rm) => rm.id === roomId);
    return r ? r.zones.map((z) => ({ ...z, roomName: r.name })) : [];
  }, [rooms, roomId]);

  const furnitureTypes = useMemo(() => {
    const set = new Set<string>();
    products.forEach((p) => {
      if (p.furniture_type) set.add(p.furniture_type);
    });
    return Array.from(set).sort();
  }, [products]);

  const materials = useMemo(() => {
    const set = new Set<string>();
    products.forEach((p) => {
      if (p.material) set.add(p.material);
    });
    return Array.from(set).sort();
  }, [products]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const matchedCat = furnitureCategories.find(
      (c) => c.name.toLowerCase() === categoryFilter.toLowerCase()
    );
    const list = products.filter((p) => {
      if (q) {
        const hay = `${p.name} ${p.sku ?? ''} ${p.category} ${p.subcategory ?? ''} ${
          p.furniture_type ?? ''
        } ${p.material ?? ''} ${p.description ?? ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }

      if (categoryFilter !== 'all') {
        const matchesCat =
          (matchedCat && p.category_id === matchedCat.id) ||
          p.category.toLowerCase() === categoryFilter.toLowerCase();
        if (!matchesCat) return false;
      }

      if (roomId !== 'all') {
        const roomObj = rooms.find((r) => r.id === roomId);
        const matchesRoom =
          p.room_ids.includes(roomId) ||
          p.primary_room_id === roomId ||
          (roomObj && p.category.toLowerCase() === roomObj.name.toLowerCase());
        if (!matchesRoom) return false;
      }

      if (zoneId !== 'all' && !p.zone_ids.includes(zoneId)) {
        return false;
      }

      if (furnitureType !== 'all' && p.furniture_type !== furnitureType) {
        return false;
      }

      if (material !== 'all' && p.material !== material) {
        return false;
      }

      if (pricingFilter !== 'all' && p.pricing_type !== pricingFilter) {
        return false;
      }

      if (customOnly && !p.is_custom_made) {
        return false;
      }

      return true;
    });

    const getSortPrice = (p: (typeof list)[number]) =>
      p.price_inr ?? p.starting_price_inr ?? Number.MAX_SAFE_INTEGER;

    return [...list].sort((a, b) => {
      if (sortBy === 'featured') {
        if (a.is_featured !== b.is_featured) return a.is_featured ? -1 : 1;
        return (a.sort_order ?? 0) - (b.sort_order ?? 0);
      }
      if (sortBy === 'newest') {
        return (b.created_at || '').localeCompare(a.created_at || '');
      }
      if (sortBy === 'price_asc') {
        return getSortPrice(a) - getSortPrice(b);
      }
      if (sortBy === 'price_desc') {
        const pa = a.price_inr ?? a.starting_price_inr ?? 0;
        const pb = b.price_inr ?? b.starting_price_inr ?? 0;
        return pb - pa;
      }
      return 0;
    });
  }, [
    products,
    search,
    categoryFilter,
    furnitureCategories,
    roomId,
    zoneId,
    furnitureType,
    material,
    pricingFilter,
    customOnly,
    sortBy,
    rooms,
  ]);

  const resetFilters = () => {
    setSearch('');
    setCategoryFilter('all');
    setRoomId('all');
    setZoneId('all');
    setFurnitureType('all');
    setMaterial('all');
    setPricingFilter('all');
    setCustomOnly(false);
    setSortBy('featured');
  };

  if (settings.show_catalogue_public === false) {
    return (
      <section className="section">
        <div className="container">
          <div className="state-panel">
            <h2>Catalogue Temporarily Private</h2>
            <p>
              Our online catalogue is currently being curated. Please request a custom furniture
              consultation or speak with our atelier directly.
            </p>
            <Link to="/custom-enquiry" className="btn btn--walnut">
              Request Custom Furniture
            </Link>
          </div>
        </div>
      </section>
    );
  }

  return (
    <>
      <PageMeta
        title={`Furniture Catalogue — ${settings.business_name}`}
        description="Search and filter solid-wood furniture by room, corner or wall area, furniture type, material, and customisation."
      />

      <section className="page-banner">
        <div className="container">
          <div className="eyebrow">
            <span className="eyebrow__line" />
            <span>The Collection</span>
          </div>
          <h1>
            Thoughtfully Crafted <em>Furniture</em>
          </h1>
          <p>
            Browse designs curated by room, corner fit, timber, and customizability — or use the{' '}
            <Link to="/room-finder" style={{ textDecoration: 'underline', fontWeight: 600 }}>
              Room &amp; Corner Finder
            </Link>{' '}
            to discover pieces visually.
          </p>
        </div>
      </section>

      <section className="section">
        <div className="container">
          {/* Primary Search & Dropdown Filters */}
          <div className="filter-bar">
            <input
              type="search"
              className="input"
              placeholder="Search furniture by name, wood, or type…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Search furniture"
            />

            <select
              className="select"
              value={roomId}
              onChange={(e) => {
                setRoomId(e.target.value);
                setZoneId('all');
              }}
              aria-label="Filter by room"
            >
              <option value="all">All Rooms</option>
              {rooms.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>

            <select
              className="select"
              value={zoneId}
              onChange={(e) => setZoneId(e.target.value)}
              aria-label="Filter by corner or zone"
            >
              <option value="all">All Corners &amp; Areas</option>
              {availableZones.map((z) => (
                <option key={z.id} value={z.id}>
                  {roomId === 'all' ? `${z.roomName} · ${z.name}` : z.name}
                </option>
              ))}
            </select>

            <select
              className="select"
              value={furnitureType}
              onChange={(e) => setFurnitureType(e.target.value)}
              aria-label="Filter by furniture type"
            >
              <option value="all">All Furniture Types</option>
              {furnitureTypes.map((ft) => (
                <option key={ft} value={ft}>
                  {ft}
                </option>
              ))}
            </select>

            <select
              className="select"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
              aria-label="Sort furniture"
            >
              <option value="featured">Sort: Featured</option>
              <option value="newest">Sort: Newest</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
            </select>
          </div>

          {/* Secondary Filter Pills */}
          <div className="filter-pills">
            <select
              className="select"
              style={{ width: 'auto', minWidth: 180, paddingBlock: 8 }}
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              aria-label="Filter by furniture category"
            >
              <option value="all">All Categories</option>
              {categoryOptions.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>

            <select
              className="select"
              style={{ width: 'auto', minWidth: 180, paddingBlock: 8 }}
              value={material}
              onChange={(e) => setMaterial(e.target.value)}
              aria-label="Filter by material"
            >
              <option value="all">All Materials</option>
              {materials.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>

            <select
              className="select"
              style={{ width: 'auto', minWidth: 180, paddingBlock: 8 }}
              value={pricingFilter}
              onChange={(e) => setPricingFilter(e.target.value)}
              aria-label="Filter by pricing format"
            >
              <option value="all">All Pricing Options</option>
              <option value="fixed">Fixed Price</option>
              <option value="starting_from">Starting Price</option>
              <option value="on_request">Quotation on Request</option>
            </select>

            <button
              type="button"
              className={`pill ${customOnly ? 'is-active' : ''}`}
              onClick={() => setCustomOnly((v) => !v)}
              aria-pressed={customOnly}
            >
              Custom-Made Only
            </button>

            <span style={{ marginLeft: 'auto', fontSize: '0.86rem', color: 'var(--muted)' }}>
              Showing {filtered.length} {filtered.length === 1 ? 'piece' : 'pieces'}
            </span>
          </div>

          {error ? (
            <div className="state-panel">
              <h3>Unable to Load Catalogue</h3>
              <p>{error}</p>
              <button type="button" className="btn btn--walnut" onClick={() => void reload()}>
                Retry
              </button>
            </div>
          ) : loading ? (
            <div className="state-panel">
              <p>Loading furniture catalogue…</p>
            </div>
          ) : filtered.length === 0 ? (
            <div className="state-panel">
              <h3>No Matching Pieces Found</h3>
              <p>
                Try adjusting your filters or commission a piece tailored directly to your room
                dimensions.
              </p>
              <div style={{ display: 'flex', justifyContent: 'center', gap: 12, flexWrap: 'wrap' }}>
                <button type="button" className="btn btn--outline" onClick={resetFilters}>
                  Reset All Filters
                </button>
                <Link to="/custom-enquiry" className="btn btn--walnut">
                  Request a Custom Design
                </Link>
              </div>
            </div>
          ) : (
            <div className="lookbook-grid">
              {filtered.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </div>
      </section>
    </>
  );
}
