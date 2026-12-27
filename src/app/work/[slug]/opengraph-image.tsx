import { projectBySlug, projects } from '@/lib/projects';
import { socialPicture } from '@/lib/social-picture';
export const alt = 'A project by Vincent Leguide, shown as its world';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/jpeg';
export function generateStaticParams() { return projects.map(p => ({ slug: p.slug })); }
export default async function Image({ params }: { params: Promise<{ slug: string }> }) { const { slug } = await params, p = projectBySlug(slug); return socialPicture(slug, p?.name ?? 'Selected work', p?.hook ?? ''); }
