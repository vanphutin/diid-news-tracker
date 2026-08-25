import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { api } from '../api/api-client.js';
import { QueryState } from '../components/query-state.js';
import { EnrichmentState } from '../components/enrichment-state.js';
import { formatDate, formatDuration, orderTimeline } from '../lib/format.js';
import { connectRealtime, type ConnectionState } from '../realtime/realtime-client.js';

type View = 'Overview' | 'Sessions' | 'Articles' | 'Timeline';
export function Dashboard(): React.JSX.Element {
  const client = useQueryClient();
  const [installation, setInstallation] = useState('');
  const [view, setView] = useState<View>('Overview');
  const [selected, setSelected] = useState('');
  const [connection, setConnection] = useState<ConnectionState>('connecting');
  const installations = useQuery({ queryKey: ['installations'], queryFn: api.installations });
  const sessions = useQuery({
    queryKey: ['sessions', installation],
    queryFn: () => api.sessions(installation || undefined),
  });
  const articles = useQuery({
    queryKey: ['articles', installation],
    queryFn: () => api.articles(installation || undefined),
  });
  const analytics = useQuery({
    queryKey: ['analytics', installation],
    queryFn: () => api.analytics(installation || undefined),
  });
  const detail = useQuery({
    queryKey: ['session', selected],
    queryFn: () => api.session(selected),
    enabled: Boolean(selected),
  });
  useEffect(
    () => connectRealtime(client, installation || undefined, undefined, setConnection),
    [client, installation],
  );
  const sessionItems = sessions.data?.items ?? [];
  const articleItems = articles.data?.items ?? [];
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <Header
        installation={installation}
        setInstallation={setInstallation}
        installations={installations.data ?? []}
        connection={connection}
      />
      <div className="mx-auto grid max-w-7xl grid-cols-[190px_1fr] gap-6 px-6 py-6">
        <nav aria-label="Dashboard" className="space-y-2">
          {(['Overview', 'Sessions', 'Articles', 'Timeline'] as View[]).map((item) => (
            <button
              key={item}
              className={`block w-full rounded-lg px-4 py-2 text-left text-sm font-medium ${view === item ? 'bg-blue-600 text-white' : 'hover:bg-white'}`}
              onClick={() => setView(item)}
            >
              {item}
            </button>
          ))}
        </nav>
        <main>
          {view === 'Overview' && (
            <QueryState
              loading={analytics.isLoading}
              error={analytics.error}
              empty={!analytics.data}
            >
              {analytics.data && <Overview data={analytics.data} />}
            </QueryState>
          )}
          {view === 'Sessions' && (
            <QueryState
              loading={sessions.isLoading}
              error={sessions.error}
              empty={!sessionItems.length}
            >
              <Table
                headers={['Article', 'Status', 'Started', 'Active time']}
                rows={sessionItems.map((item) => [
                  item.article.title,
                  item.status,
                  formatDate(item.startedAt),
                  formatDuration(item.activeDurationMs),
                ])}
                onRow={(index) => {
                  setSelected(sessionItems[index]!.id);
                  setView('Timeline');
                }}
              />
            </QueryState>
          )}
          {view === 'Articles' && (
            <QueryState
              loading={articles.isLoading}
              error={articles.error}
              empty={!articleItems.length}
            >
              <div className="space-y-3">
                {articleItems.map((item) => (
                  <article
                    className="rounded-xl border border-slate-200 bg-white p-5"
                    key={item.id}
                  >
                    <h2 className="font-semibold">{item.title}</h2>
                    <p className="mb-3 text-sm text-slate-500">
                      {item.domain} · {item.wordCount ?? '—'} words · {formatDate(item.lastSeenAt)}
                    </p>
                    <EnrichmentState article={item} />
                  </article>
                ))}
              </div>
            </QueryState>
          )}
          {view === 'Timeline' && (
            <section>
              <h2 className="mb-4 text-lg font-bold">Session timeline</h2>
              {!selected ? (
                <p>Select a session from the Sessions view.</p>
              ) : (
                <QueryState loading={detail.isLoading} error={detail.error} empty={!detail.data}>
                  {detail.data && (
                    <ol className="space-y-3">
                      {orderTimeline(detail.data.events).map((event) => (
                        <li
                          className="rounded-xl border border-slate-200 bg-white p-4"
                          key={event.id}
                        >
                          <div className="flex justify-between">
                            <strong>{event.eventType}</strong>
                            <span className="text-sm text-slate-500">#{event.sequence}</span>
                          </div>
                          <time className="text-sm text-slate-500">
                            {formatDate(event.occurredAt)}
                          </time>
                        </li>
                      ))}
                    </ol>
                  )}
                </QueryState>
              )}
            </section>
          )}
        </main>
      </div>
    </div>
  );
}

function Header({
  installation,
  setInstallation,
  installations,
  connection,
}: {
  installation: string;
  setInstallation: (value: string) => void;
  installations: { id: string; sessionCount: number }[];
  connection: ConnectionState;
}) {
  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[.2em] text-blue-600">
            Reading analytics
          </p>
          <h1 className="text-xl font-bold">DiiD News Tracker</h1>
        </div>
        <div className="flex items-center gap-3">
          <label className="text-sm">
            Installation{' '}
            <select
              aria-label="Installation"
              className="rounded-lg border border-slate-300 px-3 py-2"
              value={installation}
              onChange={(event) => setInstallation(event.target.value)}
            >
              <option value="">All installations</option>
              {installations.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.id.slice(0, 8)} · {item.sessionCount} sessions
                </option>
              ))}
            </select>
          </label>
          <span
            aria-label="Realtime status"
            className={`rounded-full px-3 py-1 text-xs font-semibold ${connection === 'connected' ? 'bg-emerald-100 text-emerald-700' : connection === 'connecting' ? 'bg-amber-100 text-amber-700' : 'bg-rose-100 text-rose-700'}`}
          >
            {connection}
          </span>
        </div>
      </div>
    </header>
  );
}
function Overview({
  data,
}: {
  data: {
    totalSessions: number;
    totalArticles: number;
    activeSessions: number;
    totalActiveDurationMs: number;
    domains: { domain: string; activeDurationMs: number }[];
  };
}) {
  const cards = [
    ['Sessions', data.totalSessions],
    ['Articles', data.totalArticles],
    ['Active now', data.activeSessions],
    ['Active time', formatDuration(data.totalActiveDurationMs)],
  ];
  return (
    <>
      <div className="grid grid-cols-4 gap-4">
        {cards.map(([label, value]) => (
          <section
            className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
            key={label}
          >
            <p className="text-sm text-slate-500">{label}</p>
            <p className="mt-2 text-2xl font-bold">{value}</p>
          </section>
        ))}
      </div>
      <section className="mt-6 h-80 rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="font-semibold">Active time by domain</h2>
        {data.domains.length ? (
          <ResponsiveContainer width="100%" height="90%">
            <BarChart data={data.domains}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="domain" />
              <YAxis />
              <Tooltip formatter={(value) => formatDuration(Number(value))} />
              <Bar dataKey="activeDurationMs" fill="#2563eb" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        ) : (
          <p className="mt-8 text-slate-500">No domain activity yet.</p>
        )}
      </section>
    </>
  );
}
function Table({
  headers,
  rows,
  onRow,
}: {
  headers: string[];
  rows: string[][];
  onRow?: (index: number) => void;
}) {
  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
      <table className="w-full">
        <thead className="bg-slate-100 text-left text-sm text-slate-600">
          <tr>
            {headers.map((header) => (
              <th className="px-4 py-3" key={header}>
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr className="border-t hover:bg-blue-50" key={index} onClick={() => onRow?.(index)}>
              {row.map((cell, i) => (
                <td className="px-4 py-3 text-sm" key={i}>
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
