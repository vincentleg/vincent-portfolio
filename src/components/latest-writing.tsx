import Link from 'next/link';
import { latestArticles } from '@/lib/latest';
import { formatDate, notebookUrl } from '@/lib/notebook';
import { Out } from './out';
export async function LatestWriting() {
  const latest = await latestArticles(3);
  return <section className="writing band" aria-labelledby="writing-title"><div className="writing-head"><h2 id="writing-title" data-lines>From the notebook</h2><p data-rise>I write about AI, the machines behind it and the people building both.</p><p className="writing-ways"><Out href={notebookUrl}>Visit the publication</Out><Link className="quiet-link" href="/work/notebook-from-the-valley">Its story</Link></p></div>
    <ol className="writing-list">{latest.map(a => <li key={a.href} data-rise><a href={a.href} target="_blank" rel="noopener noreferrer"><time dateTime={a.date}>{formatDate(a.date)}</time><span className="writing-title">{a.title}</span><span className="writing-excerpt">{a.excerpt}</span><span className="sr-only"> (opens in a new tab)</span></a></li>)}</ol></section>;
}
