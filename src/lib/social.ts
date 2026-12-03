/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  InstagramIcon,
  YouTubeIcon,
  XIcon,
  LinkedInIcon,
  TikTokIcon,
} from '@/components/icons/SocialIcons';

export interface SocialChannel {
  key: 'social_instagram' | 'social_tiktok' | 'social_youtube' | 'social_twitter' | 'social_linkedin';
  name: string;
  handle: string;
  defaultUrl: string;
  Icon: typeof InstagramIcon;
  hoverBadgeClass: string;
  hoverFooterClass: string;
}

export const CORE_SOCIAL_CHANNELS: SocialChannel[] = [
  {
    key: 'social_instagram',
    name: 'Instagram',
    handle: '@7evenhomes',
    defaultUrl: 'https://instagram.com/7evenhomes',
    Icon: InstagramIcon,
    hoverBadgeClass: 'group-hover:bg-[#E4405F] group-hover:text-white',
    hoverFooterClass: 'hover:bg-[#E4405F] hover:border-[#E4405F]',
  },
  {
    key: 'social_tiktok',
    name: 'TikTok',
    handle: '@7evenhomes',
    defaultUrl: 'https://tiktok.com/@7evenhomes',
    Icon: TikTokIcon,
    hoverBadgeClass: 'group-hover:bg-[#0A0A0A] group-hover:text-white',
    hoverFooterClass: 'hover:bg-[#0A0A0A] hover:border-[#0A0A0A]',
  },
  {
    key: 'social_youtube',
    name: 'YouTube',
    handle: 'Property Tours',
    defaultUrl: 'https://youtube.com/@7evenhomes',
    Icon: YouTubeIcon,
    hoverBadgeClass: 'group-hover:bg-[#FF0000] group-hover:text-white',
    hoverFooterClass: 'hover:bg-[#FF0000] hover:border-[#FF0000]',
  },
  {
    key: 'social_twitter',
    name: 'X (Twitter)',
    handle: '@7even_homes',
    defaultUrl: 'https://x.com/7even_homes',
    Icon: XIcon,
    hoverBadgeClass: 'group-hover:bg-[#0A0A0A] group-hover:text-white',
    hoverFooterClass: 'hover:bg-[#0A0A0A] hover:border-[#0A0A0A]',
  },
  {
    key: 'social_linkedin',
    name: 'LinkedIn',
    handle: '7even Homes',
    defaultUrl: 'https://linkedin.com/company/7evenhomes',
    Icon: LinkedInIcon,
    hoverBadgeClass: 'group-hover:bg-[#0077B5] group-hover:text-white',
    hoverFooterClass: 'hover:bg-[#0077B5] hover:border-[#0077B5]',
  },
];

export const OPTIONAL_SOCIAL_CHANNELS: Array<{
  key: string;
  name: string;
  Icon: typeof TikTokIcon;
  hoverFooterClass: string;
}> = [];

export function resolveSocialUrl(raw: string | undefined, fallback: string): string {
  const trimmed = (raw || '').trim();
  if (!trimmed) return fallback;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}
