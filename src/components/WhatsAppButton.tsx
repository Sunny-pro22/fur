import WhatsAppIcon from './WhatsAppIcon';
import { useSite } from '../context/SiteContext';
import { buildWhatsAppUrl } from '../utils/format';

export default function WhatsAppButton() {
  const { settings } = useSite();
  const href = buildWhatsAppUrl(
    settings.whatsapp_number,
    `Hello ${settings.business_name}, I would like to discuss furniture for my space.`
  );

  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className="wa-float"
      aria-label="WhatsApp KJL Furniture"
    >
      <WhatsAppIcon size={22} />
      <span className="wa-float__label">WhatsApp Us</span>
    </a>
  );
}
