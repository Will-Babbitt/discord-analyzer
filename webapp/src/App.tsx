import { useState, useMemo, useEffect } from 'react';
import FileUpload from './components/FileUpload';
import Dashboard from './components/Dashboard';
import { processMessages, ChannelMeta } from './utils/stats';
import { DiscordExport, DiscordMessage } from './types/discord';

interface LoadedData {
  meta: ChannelMeta;
  messagesByYear: Record<string, DiscordMessage[]>;
}

function getYear(msg: DiscordMessage): string {
  return new Date(msg.timestamp).getFullYear().toString();
}

function buildLoadedData(exports: DiscordExport[]): LoadedData {
  const meta: ChannelMeta = {
    channelName: exports[0].channel.name,
    guildName: exports[0].guild.name,
  };
  const messagesByYear: Record<string, DiscordMessage[]> = {};
  for (const exp of exports) {
    for (const msg of exp.messages) {
      const year = getYear(msg);
      if (!messagesByYear[year]) messagesByYear[year] = [];
      messagesByYear[year].push(msg);
    }
  }
  for (const year of Object.keys(messagesByYear)) {
    const seen = new Set<string>();
    messagesByYear[year] = messagesByYear[year].filter(m =>
      seen.has(m.id) ? false : (seen.add(m.id), true)
    );
  }
  return { meta, messagesByYear };
}

export default function App() {
  const [loaded, setLoaded]       = useState<LoadedData | null>(null);
  const [pending, setPending]     = useState<DiscordExport[] | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [selectedYear, setSelectedYear] = useState<string>('all');

  // Defer the heavy processing one frame so the "analyzing" UI can paint first
  useEffect(() => {
    if (!pending) return;
    const id = setTimeout(() => {
      setLoaded(buildLoadedData(pending));
      setSelectedYear('all');
      setPending(null);
      setAnalyzing(false);
    }, 50);
    return () => clearTimeout(id);
  }, [pending]);

  function handleFiles(exports: DiscordExport[]) {
    setAnalyzing(true);
    setPending(exports);
  }

  const stats = useMemo(() => {
    if (!loaded) return null;
    const messages =
      selectedYear === 'all'
        ? Object.values(loaded.messagesByYear).flat()
        : (loaded.messagesByYear[selectedYear] ?? []);
    return processMessages(messages, loaded.meta);
  }, [loaded, selectedYear]);

  const years = loaded ? Object.keys(loaded.messagesByYear).sort() : [];

  if (!loaded || !stats) {
    return <FileUpload onLoad={handleFiles} analyzing={analyzing} />;
  }

  return (
    <Dashboard
      stats={stats}
      years={years}
      selectedYear={selectedYear}
      onYearChange={setSelectedYear}
      onReset={() => { setLoaded(null); setAnalyzing(false); }}
    />
  );
}
