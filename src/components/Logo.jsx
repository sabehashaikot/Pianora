import { Image } from '@/components/ui/image';

// The official Pianora logo (piano icon + wordmark on a dark purple field).
// The white background has been removed — the area outside the rounded-square logo
// is fully transparent, so it sits naturally on any app background without a box.
// Rendered with fittingType="fit" + the native aspect ratio so the full design
// is always shown without stretching, cropping, or letterboxing.
export const LOGO_URL =
  'https://media.base44.com/images/public/6a67da2b5917d03bdc3b5fa8/6def03ed2_generated_image.png';

// Native pixel dimensions — lock the aspect ratio so width always follows height.
const LOGO_W = 450;
const LOGO_H = 419;

// Height-based sizes — width is derived from the logo's native aspect ratio.
const HEIGHTS = {
  sm: 'h-9',    // 36px  — header / top bar
  md: 'h-16',   // 64px  — auth cards
  lg: 'h-24',   // 96px
  xl: 'h-36',   // 144px — welcome / onboarding hero
};

export default function Logo({ size = 'md', className = '' }) {
  return (
    <Image
      src={LOGO_URL}
      alt="Pianora"
      fittingType="fit"
      originWidth={LOGO_W}
      originHeight={LOGO_H}
      className={`${HEIGHTS[size] || HEIGHTS.md} w-auto ${className}`}
    />
  );
}