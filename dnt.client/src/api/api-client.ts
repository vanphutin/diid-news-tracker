import {
  analyticsSchema,
  articlePageSchema,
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
const installationQuery = (id?: string) => (id ? `installationId=${encodeURIComponent(id)}` : '');
export const api = {
  installations: async () => installationsSchema.parse(await get('/installations')),
  sessions: async (installationId?: string) =>
    sessionPageSchema.parse(await get(`/sessions?${installationQuery(installationId)}`)),
  session: async (id: string) => sessionDetailSchema.parse(await get(`/sessions/${id}`)),
  articles: async (installationId?: string) =>
    articlePageSchema.parse(await get(`/articles?${installationQuery(installationId)}`)),
  analytics: async (installationId?: string) =>
    analyticsSchema.parse(await get(`/analytics/overview?${installationQuery(installationId)}`)),
};
