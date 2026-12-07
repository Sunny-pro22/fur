import { useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useSite } from '../context/SiteContext';
import { useProducts, useProjects } from '../hooks/useCatalog';
import { buildWhatsAppUrl } from '../utils/format';
import PageMeta from '../components/PageMeta';
import EnquiryForm from '../components/EnquiryForm';
import WhatsAppIcon from '../components/WhatsAppIcon';

export default function CustomEnquiryPage() {
  const { rooms, settings } = useSite();
  const { products } = useProducts(false);
  const { projects } = useProjects(false);
  const [searchParams] = useSearchParams();

  const roomParam = searchParams.get('room') || '';
  const zoneParam = searchParams.get('zone') || '';
  const productParam = searchParams.get('product') || '';
  const productNameParam = searchParams.get('productName') || '';
  const projectParam = searchParams.get('project') || '';
  const projectNameParam = searchParams.get('projectName') || '';

  const resolvedRoom = useMemo(
    () => rooms.find((r) => r.id === roomParam || r.slug === roomParam) ?? null,
    [rooms, roomParam]
  );

  const resolvedZone = useMemo(() => {
    if (!resolvedRoom || !zoneParam) return null;
    return (
      resolvedRoom.zones.find((z) => z.id === zoneParam || z.slug === zoneParam) ?? null
    );
  }, [resolvedRoom, zoneParam]);

  const resolvedProduct = useMemo(
    () => products.find((p) => p.id === productParam || p.slug === productParam) ?? null,
    [products, productParam]
  );

  const resolvedProject = useMemo(
    () => projects.find((p) => p.id === projectParam || p.slug === projectParam) ?? null,
    [projects, projectParam]
  );

  return (
    <>
      <PageMeta
        title={`Custom Furniture Enquiry — ${settings.business_name}`}
        description="Submit room measurements, corner layout, timber finish preferences, and reference photographs for custom-crafted furniture."
      />

      <section className="page-banner">
        <div className="container">
          <div className="eyebrow">
            <span className="eyebrow__line" />
            <span>Made for Your Space</span>
          </div>
          <h1>
            Custom Furniture <em>Enquiry</em>
          </h1>
          <p>
            Share your selected room, corner or wall area, approximate dimensions, and material
            preferences. Your enquiry saves directly for our workshop team and prepares a WhatsApp
            summary.
          </p>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="split-layout">
            <div className="info-stack">
              <div className="info-box">
                <h3>How Custom Sizing Works</h3>
                <p style={{ color: 'var(--muted)', fontSize: '0.92rem' }}>
                  Tell us which room and corner you are furnishing. Approximate wall widths and
                  heights are completely fine to start—our craftspeople verify clearances and
                  finishes with you before work begins.
                </p>
              </div>

              <div className="info-box">
                <h3>Want to Pick a Corner Visually?</h3>
                <p style={{ color: 'var(--muted)', fontSize: '0.92rem', marginBottom: 14 }}>
                  Use the interactive Room &amp; Corner Finder to select the exact wall or empty
                  corner first.
                </p>
                <Link to="/room-finder" className="btn btn--outline btn--sm">
                  Open Room &amp; Corner Finder
                </Link>
              </div>

              <div className="info-box">
                <h3>Direct WhatsApp Desk</h3>
                <p style={{ color: 'var(--muted)', fontSize: '0.92rem', marginBottom: 14 }}>
                  Prefer sending floor plans or room photos directly?
                </p>
                <a
                  href={buildWhatsAppUrl(
                    settings.whatsapp_number,
                    `Hello ${settings.business_name}, I would like to discuss a custom furniture requirement.`
                  )}
                  target="_blank"
                  rel="noreferrer"
                  className="btn btn--wa btn--sm"
                >
                  <WhatsAppIcon size={15} /> Message Workshop on WhatsApp
                </a>
              </div>
            </div>

            <EnquiryForm
              mode="custom"
              initialRoomId={resolvedRoom?.id ?? ''}
              initialZoneId={resolvedZone?.id ?? ''}
              initialProductId={resolvedProduct?.id ?? ''}
              initialProductName={resolvedProduct?.name ?? productNameParam}
              initialProjectId={resolvedProject?.id ?? (projectParam || '')}
              initialProjectName={resolvedProject?.title ?? projectNameParam}
              products={products}
            />
          </div>
        </div>
      </section>
    </>
  );
}
