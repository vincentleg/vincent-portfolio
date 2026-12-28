import type { MetadataRoute } from 'next';
import { projects, siteOrigin } from '@/lib/projects';
/** Date of the last editorial change. Update it with the content, not with each deployment. */
const revised = new Date('2026-12-28');
export default function sitemap(): MetadataRoute.Sitemap { return ['', '/profile', '/about', '/work', ...projects.map(p => `/work/${p.slug}`)].map(path => ({ url: `${siteOrigin}${path}`, lastModified: revised })); }
