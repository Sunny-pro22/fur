import { useEffect, useMemo, useRef } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight, MapPin } from 'lucide-react';
import { useSite } from '../context/SiteContext';
import { useProducts } from '../hooks/useCatalog';
import PageMeta from '../components/PageMeta';
import ProductCard from '../components/ProductCard';
import WhatsAppIcon from '../components/WhatsAppIcon';
import { buildEnquiryWhatsAppMessage, buildWhatsAppUrl } from '../utils/format';

export default function RoomFinderPage() {
  const { rooms, settings } = useSite();
  const { products, loading } = useProducts(false);
  const [searchParams, setSearchParams] = useSearchParams();

  const stageRef = useRef<HTMLDivElement>(null);
  const resultsRef = useRef<HTMLDivElement>(null);

  const finderRooms = useMemo(() => {
    const flagged = rooms.filter((r) => r.show_in_finder && r.zones.length > 0);
    return flagged.length > 0 ? flagged : rooms;
  }, [rooms]);

  const roomSlug = searchParams.get('room') || '';
  const zoneSlug = searchParams.get('zone') || '';

  const selectedRoom = useMemo(() => {
    if (!finderRooms.length) return null;
    return (
      finderRooms.find((r) => r.slug === roomSlug || r.id === roomSlug) ?? finderRooms[0]
    );
  }, [finderRooms, roomSlug]);

  const zones = useMemo(() => selectedRoom?.zones ?? [], [selectedRoom]);

  const selectedZone = useMemo(() => {
    if (!zones.length) return null;
    if (!zoneSlug) return null;
    return zones.find((z) => z.slug === zoneSlug || z.id === zoneSlug) ?? null;
  }, [zones, zoneSlug]);

  const matchingProducts = useMemo(() => {
    if (!selectedRoom) return [];
    if (selectedZone) {
      return products.filter((p) => p.zone_ids.includes(selectedZone.id));
    }
    return products.filter(
      (p) =>
        p.room_ids.includes(selectedRoom.id) ||
        p.primary_room_id === selectedRoom.id ||
        p.category.toLowerCase() === selectedRoom.name.toLowerCase()
    );
  }, [products, selectedRoom, selectedZone]);

  useEffect(() => {
    if (!roomSlug && selectedRoom) {
      setSearchParams({ room: selectedRoom.slug }, { replace: true });
    }
  }, [roomSlug, selectedRoom, setSearchParams]);

  const selectRoom = (slug: string) => {
    setSearchParams({ room: slug });
    window.setTimeout(() => {
      if (typeof stageRef.current?.scrollIntoView === 'function') {
        stageRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 80);
  };

  const selectZone = (zSlug: string) => {
    if (!selectedRoom) return;
    setSearchParams({ room: selectedRoom.slug, zone: zSlug });
    window.setTimeout(() => {
      if (typeof resultsRef.current?.scrollIntoView === 'function') {
        resultsRef.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    }, 80);
  };

  const activeStep = selectedZone ? 3 : selectedRoom ? 2 : 1;

  const customEnquiryUrl = useMemo(() => {
    const params = new URLSearchParams();
    if (selectedRoom) params.set('room', selectedRoom.id);
    if (selectedZone) params.set('zone', selectedZone.id);
    return `/custom-enquiry?${params.toString()}`;
  }, [selectedRoom, selectedZone]);

  const quickWaMsg = buildEnquiryWhatsAppMessage({
    roomName: selectedRoom?.name,
    zoneName: selectedZone?.name,
    message: selectedZone
      ? `I am looking for furniture options suited to the ${selectedZone.name} in my ${selectedRoom?.name}.`
      : `I am exploring furniture for my ${selectedRoom?.name}.`,
  });

  return (
    <>
      <PageMeta
        title={`Room & Corner Furniture Finder — ${settings.business_name}`}
        description="Choose your room, click the exact wall or empty corner where you need furniture, and discover thoughtfully proportioned designs."
      />

      <section className="page-banner">
        <div className="container">
          <div className="eyebrow">
            <span className="eyebrow__line" />
            <span>Interactive 2D Space Discovery</span>
          </div>
          <h1>
            Room &amp; Corner <em>Furniture Finder</em>
          </h1>
          <p>
            Every home has unique walls and quiet corners. Select your room below, point to the
            exact wall or corner you want to furnish, and explore designs tailored to fit.
          </p>
        </div>
      </section>

      <section className="section">
        <div className="container">
          {/* 3-Step Visual Progress Bar */}
          <div className="finder-stepper" aria-label="Discovery progress">
            <div className={`finder-step ${activeStep >= 1 ? 'is-active' : ''}`}>
              <span className="finder-step__num">Step 01</span>
              <span className="finder-step__title">
                {selectedRoom ? `Room: ${selectedRoom.name}` : 'Choose Your Room'}
              </span>
            </div>
            <div className={`finder-step ${activeStep >= 2 ? 'is-active' : ''}`}>
              <span className="finder-step__num">Step 02</span>
              <span className="finder-step__title">
                {selectedZone ? `Area: ${selectedZone.name}` : 'Select Wall or Corner'}
              </span>
            </div>
            <div className={`finder-step ${activeStep >= 3 ? 'is-active' : ''}`}>
              <span className="finder-step__num">Step 03</span>
              <span className="finder-step__title">
                {selectedZone
                  ? `${matchingProducts.length} Matching Piece${matchingProducts.length === 1 ? '' : 's'}`
                  : 'Explore Suitable Furniture'}
              </span>
            </div>
          </div>

          {/* STEP 1: CHOOSE YOUR ROOM */}
          <div style={{ marginBottom: 48 }}>
            <div style={{ marginBottom: 18 }}>
              <h2 style={{ fontSize: '1.85rem' }}>1. Choose Your Room</h2>
              <p style={{ color: 'var(--muted)' }}>
                Select a room to inspect its architectural walls, alcoves, and empty corners.
              </p>
            </div>
            <div className="finder-rooms-grid">
              {finderRooms.map((room) => {
                const isSelected = selectedRoom?.id === room.id;
                return (
                  <button
                    key={room.id}
                    type="button"
                    onClick={() => selectRoom(room.slug)}
                    className={`finder-room-card ${isSelected ? 'is-selected' : ''}`}
                    aria-pressed={isSelected}
                  >
                    <img
                      src={room.hero_image_url || '/images/placeholders/room-living.jpg'}
                      alt={room.name}
                    />
                    <div className="finder-room-card__scrim" />
                    <div className="finder-room-card__body">
                      {room.is_placeholder_image && (
                        <span
                          className="placeholder-note"
                          style={{ marginBottom: 8, fontSize: '0.62rem' }}
                        >
                          Sample Room Visual
                        </span>
                      )}
                      <h3>{room.name}</h3>
                      <p>{room.zones.length} selectable walls &amp; corners</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* STEP 2: CHOOSE AREA OR CORNER */}
          {selectedRoom && (
            <div ref={stageRef} style={{ marginBottom: 56, scrollMarginTop: 96 }}>
              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  justifyContent: 'space-between',
                  alignItems: 'flex-end',
                  gap: 14,
                  marginBottom: 20,
                }}
              >
                <div>
                  <h2 style={{ fontSize: '1.9rem' }}>
                    2. Choose an Area or Corner in <em>{selectedRoom.name}</em>
                  </h2>
                  <p style={{ color: 'var(--muted)' }}>
                    Click a numbered pin on the 2D room view or select a corner card alongside it.
                  </p>
                </div>
                {selectedZone && (
                  <button
                    type="button"
                    className="btn btn--outline btn--sm"
                    onClick={() => setSearchParams({ room: selectedRoom.slug })}
                  >
                    Show All {selectedRoom.name} Zones
                  </button>
                )}
              </div>

              <div className="finder-stage-layout">
                {/* 2D Interactive Room Hotspot Stage */}
                <div className="hotspot-stage">
                  <div className="hotspot-stage__canvas">
                    <img
                      src={selectedRoom.hero_image_url || '/images/placeholders/room-bedroom.jpg'}
                      alt={`${selectedRoom.name} layout hotspots`}
                      className="hotspot-stage__img"
                    />

                    {zones.map((zone, idx) => {
                      const active = selectedZone?.id === zone.id;
                      return (
                        <button
                          key={zone.id}
                          type="button"
                          className={`hotspot-pin ${active ? 'is-active' : ''}`}
                          style={{ left: `${zone.hotspot_x}%`, top: `${zone.hotspot_y}%` }}
                          onClick={() => selectZone(zone.slug)}
                          aria-label={`Select ${zone.name}`}
                          aria-pressed={active}
                        >
                          <span className="hotspot-pin__num">{idx + 1}</span>
                          <span className="hotspot-pin__label">{zone.name}</span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="hotspot-stage__bar">
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                      <MapPin size={14} color="var(--brass-dark)" />
                      {selectedZone
                        ? `Selected: ${selectedRoom.name} → ${selectedZone.name}`
                        : 'Select any wall or corner pin to filter suitable furniture'}
                    </span>
                    {selectedRoom.is_placeholder_image && (
                      <span className="placeholder-note">2D Guide Visual</span>
                    )}
                  </div>
                </div>

                {/* Synchronized Photographic Zone Cards */}
                <div className="zones-list" role="listbox" aria-label="Room zones and corners">
                  {zones.map((zone, idx) => {
                    const active = selectedZone?.id === zone.id;
                    const count = products.filter((p) => p.zone_ids.includes(zone.id)).length;
                    return (
                      <button
                        key={zone.id}
                        type="button"
                        onClick={() => selectZone(zone.slug)}
                        className={`zone-card ${active ? 'is-active' : ''}`}
                        aria-selected={active}
                      >
                        <img
                          src={
                            zone.image_url ||
                            selectedRoom.hero_image_url ||
                            '/images/placeholders/room-custom.jpg'
                          }
                          alt={zone.name}
                          className="zone-card__thumb"
                        />
                        <div>
                          <div className="zone-card__title">
                            {idx + 1}. {zone.name}
                          </div>
                          <div className="zone-card__sub">
                            {count} {count === 1 ? 'design' : 'designs'} matched
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* STEP 3: MATCHING FURNITURE RESULTS */}
          {selectedRoom && (
            <div ref={resultsRef} style={{ scrollMarginTop: 96 }}>
              <div className="finder-results-head">
                <div>
                  <div className="eyebrow">
                    <span className="eyebrow__line" />
                    <span>
                      {selectedZone
                        ? `${selectedRoom.name} → ${selectedZone.name}`
                        : `All ${selectedRoom.name} Furniture`}
                    </span>
                  </div>
                  <h2>
                    {selectedZone
                      ? `Suitable Furniture for ${selectedZone.name}`
                      : `Furniture Designed for Your ${selectedRoom.name}`}
                  </h2>
                  {selectedZone?.description && (
                    <p style={{ color: 'var(--muted)', maxWidth: 640 }}>
                      {selectedZone.description}
                    </p>
                  )}
                  {selectedZone && selectedZone.suggested_furniture_types.length > 0 && (
                    <div className="chip-list" style={{ marginTop: 12 }}>
                      {selectedZone.suggested_furniture_types.map((t) => (
                        <span className="badge badge--brass" key={t}>
                          {t}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                  <Link to={customEnquiryUrl} className="btn btn--walnut">
                    Request Custom Furniture <ArrowRight size={15} />
                  </Link>
                  <a
                    href={buildWhatsAppUrl(settings.whatsapp_number, quickWaMsg)}
                    target="_blank"
                    rel="noreferrer"
                    className="btn btn--wa"
                  >
                    <WhatsAppIcon size={15} /> Ask on WhatsApp
                  </a>
                </div>
              </div>

              {loading ? (
                <div className="state-panel">
                  <p>Finding furniture matched to this space…</p>
                </div>
              ) : matchingProducts.length > 0 ? (
                <div className="lookbook-grid">
                  {matchingProducts.map((product) => (
                    <ProductCard
                      key={product.id}
                      product={product}
                      contextQuery={
                        selectedZone
                          ? `?room=${selectedRoom.slug}&zone=${selectedZone.slug}`
                          : `?room=${selectedRoom.slug}`
                      }
                    />
                  ))}
                </div>
              ) : (
                <div className="state-panel">
                  <h3>Made-to-Measure for This Corner</h3>
                  <p>
                    No fixed catalogue piece is tagged specifically for{' '}
                    <strong>
                      {selectedRoom.name}
                      {selectedZone ? ` → ${selectedZone.name}` : ''}
                    </strong>{' '}
                    yet — and corners like this are where custom woodworking shines. Share your wall
                    measurements and we will design a piece that fits cleanly.
                  </p>
                  <Link to={customEnquiryUrl} className="btn btn--walnut">
                    Request Custom Dimensions for {selectedZone?.name || selectedRoom.name}
                  </Link>
                </div>
              )}
            </div>
          )}
        </div>
      </section>
    </>
  );
}
