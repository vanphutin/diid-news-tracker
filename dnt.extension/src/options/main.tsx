import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  ChromeWebsiteConfigStore,
  chromePermissionGateway,
  chromeScriptRegistrar,
  chromeSnapshotCollector,
  chromeWebsiteTester,
} from '../websites/chrome-website-adapters.js';
import { requestWebsiteAnalysis } from '../websites/ai-onboarding.js';
import type { TestedWebsiteConfig, WebsiteConfig } from '../websites/website-config.schema.js';
import { WebsiteManagementService } from '../websites/website-management.js';

const store = new ChromeWebsiteConfigStore();
const service = new WebsiteManagementService(
  store,
  chromePermissionGateway,
  chromeWebsiteTester,
  chromeScriptRegistrar,
);
const builtIns = ['VnExpress — vnexpress.net', 'Dân Trí — dantri.com.vn', 'Tuổi Trẻ — tuoitre.vn'];

function Options(): React.JSX.Element {
  const [configs, setConfigs] = useState<WebsiteConfig[]>([]);
  const [tested, setTested] = useState<TestedWebsiteConfig>();
  const [message, setMessage] = useState('');
  const [mode, setMode] = useState<'MANUAL' | 'AI'>('MANUAL');
  const [aiConsent, setAiConsent] = useState(false);
  const [form, setForm] = useState({
    name: '',
    domain: '',
    sampleUrl: '',
    urlPattern: '',
    titleSelector: 'h1',
    contentSelector: 'article',
  });
  const refresh = async () => setConfigs(await store.list());
  useEffect(() => {
    void refresh();
  }, []);
  const test = async () => {
    try {
      setMessage('Requesting permission and testing sample…');
      const value = await service.testDraft({
        id: `custom-${form.domain.replace(/[^a-z0-9]+/gu, '-')}`,
        kind: 'USER_DEFINED',
        name: form.name,
        domain: form.domain,
        sampleUrls: form.sampleUrl.split('\n').filter(Boolean),
        urlPatterns: form.urlPattern.split('\n').filter(Boolean),
        selectors: { title: form.titleSelector, content: form.contentSelector },
      });
      setTested(value);
      setMessage(
        value.status === 'READY_FOR_PREVIEW'
          ? 'Test passed. Review preview before Save & Enable.'
          : 'Test failed or confidence is below 0.75.',
      );
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Test failed');
    }
  };
  const save = async () => {
    if (!tested) return;
    await service.saveAndEnable(tested);
    setTested(undefined);
    setMessage('Website saved and enabled.');
    await refresh();
  };
  const analyzeWithAi = async () => {
    try {
      if (!aiConsent) throw new Error('AI_CONSENT_REQUIRED');
      const domain = form.domain.trim().toLowerCase();
      const sampleUrls = form.sampleUrl
        .split('\n')
        .map((item) => item.trim())
        .filter(Boolean);
      if (sampleUrls.length < 1 || sampleUrls.length > 3)
        throw new Error('SAMPLE_URL_COUNT_INVALID');
      const origin = `https://${domain}/*`;
      if (
        !(await chromePermissionGateway.contains(origin)) &&
        !(await chromePermissionGateway.request(origin))
      )
        throw new Error('HOST_PERMISSION_DENIED');
      setMessage('Running local structural analysis, then requesting an AI proposal…');
      const snapshots = await chromeSnapshotCollector.collect(sampleUrls);
      const result = await requestWebsiteAnalysis(domain, sampleUrls, snapshots);
      if (result.proposal.domain !== domain) throw new Error('PROPOSAL_DOMAIN_MISMATCH');
      setForm({
        ...form,
        urlPattern: result.proposal.urlPatterns.join('\n'),
        titleSelector: result.proposal.selectors.title,
        contentSelector: result.proposal.selectors.content,
      });
      setTested(undefined);
      setMessage(
        `AI proposal ready (${Math.round(result.proposal.confidence * 100)}%). Review selectors, then Test configuration. Nothing has been enabled.`,
      );
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'WEBSITE_ANALYSIS_FAILED');
    }
  };
  return (
    <main style={{ fontFamily: 'system-ui', maxWidth: 900, margin: '32px auto', padding: 20 }}>
      <h1>DiiD News Tracker — Websites</h1>
      <h2>Built-in websites</h2>
      <ul>
        {builtIns.map((item) => (
          <li key={item}>
            {item} <small>(cannot be deleted)</small>
          </li>
        ))}
      </ul>
      <h2>Add website</h2>
      <div>
        <button onClick={() => setMode('MANUAL')}>Manual configuration</button>{' '}
        <button onClick={() => setMode('AI')}>Analyze with AI</button>
      </div>
      <p>
        {mode === 'MANUAL'
          ? 'Enter safe selectors manually. Permission is requested only when testing.'
          : 'AI creates a non-executable proposal only. You must review, test, preview, and explicitly enable it.'}
      </p>
      {(
        ['name', 'domain', 'sampleUrl', 'urlPattern', 'titleSelector', 'contentSelector'] as const
      ).map((key) => (
        <label key={key} style={{ display: 'block', margin: '10px 0' }}>
          {key}
          <br />
          <textarea
            rows={key === 'sampleUrl' ? 3 : 1}
            style={{ width: '100%' }}
            value={form[key]}
            onChange={(event) => setForm({ ...form, [key]: event.target.value })}
          />
        </label>
      ))}
      {mode === 'AI' && (
        <>
          <label style={{ display: 'block', margin: '10px 0' }}>
            <input
              type="checkbox"
              checked={aiConsent}
              onChange={(event) => setAiConsent(event.target.checked)}
            />{' '}
            I consent to sending a bounded structural snapshot to the server for AI analysis.
          </label>
          <button disabled={!aiConsent} onClick={() => void analyzeWithAi()}>
            Analyze samples with AI
          </button>{' '}
        </>
      )}
      <button onClick={() => void test()}>Test configuration</button>
      <p>{message}</p>
      {tested?.previews.map((preview) => (
        <section key={preview.sampleUrl} style={{ border: '1px solid #ddd', padding: 12 }}>
          <strong>{preview.title}</strong>
          <p>{preview.contentSample}</p>
          <small>
            Words: {preview.wordCount} · Confidence: {preview.confidence}
          </small>
        </section>
      ))}
      {tested?.status === 'READY_FOR_PREVIEW' && (
        <button onClick={() => void save()}>Save &amp; Enable</button>
      )}
      <h2>User-defined websites</h2>
      {configs.map((config) => (
        <article key={config.id}>
          <strong>{config.name}</strong> — {config.domain} —{' '}
          {config.enabled ? 'Enabled' : 'Disabled'}{' '}
          <button
            onClick={() => {
              setForm({
                name: config.name,
                domain: config.domain,
                sampleUrl: config.sampleUrls.join('\n'),
                urlPattern: config.urlPatterns.join('\n'),
                titleSelector: config.selectors.title,
                contentSelector: config.selectors.content,
              });
            }}
          >
            Edit
          </button>{' '}
          <button
            onClick={() => {
              void (async () => {
                const next = { ...config, enabled: !config.enabled };
                await store.put(next);
                if (next.enabled) await chromeScriptRegistrar.register(next);
                else await chromeScriptRegistrar.unregister(next.id);
                await refresh();
              })();
            }}
          >
            {config.enabled ? 'Disable' : 'Enable'}
          </button>{' '}
          <button
            onClick={() => {
              void (async () => {
                await service.delete(config, true);
                await refresh();
              })();
            }}
          >
            Delete &amp; revoke permission
          </button>
        </article>
      ))}
    </main>
  );
}
createRoot(document.getElementById('root')!).render(<Options />);
