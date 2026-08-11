import { Image } from '@/components/ui/image';

// The official Pianora logo (piano icon + wordmark on a dark purple field).
// Rendered with fittingType="fit" so the full design is always shown without
// cropping, and a square box so it reads as a clean badge at any size.
export const LOGO_URL =
  'https://media.base44.com/images/public/6a67da2b5917d03bdc3b5fa8/b6449fad3_image.png';

const SIZES = {
  sm: 'h-9 w-9 rounded-lg',
  md: 'h-16 w-16 rounded-xl',
  lg: 'h-24 w-24 rounded-2xl',
};

export default function Logo({ size = 'md', className = '' }) {
  return (
    <Image
      src={LOGO_URL}
      alt="Pianora"
      fittingType="fit"
      className={`${SIZES[size] || SIZES.md} ${className}`}
    />
  );
}