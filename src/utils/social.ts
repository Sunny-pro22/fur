import type { SocialMediaLink, SocialPlatform } from '../types/database';

export interface SocialPlatformMeta {
  platform: SocialPlatform;
  label: string;
  handlePlaceholder: string;
  urlPlaceholder: string;
  defaultOrder: number;
}

export const SOCIAL_PLATFORM_META: SocialPlatformMeta[] = [
  {
    platform: 'instagram',
    label: 'Instagram',
    handlePlaceholder: '@yourhandle',
    urlPlaceholder: 'https://www.instagram.com/...',
    defaultOrder: 1,
  },
  {
    platform: 'facebook',
    label: 'Facebook',
    handlePlaceholder: 'Page or business name',
    urlPlaceholder: 'https://www.facebook.com/...',
    defaultOrder: 2,
  },
  {
    platform: 'pinterest',
    label: 'Pinterest',
    handlePlaceholder: 'Profile handle',
    urlPlaceholder: 'https://pin.it/... or https://www.pinterest.com/...',
    defaultOrder: 3,
  },
  {
    platform: 'linkedin',
    label: 'LinkedIn',
    handlePlaceholder: 'Company or profile name',
    urlPlaceholder: 'https://www.linkedin.com/...',
    defaultOrder: 4,
  },
  {
    platform: 'x',
    label: 'X (Twitter)',
    handlePlaceholder: '@handle',
    urlPlaceholder: 'https://x.com/...',
    defaultOrder: 5,
  },
  {
    platform: 'youtube',
    label: 'YouTube',
    handlePlaceholder: '@channel',
    urlPlaceholder: 'https://www.youtube.com/...',
    defaultOrder: 6,
  },
];

const META_BY_PLATFORM = new Map<SocialPlatform, SocialPlatformMeta>(
  SOCIAL_PLATFORM_META.map((item) => [item.platform, item])
);

export function getSocialPlatformLabel(platform: SocialPlatform): string {
  return META_BY_PLATFORM.get(platform)?.label ?? platform;
}

export function isValidSocialUrl(raw: string | null | undefined): boolean {
  if (!raw) return false;
  const trimmed = raw.trim();
  if (!trimmed || /\s/.test(trimmed)) return false;
  try {
    const parsed = new URL(trimmed);
    return (parsed.protocol === 'http:' || parsed.protocol === 'https:') && Boolean(parsed.hostname);
  } catch {
    return false;
  }
}

export function getVisibleSocialLinks(links: SocialMediaLink[]): SocialMediaLink[] {
  return [...links]
    .filter((item) => item.is_active && isValidSocialUrl(item.profile_url))
    .sort((a, b) => (a.display_order ?? 0) - (b.display_order ?? 0));
}

export function mergeSocialPlatforms(rows: SocialMediaLink[]): SocialMediaLink[] {
  const byPlatform = new Map<SocialPlatform, SocialMediaLink>(
    rows.map((r) => [r.platform, r])
  );

  return SOCIAL_PLATFORM_META.map((meta) => {
    const existing = byPlatform.get(meta.platform);
    return (
      existing ?? {
        platform: meta.platform,
        username: '',
        profile_url: '',
        is_active: false,
        display_order: meta.defaultOrder,
      }
    );
  }).sort((a, b) => (a.display_order ?? 99) - (b.display_order ?? 99));
}
