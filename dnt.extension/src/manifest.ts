import { defineManifest } from '@crxjs/vite-plugin';

export default defineManifest({
  manifest_version: 3,
  name: 'DiiD News Tracker',
  version: '0.1.0',
  description: 'Tracks reading activity on explicitly supported news websites.',
  action: { default_popup: 'src/popup/index.html' },
  background: { service_worker: 'src/background/service-worker.ts', type: 'module' },
  options_page: 'src/options/index.html',
  content_scripts: [
    {
      matches: ['https://*.vnexpress.net/*', 'https://*.dantri.com.vn/*', 'https://*.tuoitre.vn/*'],
      js: ['src/content/built-in-content-script.ts'],
      run_at: 'document_idle',
    },
  ],
  permissions: ['storage', 'alarms', 'scripting', 'tabs'],
  host_permissions: ['http://localhost:3000/*'],
  optional_host_permissions: ['https://*/*'],
});
