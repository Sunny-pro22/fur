import type { SocialMediaLink } from '../types/database';
import { getSocialPlatformLabel, getVisibleSocialLinks } from '../utils/social';
import SocialIcon from './SocialIcons';

export type SocialBarVariant =
  | 'footer'
  | 'header'
  | 'contact'
  | 'drawer'
  | 'preview-dark'
  | 'preview-light';

interface SocialLinksBarProps {
  links: SocialMediaLink[];
  variant?: SocialBarVariant;
  showHandles?: boolean;
  ariaLabel?: string;
}

export default function SocialLinksBar({
  links,
  variant = 'footer',
  showHandles = false,
  ariaLabel = 'KJL Furniture social media profiles',
}: SocialLinksBarProps) {
  const visible = getVisibleSocialLinks(links);
  if (visible.length === 0) return null;

  const iconSize = variant === 'header' ? 13 : 17;

  return (
    <div className={`social-bar social-bar--${variant}`} role="navigation" aria-label={ariaLabel}>
      {visible.map((item) => {
        const label = getSocialPlatformLabel(item.platform);
        const accessibleName = item.username
          ? `${label} (${item.username})`
          : `${label} profile`;

        return (
          <a
            key={item.platform}
            href={item.profile_url!}
            target="_blank"
            rel="noopener noreferrer"
            className="social-bar__link"
            aria-label={accessibleName}
            title={accessibleName}
            data-platform={item.platform}
          >
            <SocialIcon platform={item.platform} size={iconSize} />
            {showHandles && (
              <span className="social-bar__text">
                <strong>{label}</strong>
                {item.username && <small>{item.username}</small>}
              </span>
            )}
          </a>
        );
      })}
    </div>
  );
}
