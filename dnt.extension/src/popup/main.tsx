import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';

type Diagnostics = {
  installationReady: boolean;
  queuedEvents: number;
  lastEventType: string | null;
  transport: string;
  dashboardUrl: string;
};

function Popup(): React.JSX.Element {
  const [diagnostics, setDiagnostics] = useState<Diagnostics>();
  const [backend, setBackend] = useState<'checking' | 'online' | 'offline'>('checking');
  useEffect(() => {
    void chrome.runtime
      .sendMessage({ kind: 'GET_DIAGNOSTICS' })
      .then((result: unknown) => setDiagnostics(result as Diagnostics));
    void fetch('http://localhost:3000/api/health')
      .then((response) => setBackend(response.ok ? 'online' : 'offline'))
      .catch(() => setBackend('offline'));
  }, []);
  return (
    <main style={{ fontFamily: 'system-ui', minWidth: 310, padding: 18, color: '#0f172a' }}>
      <p style={{ margin: 0, color: '#2563eb', fontSize: 11, fontWeight: 700, letterSpacing: 1.4 }}>
        READING TRACKER
      </p>
      <h1 style={{ margin: '4px 0 16px', fontSize: 18 }}>DiiD News Tracker</h1>
      {diagnostics ? (
        <dl
          style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: '8px 16px', margin: 0 }}
        >
          <dt>Installation</dt>
          <dd style={{ margin: 0 }}>{diagnostics.installationReady ? 'Ready' : 'Pending'}</dd>
          <dt>Backend</dt>
          <dd style={{ margin: 0, color: backend === 'online' ? '#047857' : '#b91c1c' }}>
            {backend}
          </dd>
          <dt>Queued for delivery</dt>
          <dd style={{ margin: 0 }}>{diagnostics.queuedEvents}</dd>
          <dt>Last event</dt>
          <dd style={{ margin: 0 }}>{diagnostics.lastEventType ?? 'None yet'}</dd>
          <dt>Transport</dt>
          <dd style={{ margin: 0 }}>{diagnostics.transport}</dd>
        </dl>
      ) : (
        <p>Loading diagnostics…</p>
      )}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginTop: 18 }}>
        <button
          onClick={() =>
            void chrome.tabs.create({ url: diagnostics?.dashboardUrl ?? 'http://localhost:5173' })
          }
        >
          Open dashboard
        </button>
        <button onClick={() => void chrome.runtime.openOptionsPage()}>Manage websites</button>
      </div>
      <p style={{ marginBottom: 0, color: '#64748b', fontSize: 11 }}>
        Active reading time is an estimate based on browser attention signals.
      </p>
    </main>
  );
}

createRoot(document.getElementById('root')!).render(<Popup />);
