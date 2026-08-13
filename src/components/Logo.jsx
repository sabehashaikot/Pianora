import { Image } from '@/components/ui/image';

// The official Pianora logo (piano icon + wordmark on a dark purple field).
// The original image has a white background outside the rounded-square logo. We clip
// that white area away with a CSS border-radius + overflow:hidden that matches the
// logo's native squircle shape, so only the rounded-square logo is visible — no
// white box, no redesign. The logo itself is completely unchanged.
export const LOGO_URL =
  'https://media.base44.com/images/public/6a67da2b5917d03bdc3b5fa8/325fdb9b0_image.png';

// Native pixel dimensions — lock the aspect ratio so width always follows height.
const LOGO_W = 450;
const LOGO_H = 419;

// Height-based sizes — width is derived from the logo's native aspect ratio.
const HEIGHTS = {
  sm: 'h-9',    // 36px  — header / top bar
  'sm-md': 'h-28', // 112px — header (medium)
  md: 'h-16',   // 64px  — auth cards
  lg: 'h-24',   // 96px
  xl: 'h-36',   // 144px — welcome / onboarding hero
  '2xl': 'h-40', // 160px — auth screens
  '3xl': 'h-48', // 192px — auth screens (float mode)
};

export default function Logo({ size = 'md', float = false, className = '' }) {
  return (
    <Image
      src={LOGO_URL}
      alt="Pianora"
      fittingType="fit"
      originWidth={LOGO_W}
      originHeight={LOGO_H}
      className={`${HEIGHTS[size] || HEIGHTS.md} w-auto logo-crop ${className}`}
      style={{ overflow: 'hidden', borderRadius: float ? '20%' : '24%' }}
    />
  );
}