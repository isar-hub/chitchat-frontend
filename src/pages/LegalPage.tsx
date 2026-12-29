import { useEffect, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { cn } from '@/lib/utils';
import privacyText from '@/content/legal/privacy.txt?raw';
import termsText from '@/content/legal/terms.txt?raw';
import refundText from '@/content/legal/refund.txt?raw';

// The policy texts are kept verbatim as plain text (as supplied by the client) and
// rendered by the small parser below, so updating a policy only means editing a .txt file.

export type LegalDoc = 'privacy' | 'terms' | 'refund';

const DOCS: Record<LegalDoc, { text: string; label: string; path: string }> = {
  privacy: { text: privacyText, label: 'Privacy Policy', path: '/privacy' },
  terms: { text: termsText, label: 'Terms of Service', path: '/terms' },
  refund: { text: refundText, label: 'Refund Policy', path: '/refund' },
};

const UNNUMBERED_HEADINGS = new Set(['DEFINITIONS', 'UNDERSTANDING YAPSHAP', 'CONTACT US']);

type Block =
  | { kind: 'h2' | 'h3' | 'p'; text: string }
  | { kind: 'ul'; items: string[] };

/** Turns the policy's plain-text layout into headings, paragraphs and bullet lists. */
function parse(text: string): { title: string; meta: string[]; blocks: Block[] } {
  const lines = text.split(/\r?\n/).map(line => line.trim()).filter(Boolean);
  const [title = '', ...rest] = lines;
  const meta: string[] = [];
  const blocks: Block[] = [];

  for (const line of rest) {
    if (/^(Last Updated|Effective Date):/.test(line)) { meta.push(line); continue; }
    if (line.startsWith('* ')) {
      const last = blocks[blocks.length - 1];
      if (last?.kind === 'ul') last.items.push(line.slice(2));
      else blocks.push({ kind: 'ul', items: [line.slice(2)] });
      continue;
    }
    // "1. WHO WE ARE", "1. Eligible Refund Requests", plus the doc's few unnumbered section titles.
    // (Other all-caps lines, like "YAPSHAP SUPPORT", are plain text in the doc, so they stay paragraphs.)
    if (/^\d+\. .*[^.:]$/.test(line) || UNNUMBERED_HEADINGS.has(line)) { blocks.push({ kind: 'h2', text: line }); continue; }
    // "2.1. Account and Session Information" (numbered clauses that end in "." or ":" stay paragraphs)
    if (/^\d+\.\d+\. .*[^.:]$/.test(line)) { blocks.push({ kind: 'h3', text: line }); continue; }
    blocks.push({ kind: 'p', text: line });
  }
  return { title, meta, blocks };
}

/** "6. Contact Us" / "CONTACT US" → "contact-us", so sections can be linked to. */
const slug = (heading: string) => heading.replace(/^\d+\.\s*/, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/** Bolds a short "Label:" prefix and highlights "[Insert …]" placeholders. */
function rich(text: string): ReactNode {
  const label = text.match(/^([^.:]{1,45}):\s+(.+)$/);
  const body = label ? label[2] : text;
  const parts = body.split(/(\[Insert [^\]]+\])/g).map((part, i) =>
    part.startsWith('[Insert ')
      ? <mark key={i} className="rounded bg-amber-400/20 px-1 text-amber-200">{part}</mark>
      : part,
  );
  return label ? <><strong className="font-semibold text-white">{label[1]}:</strong> {parts}</> : parts;
}

export default function LegalPage({ doc }: { doc: LegalDoc }) {
  const { title, meta, blocks } = parse(DOCS[doc].text);

  useEffect(() => {
    document.title = `${DOCS[doc].label} – YapShap`;
    return () => { document.title = 'YapShap'; };
  }, [doc]);

  return (
    <div className="h-dvh overflow-y-auto bg-[#38102a] text-white">
      <header className="sticky top-0 z-10 border-b border-white/10 bg-[#38102a]/95 backdrop-blur">
        <div className="mx-auto flex max-w-3xl items-center gap-3 px-4 py-3 sm:px-6">
          <Link to="/" className="flex items-center gap-1.5 text-xs font-semibold text-white/65 hover:text-white">
            <ArrowLeft size={14} /> YapShap
          </Link>
          <nav className="ml-auto flex gap-1 overflow-x-auto text-xs [scrollbar-width:none]">
            {(Object.keys(DOCS) as LegalDoc[]).map(key => (
              <Link
                key={key}
                to={DOCS[key].path}
                className={cn('whitespace-nowrap rounded-full px-3 py-1.5 transition-colors', key === doc ? 'bg-[#df3f82] font-semibold' : 'text-white/65 hover:bg-white/10 hover:text-white')}
              >
                {DOCS[key].label}
              </Link>
            ))}
            <a href="#contact-us" className="whitespace-nowrap rounded-full px-3 py-1.5 text-white/65 transition-colors hover:bg-white/10 hover:text-white">Contact</a>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 pb-16 pt-8 sm:px-6">
        <h1 className="text-2xl font-black tracking-tight sm:text-3xl">{title}</h1>
        {meta.length > 0 && <p className="mt-2 text-xs text-white/50">{meta.map((m, i) => <span key={i} className="mr-4 inline-block">{rich(m)}</span>)}</p>}

        <div className="mt-6 space-y-3 text-sm leading-relaxed text-white/80">
          {blocks.map((block, i) => {
            switch (block.kind) {
              case 'h2': return <h2 key={i} id={slug(block.text)} className="!mt-9 scroll-mt-20 text-base font-bold uppercase tracking-wide text-[#f26ca5]">{block.text}</h2>;
              case 'h3': return <h3 key={i} className="!mt-5 font-semibold text-white">{block.text}</h3>;
              case 'ul': return <ul key={i} className="list-disc space-y-1 pl-5 marker:text-[#df3f82]">{block.items.map((item, j) => <li key={j}>{rich(item)}</li>)}</ul>;
              default: return <p key={i}>{rich(block.text)}</p>;
            }
          })}
        </div>
      </main>
    </div>
  );
}
