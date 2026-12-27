import { socialPicture } from '@/lib/social-picture';
export const alt = 'Portrait of Vincent Leguide, entrepreneur and technology professional.';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/jpeg';
export default function Image() { return socialPicture('about', 'Vincent Leguide', 'From data centers to Silicon Valley, and now CORE'); }
