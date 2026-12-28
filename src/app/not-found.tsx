import { Words } from '@/components/type';
import Link from 'next/link';
export default function NotFound() { return <section className="inner"><header className="inner-hero"><h1><Words>Uncharted territory.</Words></h1><p>404. This page is not part of the universe yet.</p><Link href="/work" className="enter"><span>Return to the projects</span></Link></header></section>; }
