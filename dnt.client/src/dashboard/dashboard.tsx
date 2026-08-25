import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { api } from '../api/api-client.js';
import { EnrichmentState } from '../components/enrichment-state.js';
import { QueryState } from '../components/query-state.js';
import { formatDate, formatDuration, orderTimeline } from '../lib/format.js';
import { connectRealtime, type ConnectionState } from '../realtime/realtime-client.js';

type View = 'Overview' | 'Sessions' | 'Articles' | 'Timeline';
const statuses = ['', 'ACTIVE', 'INACTIVE', 'CLOSED', 'TIMED_OUT'];

export function Dashboard(): React.JSX.Element {
  const queryClient = useQueryClient();
  const [installation, setInstallation] = useState('');
  const [view, setView] = useState<View>('Overview');
  const [selectedSession, setSelectedSession] = useState('');
  const [selectedArticle, setSelectedArticle] = useState('');
  const [connection, setConnection] = useState<ConnectionState>('connecting');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [sessionCursor, setSessionCursor] = useState('');
  const [sessionHistory, setSessionHistory] = useState<string[]>([]);
  const [articleCursor, setArticleCursor] = useState('');
  const [articleHistory, setArticleHistory] = useState<string[]>([]);
  const installations = useQuery({ queryKey: ['installations'], queryFn: api.installations });
  const sessions = useQuery({
    queryKey: ['sessions', installation, status, search, from, to, sessionCursor],
    queryFn: () =>
      api.sessions({
        installationId: installation || undefined,
        status: status || undefined,
        q: search.trim() || undefined,
        from: from ? `${from}T00:00:00.000Z` : undefined,
        to: to ? `${to}T23:59:59.999Z` : undefined,
        cursor: sessionCursor || undefined,
      }),
  });
  const articles = useQuery({
    queryKey: ['articles', installation, search, articleCursor],
    queryFn: () =>
      api.articles({
        installationId: installation || undefined,
        q: search.trim() || undefined,
        cursor: articleCursor || undefined,
      }),
  });
  const analytics = useQuery({
    queryKey: ['analytics', installation],
    queryFn: () => api.analytics(installation || undefined),
  });
  const sessionDetail = useQuery({
    queryKey: ['session', selectedSession],
    queryFn: () => api.session(selectedSession),
    enabled: Boolean(selectedSession),
  });
  const articleDetail = useQuery({
    queryKey: ['article', selectedArticle],
    queryFn: () => api.article(selectedArticle),
    enabled: Boolean(selectedArticle),
  });
  useEffect(
    () => connectRealtime(queryClient, installation || undefined, undefined, setConnection),
    [queryClient, installation],
  );
  useEffect(() => {
    setSessionCursor('');
    setSessionHistory([]);
    setArticleCursor('');
    setArticleHistory([]);
  }, [installation, search, status, from, to]);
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
      <div className="mx-auto grid max-w-7xl gap-6 px-4 py-5 md:grid-cols-[190px_minmax(0,1fr)] md:px-6">
        <nav aria-label="Dashboard" className="flex gap-2 overflow-x-auto md:block md:space-y-2">
          {(['Overview', 'Sessions', 'Articles', 'Timeline'] as View[]).map((item) => (
            <button
              key={item}
              className={`whitespace-nowrap rounded-lg px-4 py-2 text-left text-sm font-medium md:block md:w-full ${view === item ? 'bg-blue-600 text-white' : 'bg-white hover:bg-blue-50'}`}
              onClick={() => setView(item)}
            >
              {item}
            </button>
          ))}
        </nav>
        <main className="min-w-0" aria-live="polite">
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
            <>
              <Filters
                search={search}
                setSearch={setSearch}
                status={status}
                setStatus={setStatus}
                from={from}
                setFrom={setFrom}
                to={to}
                setTo={setTo}
                showStatus
              />
              <QueryState
                loading={sessions.isLoading}
                error={sessions.error}
                empty={!sessionItems.length}
              >
                <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
                  <table className="w-full min-w-[850px]">
                    <caption className="sr-only">Reading sessions</caption>
                    <thead className="bg-slate-100 text-left text-sm text-slate-600">
                      <tr>
                        {[
                          'Article',
                          'Domain',
                          'Status',
                          'Started',
                          'Ended',
                          'Active time',
                          'Events',
                        ].map((header) => (
                          <th className="px-4 py-3" key={header}>
                            {header}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {sessionItems.map((item) => (
                        <tr
                          className="cursor-pointer border-t hover:bg-blue-50"
                          key={item.id}
                          onClick={() => {
                            setSelectedSession(item.id);
                            setView('Timeline');
                          }}
                        >
                          <td className="max-w-xs px-4 py-3 text-sm font-medium">
                            {item.article.title}
                          </td>
                          <td className="px-4 py-3 text-sm">{item.article.domain}</td>
                          <td className="px-4 py-3">
                            <Badge value={item.status} />
                          </td>
                          <td className="px-4 py-3 text-sm">{formatDate(item.startedAt)}</td>
                          <td className="px-4 py-3 text-sm">
                            {item.endedAt ? formatDate(item.endedAt) : '—'}
                          </td>
                          <td className="px-4 py-3 text-sm">
                            {formatDuration(item.activeDurationMs)}
                          </td>
                          <td className="px-4 py-3 text-sm">{item.lastSequence + 1}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </QueryState>
              <Pager
                history={sessionHistory}
                nextCursor={sessions.data?.nextCursor}
                currentCursor={sessionCursor}
                setCursor={setSessionCursor}
                setHistory={setSessionHistory}
              />
            </>
          )}
          {view === 'Articles' && (
            <>
              <Filters search={search} setSearch={setSearch} />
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
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <button
                            className="text-left font-semibold text-blue-700 hover:underline"
                            onClick={() => setSelectedArticle(item.id)}
                          >
                            {item.title}
                          </button>
                          <p className="mb-3 text-sm text-slate-500">
                            {item.domain} · {item.wordCount ?? '—'} words · last seen{' '}
                            {formatDate(item.lastSeenAt)}
                          </p>
                        </div>
                        <a
                          className="text-sm text-blue-700 hover:underline"
                          href={item.canonicalUrl}
                          target="_blank"
                          rel="noreferrer"
                        >
                          Open source ↗
                        </a>
                      </div>
                      <EnrichmentState article={item} />
                    </article>
                  ))}
                </div>
              </QueryState>
              <Pager
                history={articleHistory}
                nextCursor={articles.data?.nextCursor}
                currentCursor={articleCursor}
                setCursor={setArticleCursor}
                setHistory={setArticleHistory}
              />
              {selectedArticle && (
                <DetailPanel title="Article detail" onClose={() => setSelectedArticle('')}>
                  <QueryState
                    loading={articleDetail.isLoading}
                    error={articleDetail.error}
                    empty={!articleDetail.data}
                  >
                    {articleDetail.data && <ArticleDetail data={articleDetail.data} />}
                  </QueryState>
                </DetailPanel>
              )}
            </>
          )}
          {view === 'Timeline' && (
            <Timeline
              selected={selectedSession}
              clear={() => setSelectedSession('')}
              loading={sessionDetail.isLoading}
              error={sessionDetail.error}
              data={sessionDetail.data}
            />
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
  installations: { id: string; sessionCount: number; activeDurationMs: number }[];
  connection: ConnectionState;
}) {
  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-4 md:px-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[.2em] text-blue-600">
            Reading analytics
          </p>
          <h1 className="text-xl font-bold">DiiD News Tracker</h1>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <label className="text-sm">
            Installation{' '}
            <select
              aria-label="Installation"
              className="max-w-72 rounded-lg border border-slate-300 px-3 py-2"
              value={installation}
              onChange={(event) => setInstallation(event.target.value)}
            >
              <option value="">All installations</option>
              {installations.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.id.slice(0, 8)} · {item.sessionCount} sessions ·{' '}
                  {formatDuration(item.activeDurationMs)}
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
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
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
              <YAxis tickFormatter={(value) => formatDuration(Number(value))} width={68} />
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
function Filters({
  search,
  setSearch,
  status = '',
  setStatus,
  from = '',
  setFrom,
  to = '',
  setTo,
  showStatus = false,
}: {
  search: string;
  setSearch: (value: string) => void;
  status?: string;
  setStatus?: (value: string) => void;
  from?: string;
  setFrom?: (value: string) => void;
  to?: string;
  setTo?: (value: string) => void;
  showStatus?: boolean;
}) {
  return (
    <section
      className="mb-4 flex flex-wrap gap-3 rounded-xl border border-slate-200 bg-white p-4"
      aria-label="Filters"
    >
      <label className="min-w-56 flex-1 text-sm">
        Search title or domain
        <input
          className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="e.g. vnexpress.net"
        />
      </label>
      {showStatus && (
        <label className="text-sm">
          Status
          <select
            className="mt-1 block rounded-lg border border-slate-300 px-3 py-2"
            value={status}
            onChange={(event) => setStatus?.(event.target.value)}
          >
            {statuses.map((item) => (
              <option key={item} value={item}>
                {item || 'All statuses'}
              </option>
            ))}
          </select>
        </label>
      )}
      {showStatus && (
        <label className="text-sm">
          From
          <input
            type="date"
            className="mt-1 block rounded-lg border border-slate-300 px-3 py-2"
            value={from}
            onChange={(event) => setFrom?.(event.target.value)}
          />
        </label>
      )}
      {showStatus && (
        <label className="text-sm">
          To
          <input
            type="date"
            className="mt-1 block rounded-lg border border-slate-300 px-3 py-2"
            value={to}
            onChange={(event) => setTo?.(event.target.value)}
          />
        </label>
      )}
    </section>
  );
}
function Pager({
  history,
  nextCursor,
  currentCursor,
  setCursor,
  setHistory,
}: {
  history: string[];
  nextCursor?: string | null;
  currentCursor: string;
  setCursor: (value: string) => void;
  setHistory: (value: string[]) => void;
}) {
  if (!history.length && !nextCursor) return null;
  return (
    <nav className="mt-4 flex items-center justify-between" aria-label="Pagination">
      <button
        className="rounded-lg border bg-white px-4 py-2 text-sm disabled:opacity-40"
        disabled={!history.length}
        onClick={() => {
          const copy = [...history];
          setCursor(copy.pop() ?? '');
          setHistory(copy);
        }}
      >
        ← Previous
      </button>
      <span className="text-sm text-slate-500">Page {history.length + 1}</span>
      <button
        className="rounded-lg border bg-white px-4 py-2 text-sm disabled:opacity-40"
        disabled={!nextCursor}
        onClick={() => {
          setHistory([...history, currentCursor]);
          setCursor(nextCursor ?? '');
        }}
      >
        Next →
      </button>
    </nav>
  );
}
function Badge({ value }: { value: string }) {
  return (
    <span className="rounded-full bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-700">
      {value}
    </span>
  );
}
function Timeline({
  selected,
  clear,
  loading,
  error,
  data,
}: {
  selected: string;
  clear: () => void;
  loading: boolean;
  error: Error | null;
  data?: Awaited<ReturnType<typeof api.session>>;
}) {
  if (!selected)
    return (
      <section>
        <h2 className="mb-4 text-lg font-bold">Session timeline</h2>
        <p className="rounded-xl border bg-white p-5">Select a session from the Sessions view.</p>
      </section>
    );
  return (
    <section>
      <div className="mb-4 flex justify-between">
        <h2 className="text-lg font-bold">Session timeline</h2>
        <button className="text-sm text-blue-700" onClick={clear}>
          Clear selection
        </button>
      </div>
      <QueryState loading={loading} error={error} empty={!data}>
        {data && (
          <>
            <dl className="mb-4 grid gap-3 rounded-xl border bg-white p-5 sm:grid-cols-2 lg:grid-cols-4">
              <Metric label="Article" value={data.article.title} />
              <Metric label="Domain" value={data.article.domain} />
              <Metric label="Status" value={data.status} />
              <Metric label="Active time" value={formatDuration(data.activeDurationMs)} />
              <Metric label="Started" value={formatDate(data.startedAt)} />
              <Metric label="Ended" value={data.endedAt ? formatDate(data.endedAt) : '—'} />
              <Metric label="Close reason" value={data.closeReason ?? '—'} />
              <Metric
                label="Tab / window"
                value={`${data.tabId ?? '—'} / ${data.windowId ?? '—'}`}
              />
            </dl>
            <ol className="space-y-3">
              {orderTimeline(data.events).map((event, index, all) => {
                const next = all[index + 1];
                const segment =
                  event.eventType === 'PAGE_ACTIVE' && next
                    ? new Date(next.occurredAt).getTime() - new Date(event.occurredAt).getTime()
                    : null;
                return (
                  <li className="rounded-xl border border-slate-200 bg-white p-4" key={event.id}>
                    <div className="flex justify-between">
                      <strong>{event.eventType}</strong>
                      <span className="text-sm text-slate-500">#{event.sequence}</span>
                    </div>
                    <time className="text-sm text-slate-500">
                      Browser {formatDate(event.occurredAt)}
                      {event.receivedAt ? ` · Server ${formatDate(event.receivedAt)}` : ''}
                    </time>
                    <div className="mt-2 flex flex-wrap gap-x-4 text-sm text-slate-600">
                      <span>Visible: {String(event.pageVisible ?? '—')}</span>
                      <span>Focused: {String(event.windowFocused ?? '—')}</span>
                      <span>Reason: {event.metadata?.reason ?? '—'}</span>
                      <span>Interaction: {event.interactionType ?? '—'}</span>
                      {segment !== null && (
                        <span className="font-medium text-blue-700">
                          Active segment: {formatDuration(segment)}
                        </span>
                      )}
                    </div>
                  </li>
                );
              })}
            </ol>
          </>
        )}
      </QueryState>
    </section>
  );
}
function ArticleDetail({ data }: { data: Awaited<ReturnType<typeof api.article>> }) {
  return (
    <div className="space-y-4">
      <dl className="grid gap-3 sm:grid-cols-2">
        <Metric label="Title" value={data.title} />
        <Metric label="Domain" value={data.domain} />
        <Metric label="First seen" value={formatDate(data.firstSeenAt)} />
        <Metric label="Last seen" value={formatDate(data.lastSeenAt)} />
        <Metric label="Sessions" value={String(data.sessionCount)} />
        <Metric label="Total active time" value={formatDuration(data.totalActiveDurationMs)} />
      </dl>
      <a
        className="block break-all text-sm text-blue-700 hover:underline"
        href={data.canonicalUrl}
        target="_blank"
        rel="noreferrer"
      >
        {data.canonicalUrl}
      </a>
      {data.content && (
        <section>
          <h3 className="font-semibold">Extracted content preview</h3>
          <p className="mt-1 max-h-44 overflow-auto rounded-lg bg-slate-50 p-3 text-sm">
            {data.content.slice(0, 1200)}
          </p>
        </section>
      )}
      <EnrichmentState article={data} />
      <section>
        <h3 className="mb-2 font-semibold">Recent sessions</h3>
        <div className="space-y-2">
          {data.sessions.map((session) => (
            <div
              className="flex flex-wrap justify-between gap-2 rounded-lg border p-3 text-sm"
              key={session.id}
            >
              <span>{formatDate(session.startedAt)}</span>
              <Badge value={session.status} />
              <span>{formatDuration(session.activeDurationMs)}</span>
              <span className="font-mono text-xs">{session.installationId.slice(0, 8)}</span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
function DetailPanel({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  return (
    <div
      className="fixed inset-0 z-10 flex items-start justify-end bg-slate-950/30 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section className="h-full w-full max-w-2xl overflow-auto rounded-xl bg-white p-6 shadow-xl">
        <div className="mb-5 flex justify-between">
          <h2 className="text-xl font-bold">{title}</h2>
          <button aria-label="Close" className="rounded-lg border px-3 py-1" onClick={onClose}>
            Close
          </button>
        </div>
        {children}
      </section>
    </div>
  );
}
function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</dt>
      <dd className="mt-1 break-words text-sm font-medium">{value}</dd>
    </div>
  );
}
