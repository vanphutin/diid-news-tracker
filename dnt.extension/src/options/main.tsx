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
const friendlyError = (value: unknown): string => {
  const code = value instanceof Error ? value.message : String(value);
  const messages: Record<string, string> = {
    AI_CONSENT_REQUIRED: 'Review and accept the privacy consent before AI analysis.',
    SAMPLE_URL_COUNT_INVALID: 'Add one to three full article URLs, one URL per line.',
    HOST_PERMISSION_DENIED: 'Chrome host access was denied. Allow access and try again.',
    SAMPLE_DOMAIN_MISMATCH: 'Every sample URL must use the hostname entered in Domain.',
    PATTERN_DOMAIN_MISMATCH: 'Every URL pattern must use the hostname entered in Domain.',
    WEBSITE_ANALYSIS_FAILED:
      'AI analysis failed. Check backend/OpenAI configuration or use Manual configuration.',
  };
  return messages[code] ?? code.replaceAll('_', ' ').toLowerCase();
};

function Options(): React.JSX.Element {
  const [configs, setConfigs] = useState<WebsiteConfig[]>([]);
  const [tested, setTested] = useState<TestedWebsiteConfig>();
  const [message, setMessage] = useState('');
  const [mode, setMode] = useState<'MANUAL' | 'AI'>('MANUAL');
  const [aiConsent, setAiConsent] = useState(false);
  const [busy, setBusy] = useState<'ANALYZE' | 'TEST' | 'SAVE' | null>(null);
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
      setBusy('TEST');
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
      setMessage(friendlyError(error));
    } finally {
      setBusy(null);
    }
  };
  const save = async () => {
    if (!tested) return;
    try {
      setBusy('SAVE');
      await service.saveAndEnable(tested);
      setTested(undefined);
      setMessage('Website saved and enabled. Tracking will use the tested selectors locally.');
      await refresh();
    } catch (error) {
      setMessage(friendlyError(error));
    } finally {
      setBusy(null);
    }
  };
  const analyzeWithAi = async () => {
    try {
      setBusy('ANALYZE');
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
      setMessage(friendlyError(error));
    } finally {
      setBusy(null);
    }
  };
  return (
    <main
      style={{
        fontFamily: 'system-ui',
        maxWidth: 960,
        margin: '32px auto',
        padding: 20,
        color: '#0f172a',
      }}
    >
      <p style={{ color: '#2563eb', fontSize: 12, fontWeight: 700, letterSpacing: 1.5, margin: 0 }}>
        EXTENSION SETTINGS
      </p>
      <h1 style={{ marginTop: 4 }}>DiiD News Tracker — Websites</h1>
      <h2>Built-in websites</h2>
      <ul>
        {builtIns.map((item) => (
          <li key={item}>
            {item} <small>(cannot be deleted)</small>
          </li>
        ))}
      </ul>
      <h2>Add website</h2>
      <ol
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(4, 1fr)',
          gap: 8,
          padding: 0,
          listStyle: 'none',
          fontSize: 13,
        }}
      >
        {['1. Details', '2. Analyze', '3. Test & preview', '4. Save & enable'].map((step) => (
          <li key={step} style={{ background: '#eff6ff', borderRadius: 8, padding: 10 }}>
            {step}
          </li>
        ))}
      </ol>
      <div>
        <button
          aria-pressed={mode === 'MANUAL'}
          onClick={() => {
            setMode('MANUAL');
            setTested(undefined);
          }}
        >
          Manual configuration
        </button>{' '}
        <button
          aria-pressed={mode === 'AI'}
          onClick={() => {
            setMode('AI');
            setTested(undefined);
          }}
        >
          Analyze with AI
        </button>
      </div>
      <p>
        {mode === 'MANUAL'
          ? 'Enter safe selectors manually. Permission is requested only when testing.'
          : 'AI creates a non-executable proposal only. You must review, test, preview, and explicitly enable it.'}
      </p>
      {(
        [
          ['name', 'Website name', 'e.g. Hà Nội Mới'],
          ['domain', 'Domain (hostname only)', 'e.g. hanoimoi.vn'],
          [
            'sampleUrl',
            'Sample article URLs (1–3, one per line)',
            'https://hanoimoi.vn/full-article-url.html',
          ],
          ['urlPattern', 'Allowed URL patterns', 'https://hanoimoi.vn/*'],
          ['titleSelector', 'Title CSS selector', 'h1'],
          ['contentSelector', 'Article content CSS selector', 'article'],
        ] as const
      ).map(([key, label, placeholder]) => (
        <label key={key} style={{ display: 'block', margin: '10px 0' }}>
          <strong style={{ fontSize: 13 }}>{label}</strong>
          <br />
          <textarea
            rows={key === 'sampleUrl' ? 3 : 1}
            placeholder={placeholder}
            required
            style={{
              width: '100%',
              boxSizing: 'border-box',
              border: '1px solid #cbd5e1',
              borderRadius: 8,
              padding: 9,
              marginTop: 4,
            }}
            value={form[key]}
            onChange={(event) => {
              setForm({ ...form, [key]: event.target.value });
              setTested(undefined);
            }}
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
          <button disabled={!aiConsent || busy !== null} onClick={() => void analyzeWithAi()}>
            {busy === 'ANALYZE' ? 'Analyzing…' : 'Analyze samples with AI'}
          </button>{' '}
        </>
      )}
      <button disabled={busy !== null} onClick={() => void test()}>
        {busy === 'TEST' ? 'Testing…' : 'Test configuration'}
      </button>
      <p
        role="status"
        style={{
          padding: message ? 10 : 0,
          background: message ? '#f8fafc' : undefined,
          borderRadius: 8,
        }}
      >
        {message}
      </p>
      {tested?.previews.map((preview) => (
        <section key={preview.sampleUrl} style={{ border: '1px solid #ddd', padding: 12 }}>
          <strong>{preview.title}</strong>
          <p>{preview.contentSample}</p>
          <small>
            Words: {preview.wordCount} · Extraction confidence:{' '}
            {Math.round(preview.confidence * 100)}% · Article likelihood:{' '}
            {Math.round((preview.articleLikelihood ?? 0) * 100)}%
          </small>
          <p style={{ fontSize: 12, color: '#475569' }}>
            Evidence: {preview.articleSignals?.join(', ') || 'No article metadata evidence found'}
          </p>
        </section>
      ))}
      <button
        disabled={tested?.status !== 'READY_FOR_PREVIEW' || busy !== null}
        title={
          tested?.status === 'READY_FOR_PREVIEW'
            ? 'Save the reviewed configuration'
            : 'Run a successful test with extraction ≥75% and article likelihood ≥50% first'
        }
        onClick={() => void save()}
      >
        {busy === 'SAVE' ? 'Saving…' : 'Save & Enable'}
      </button>
      {tested?.status !== 'READY_FOR_PREVIEW' && (
        <small style={{ display: 'block', marginTop: 6, color: '#64748b' }}>
          Save is locked until every sample extracts successfully and passes the article-likelihood
          gate.
        </small>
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
                if (
                  window.confirm(
                    `Delete ${config.name} and revoke its host permission? Reading history will remain.`,
                  )
                ) {
                  await service.delete(config, true);
                  await refresh();
                }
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
