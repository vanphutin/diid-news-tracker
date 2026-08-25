import {
  analyticsSchema,
  articlePageSchema,
  articleDetailSchema,
  installationsSchema,
  sessionDetailSchema,
  sessionPageSchema,
} from './schemas.js';
const configuredBase: unknown = import.meta.env.VITE_API_BASE_URL;
const base = typeof configuredBase === 'string' ? configuredBase : 'http://localhost:3000/api';
async function get(path: string): Promise<unknown> {
  const response = await fetch(`${base}${path}`);
  if (!response.ok) throw new Error(`API request failed (${response.status})`);
  return (await response.json()) as unknown;
}
const queryString = (values: Record<string, string | undefined>) => {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(values)) if (value) params.set(key, value);
  return params.toString();
};
export const api = {
  installations: async () => installationsSchema.parse(await get('/installations')),
  sessions: async (params: {
    installationId?: string;
    status?: string;
    cursor?: string;
    q?: string;
    from?: string;
    to?: string;
  }) => sessionPageSchema.parse(await get(`/sessions?${queryString(params)}`)),
  session: async (id: string) => sessionDetailSchema.parse(await get(`/sessions/${id}`)),
  articles: async (params: { installationId?: string; cursor?: string; q?: string }) =>
    articlePageSchema.parse(await get(`/articles?${queryString(params)}`)),
  article: async (id: string) => articleDetailSchema.parse(await get(`/articles/${id}`)),
  analytics: async (installationId?: string) =>
    analyticsSchema.parse(await get(`/analytics/overview?${queryString({ installationId })}`)),
};
