import type { MetadataRoute } from 'next';
import { projects, siteOrigin } from '@/lib/projects';
/** Date of the last editorial change. Update it with the content, not with each deployment. */
const revised = new Date('2027-01-01');
/** /profile is left out on purpose: it is noindex, so that the homepage is the reference for the name. */
export default function sitemap(): MetadataRoute.Sitemap { return ['', '/about', '/work', '/odyssey', ...projects.map(p => `/work/${p.slug}`)].map(path => ({ url: `${siteOrigin}${path}`, lastModified: revised })); }
