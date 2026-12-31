import { socialPicture } from '@/lib/social-picture';
export const alt = 'The Odyssey, a spacecraft beside a blue world. Vincent Leguide: AI infrastructure, international business development, entrepreneurship.';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/jpeg';
export default function Image() { return socialPicture('home', 'Vincent Leguide', 'AI infrastructure, international business development, entrepreneurship'); }
