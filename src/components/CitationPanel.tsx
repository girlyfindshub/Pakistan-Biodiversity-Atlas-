import { Check, Copy } from 'lucide-react';
import { useState } from 'react';
import type { CitationFormats } from '../utils/exportAndCitation';

interface CitationPanelProps {
  citations: CitationFormats;
  heading?: string;
}

type FormatKey = 'apa' | 'bibtex' | 'plain';

export function CitationPanel({ citations, heading = 'Cite this record' }: CitationPanelProps) {
  const [format, setFormat] = useState<FormatKey>('apa');
  const [copied, setCopied] = useState(false);

  const activeText = citations[format];

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(activeText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback for restricted clipboard contexts
      const ta = document.createElement('textarea');
      ta.value = activeText;
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand('copy');
        setCopied(true);
        window.setTimeout(() => setCopied(false), 1800);
      } catch {
        // silent fallback
      }
      document.body.removeChild(ta);
    }
  };

  return (
    <div className="p-5 border border-[#dfd9cd] dark:border-[#2a332d] bg-[#faf9f6] dark:bg-[#151b18]">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#e6e0d5] dark:border-[#242d27]">
        <h3 className="text-xs font-semibold text-[#1c201d] dark:text-[#ecebe5]">
          {heading}
        </h3>
        <div
          role="tablist"
          aria-label="Citation format"
          className="inline-flex p-0.5 bg-[#ece7dc] dark:bg-[#1e2621] border border-[#d9d1c2] dark:border-[#2c3630]"
        >
          {([
            ['apa', 'APA 7'],
            ['bibtex', 'BibTeX'],
            ['plain', 'Plain'],
          ] as Array<[FormatKey, string]>).map(([key, label]) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={format === key}
              onClick={() => setFormat(key)}
              className={`px-2.5 py-1 text-[11px] font-medium cursor-pointer transition-colors whitespace-nowrap ${
                format === key
                  ? 'bg-white dark:bg-[#274d3b] text-[#173326] dark:text-white'
                  : 'text-[#555c57] dark:text-[#9ea7a1] hover:text-[#1c201d]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <pre
        className={`mt-3 text-xs leading-relaxed whitespace-pre-wrap break-words text-[#2d342f] dark:text-[#cfd5d1] ${
          format === 'bibtex' ? 'font-mono text-[11px]' : 'font-sans'
        }`}
      >
        {activeText}
      </pre>

      <button
        type="button"
        onClick={handleCopy}
        className="mt-3.5 inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-[#cec6b7] dark:border-[#344038] bg-white dark:bg-[#1b221e] text-[#1c201d] dark:text-[#ebeae4] hover:border-[#173326] dark:hover:border-[#8eb89f] cursor-pointer transition-colors"
      >
        {copied ? (
          <>
            <Check className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" aria-hidden="true" />
            <span>Citation copied</span>
          </>
        ) : (
          <>
            <Copy className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Copy citation</span>
          </>
        )}
      </button>
    </div>
  );
}
