import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Compass } from 'lucide-react';
import { useSite } from '../context/SiteContext';
import { useProducts } from '../hooks/useCatalog';
import PageMeta from '../components/PageMeta';
import ProductCard from '../components/ProductCard';

export default function RoomPage() {
  const { roomSlug } = useParams<{ roomSlug: string }>();
  const { rooms, settings } = useSite();
  const { products, loading } = useProducts(false);
  const [selectedZoneId, setSelectedZoneId] = useState<string>('all');

  const room = useMemo(
    () => rooms.find((r) => r.slug === roomSlug) ?? null,
    [rooms, roomSlug]
  );

  const roomProducts = useMemo(() => {
    if (!room) return [];
    return products.filter((p) => {
      const inRoom =
        p.room_ids.includes(room.id) ||
        p.primary_room_id === room.id ||
        p.category.toLowerCase() === room.name.toLowerCase();
      if (!inRoom) return false;
      if (selectedZoneId !== 'all') {
        return p.zone_ids.includes(selectedZoneId);
      }
      return true;
    });
  }, [products, room, selectedZoneId]);

  if (!room) {
    return (
      <section className="section">
        <div className="container">
          <div className="state-panel">
            <h2>Room Category Not Found</h2>
            <p>Explore all rooms in our furniture catalogue or try the Room &amp; Corner Finder.</p>
            <div style={{ display: 'flex', justifyContent: 'center', gap: 12 }}>
              <Link to="/furniture" className="btn btn--walnut">
                Furniture Catalogue
              </Link>
              <Link to="/room-finder" className="btn btn--outline">
                Room &amp; Corner Finder
              </Link>
            </div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <>
      <PageMeta
        title={`${room.name} Furniture — ${settings.business_name}`}
        description={
          room.short_description ||
          `Explore handcrafted ${room.name} furniture designed around your space.`
        }
      />

      <section className="page-banner">
        <div className="container">
          <div className="eyebrow">
            <span className="eyebrow__line" />
            <span>Room Collection</span>
          </div>
          <h1>
            {room.name} <em>Furniture</em>
          </h1>
          <p>{room.short_description}</p>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginTop: 22 }}>
            {room.zones.length > 0 && (
              <Link to={`/room-finder?room=${room.slug}`} className="btn btn--walnut">
                <Compass size={16} /> Explore {room.name} Corners in 2D Finder
              </Link>
            )}
            <Link to={`/custom-enquiry?room=${room.id}`} className="btn btn--outline">
              Request Custom {room.name} Design
            </Link>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          {room.zones.length > 0 && (
            <div style={{ marginBottom: 28 }}>
              <p
                style={{
                  fontSize: '0.78rem',
                  fontWeight: 600,
                  letterSpacing: '0.14em',
                  textTransform: 'uppercase',
                  color: 'var(--muted)',
                  marginBottom: 10,
                }}
              >
                Filter by Wall or Corner Area
              </p>
              <div className="filter-pills">
                <button
                  type="button"
                  className={`pill ${selectedZoneId === 'all' ? 'is-active' : ''}`}
                  onClick={() => setSelectedZoneId('all')}
                >
                  All {room.name} Areas
                </button>
                {room.zones.map((z) => (
                  <button
                    key={z.id}
                    type="button"
                    className={`pill ${selectedZoneId === z.id ? 'is-active' : ''}`}
                    onClick={() => setSelectedZoneId(z.id)}
                  >
                    {z.name}
                  </button>
                ))}
              </div>
            </div>
          )}

          {loading ? (
            <div className="state-panel">
              <p>Loading {room.name} furniture…</p>
            </div>
          ) : roomProducts.length === 0 ? (
            <div className="state-panel">
              <h3>Custom Furniture for {room.name}</h3>
              <p>
                We craft bespoke {room.name.toLowerCase()} pieces sized to your exact room
                dimensions. Share your measurements or upload a reference photo.
              </p>
              <Link to={`/custom-enquiry?room=${room.id}`} className="btn btn--walnut">
                Request a Custom {room.name} Piece
              </Link>
            </div>
          ) : (
            <div className="lookbook-grid">
              {roomProducts.map((p) => (
                <ProductCard
                  key={p.id}
                  product={p}
                  contextQuery={
                    selectedZoneId !== 'all'
                      ? `?room=${room.slug}&zone=${
                          room.zones.find((z) => z.id === selectedZoneId)?.slug ?? ''
                        }`
                      : `?room=${room.slug}`
                  }
                />
              ))}
            </div>
          )}
        </div>
      </section>
    </>
  );
}
