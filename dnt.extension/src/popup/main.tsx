import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';

type Diagnostics = {
  installationReady: boolean;
  bufferedEvents: number;
  lastEventType: string | null;
  transport: string;
};

function Popup(): React.JSX.Element {
  const [diagnostics, setDiagnostics] = useState<Diagnostics>();
  useEffect(() => {
    void chrome.runtime
      .sendMessage({ kind: 'GET_DIAGNOSTICS' })
      .then((result: unknown) => setDiagnostics(result as Diagnostics));
  }, []);
  return (
    <main style={{ fontFamily: 'system-ui', minWidth: 280, padding: 16 }}>
      <strong>DiiD News Tracker</strong>
      <p>Tracking core diagnostic</p>
      {diagnostics ? (
        <dl>
          <dt>Installation identity</dt>
          <dd>{diagnostics.installationReady ? 'Ready' : 'Pending'}</dd>
          <dt>Events this worker lifetime</dt>
          <dd>{diagnostics.bufferedEvents}</dd>
          <dt>Last event</dt>
          <dd>{diagnostics.lastEventType ?? 'None'}</dd>
          <dt>Transport</dt>
          <dd>{diagnostics.transport}</dd>
        </dl>
      ) : (
        <p>Loading…</p>
      )}
      <small>Reading attention is an estimate, not proof of human attention.</small>
    </main>
  );
}

createRoot(document.getElementById('root')!).render(<Popup />);
