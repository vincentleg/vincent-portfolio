import Image from 'next/image';
import { stillOf } from '@/universe/stills';
export function WorldStill({ slug, sizes, className = '' }: { slug: string; sizes: string; className?: string }) {
  const still = stillOf(slug);
  return <span className={`world-still ${className}`} aria-hidden="true">{still ? <Image src={still} alt="" width={720} height={720} sizes={sizes}/> : <i/>}</span>;
}
