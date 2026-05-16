import { useRef, useState, DragEvent } from 'react';
import JSZip from 'jszip';
import { DiscordExport } from '../types/discord';
import icon from '../assets/icon.png';

interface Props {
  onLoad: (exports: DiscordExport[]) => void;
  analyzing: boolean;
}

interface ParsedFile {
  name: string;
  year: string;
  messageCount: number;
  data: DiscordExport;
}

interface Progress {
  pct: number;
  label: string;
}

function detectYear(data: DiscordExport): string {
  if (!data.messages.length) return '?';
  return new Date(data.messages[0].timestamp).getFullYear().toString();
}

function ProgressBar({ pct, label }: Progress) {
  return (
    <div className="w-full max-w-lg">
      <p className="text-gray-400 text-sm mb-2">{label}</p>
      <div className="h-2 bg-gray-700 rounded-full overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-150"
          style={{ width: `${Math.min(pct, 100)}%`, backgroundColor: '#6366f1' }}
        />
      </div>
    </div>
  );
}

export default function FileUpload({ onLoad, analyzing }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState('');
  const [parsed, setParsed] = useState<ParsedFile[]>([]);
  const [progress, setProgress] = useState<Progress | null>(null);

  async function processFiles(files: File[]) {
    setError('');

    const jsonFiles = files.filter(f => f.name.endsWith('.json'));
    const zipFiles  = files.filter(f => f.name.endsWith('.zip'));

    if (!jsonFiles.length && !zipFiles.length) {
      setError('Please upload .json files or a .zip of JSON exports.');
      return;
    }

    const results: ParsedFile[] = [];

    // --- JSON files ---
    for (let i = 0; i < jsonFiles.length; i++) {
      const file = jsonFiles[i];
      await new Promise<void>((resolve, reject) => {
        const reader = new FileReader();
        reader.onprogress = e => {
          if (e.lengthComputable) {
            const filePct = (e.loaded / e.total) * 100;
            const overallPct = ((i + filePct / 100) / jsonFiles.length) * 100;
            setProgress({ pct: overallPct, label: `Reading ${file.name}…` });
          }
        };
        reader.onload = e => {
          try {
            const data = JSON.parse(e.target?.result as string) as DiscordExport;
            results.push({ name: file.name, year: detectYear(data), messageCount: data.messages.length, data });
          } catch {
            setError(`Could not parse ${file.name}.`);
          }
          setProgress({ pct: ((i + 1) / jsonFiles.length) * 100, label: `Read ${file.name}` });
          resolve();
        };
        reader.onerror = reject;
        reader.readAsText(file);
      });
    }

    // --- ZIP files ---
    for (const zipFile of zipFiles) {
      setProgress({ pct: 0, label: `Extracting ${zipFile.name}…` });
      const zip = await JSZip.loadAsync(zipFile, {
        onUpdate: (meta: { percent: number }) => setProgress({ pct: meta.percent, label: `Extracting ${zipFile.name}… ${Math.round(meta.percent)}%` }),
      } as Parameters<typeof JSZip.loadAsync>[1]);

      const entries: [string, JSZip.JSZipObject][] = [];
      zip.forEach((path, entry) => {
        if (!entry.dir && path.endsWith('.json') && !path.includes('__MACOSX') && !path.split('/').pop()!.startsWith('._'))
          entries.push([path, entry]);
      });

      for (let i = 0; i < entries.length; i++) {
        const [path, entry] = entries[i];
        setProgress({ pct: (i / entries.length) * 100, label: `Parsing ${path}…` });
        const text = await entry.async('text');
        try {
          const data = JSON.parse(text) as DiscordExport;
          results.push({ name: path.split('/').pop() ?? path, year: detectYear(data), messageCount: data.messages.length, data });
        } catch {
          setError(`Could not parse ${path} inside zip.`);
        }
      }
      setProgress({ pct: 100, label: `Extracted ${zipFile.name}` });
    }

    setProgress(null);

    if (results.length) {
      results.sort((a, b) => a.year.localeCompare(b.year));
      setParsed(prev => {
        const existing = new Set(prev.map(p => p.name));
        return [...prev, ...results.filter(r => !existing.has(r.name))].sort((a, b) => a.year.localeCompare(b.year));
      });
    }
  }

  function onDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setDragging(false);
    processFiles(Array.from(e.dataTransfer.files));
  }

  function removeFile(name: string) {
    setParsed(prev => prev.filter(p => p.name !== name));
  }

  function handleAnalyze() {
    onLoad(parsed.map(p => p.data));
  }

  const totalMessages = parsed.reduce((s, p) => s + p.messageCount, 0);
  const busy = !!progress || analyzing;

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-8">
      <div className="mb-8 text-center">
        <img src={icon} alt="Discord Analyzer" className="w-16 h-16 mx-auto mb-4 rounded-2xl" />
        <h1 className="text-4xl font-bold text-white mb-2">Discord Analyzer</h1>
        <p className="text-gray-400">Upload one or more DiscordChatExporter JSON files, or a ZIP of them.</p>
      </div>

      {/* Drop zone */}
      <div
        className={`w-full max-w-lg border-2 border-dashed rounded-xl p-12 flex flex-col items-center gap-3 transition-colors
          ${busy ? 'border-gray-700 bg-gray-800/20 cursor-not-allowed' :
            dragging ? 'border-indigo-400 bg-indigo-950/30 cursor-copy' :
            'border-gray-600 hover:border-indigo-500 bg-gray-800/40 cursor-pointer'}`}
        onClick={() => !busy && inputRef.current?.click()}
        onDragOver={e => { e.preventDefault(); if (!busy) setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={e => { if (!busy) onDrop(e); }}
      >
        <svg className="w-12 h-12 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
            d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" />
        </svg>
        <p className="text-gray-300 font-medium">Drop JSON or ZIP files here</p>
        <p className="text-gray-500 text-sm">Multiple files supported — click to browse</p>
        <input ref={inputRef} type="file" accept=".json,.zip" multiple className="hidden"
          onChange={e => e.target.files && processFiles(Array.from(e.target.files))} />
      </div>

      {error && <p className="mt-3 text-red-400 text-sm">{error}</p>}

      {/* Progress bar */}
      {progress && (
        <div className="w-full max-w-lg mt-6">
          <ProgressBar {...progress} />
        </div>
      )}

      {/* Analyzing state */}
      {analyzing && (
        <div className="w-full max-w-lg mt-6">
          <ProgressBar
            pct={100}
            label={`Analyzing ${totalMessages.toLocaleString()} messages…`}
          />
        </div>
      )}

      {/* Loaded files list */}
      {!busy && parsed.length > 0 && (
        <div className="w-full max-w-lg mt-6">
          <p className="text-gray-400 text-sm mb-3">
            {parsed.length} file{parsed.length !== 1 ? 's' : ''} loaded · {totalMessages.toLocaleString()} messages
          </p>
          <div className="flex flex-col gap-2 mb-5">
            {parsed.map(p => (
              <div key={p.name} className="flex items-center justify-between bg-gray-800 rounded-lg px-4 py-3">
                <div className="flex items-center gap-3">
                  <span className="text-indigo-400 font-mono font-bold text-sm">{p.year}</span>
                  <span className="text-gray-300 text-sm truncate max-w-xs">{p.name}</span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-gray-500 text-sm">{p.messageCount.toLocaleString()} msgs</span>
                  <button onClick={() => removeFile(p.name)}
                    className="text-gray-600 hover:text-red-400 transition-colors text-lg leading-none">×</button>
                </div>
              </div>
            ))}
          </div>
          <button onClick={handleAnalyze}
            className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-semibold py-3 rounded-xl transition-colors">
            Analyze →
          </button>
        </div>
      )}
    </div>
  );
}
