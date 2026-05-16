import { useRef, useState, DragEvent } from 'react';
import { DiscordExport } from '../types/discord';

interface Props {
  onLoad: (exports: DiscordExport[]) => void;
}

interface ParsedFile {
  name: string;
  year: string;
  messageCount: number;
  data: DiscordExport;
}

function detectYear(data: DiscordExport): string {
  if (!data.messages.length) return '?';
  const ts = data.messages[0].timestamp;
  return new Date(ts).getFullYear().toString();
}

export default function FileUpload({ onLoad }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState('');
  const [parsed, setParsed] = useState<ParsedFile[]>([]);

  function readFiles(files: FileList | File[]) {
    setError('');
    const arr = Array.from(files).filter(f => f.name.endsWith('.json'));
    if (!arr.length) { setError('Please upload .json files exported by DiscordChatExporter.'); return; }

    let pending = arr.length;
    const results: ParsedFile[] = [];

    for (const file of arr) {
      const reader = new FileReader();
      reader.onload = e => {
        try {
          const data = JSON.parse(e.target?.result as string) as DiscordExport;
          results.push({
            name: file.name,
            year: detectYear(data),
            messageCount: data.messages.length,
            data,
          });
        } catch {
          setError(`Could not parse ${file.name}.`);
        }
        pending--;
        if (pending === 0) {
          results.sort((a, b) => a.year.localeCompare(b.year));
          setParsed(prev => {
            const existing = new Set(prev.map(p => p.name));
            return [...prev, ...results.filter(r => !existing.has(r.name))].sort(
              (a, b) => a.year.localeCompare(b.year)
            );
          });
        }
      };
      reader.readAsText(file);
    }
  }

  function onDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setDragging(false);
    readFiles(e.dataTransfer.files);
  }

  function removeFile(name: string) {
    setParsed(prev => prev.filter(p => p.name !== name));
  }

  function handleAnalyze() {
    onLoad(parsed.map(p => p.data));
  }

  const totalMessages = parsed.reduce((s, p) => s + p.messageCount, 0);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-8">
      <div className="mb-8 text-center">
        <h1 className="text-4xl font-bold text-white mb-2">Discord Analyzer</h1>
        <p className="text-gray-400">Upload one or more DiscordChatExporter JSON files to get started.</p>
      </div>

      {/* Drop zone */}
      <div
        className={`w-full max-w-lg border-2 border-dashed rounded-xl p-12 flex flex-col items-center gap-3 cursor-pointer transition-colors ${
          dragging ? 'border-indigo-400 bg-indigo-950/30' : 'border-gray-600 hover:border-indigo-500 bg-gray-800/40'
        }`}
        onClick={() => inputRef.current?.click()}
        onDragOver={e => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
      >
        <svg className="w-12 h-12 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
            d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" />
        </svg>
        <p className="text-gray-300 font-medium">Drop JSON files here</p>
        <p className="text-gray-500 text-sm">Multiple files supported — click to browse</p>
        <input ref={inputRef} type="file" accept=".json" multiple className="hidden"
          onChange={e => e.target.files && readFiles(e.target.files)} />
      </div>

      {error && <p className="mt-3 text-red-400 text-sm">{error}</p>}

      {/* Loaded files list */}
      {parsed.length > 0 && (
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
