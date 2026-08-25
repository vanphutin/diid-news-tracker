(async () => {
  const { websiteConfigs = [] } = await chrome.storage.local.get('websiteConfigs');
  const config = websiteConfigs.find(
    (item) => item.enabled && item.kind === 'USER_DEFINED' && location.hostname === item.domain,
  );
  if (!config) return;
  const title =
    document.querySelector(config.selectors.title)?.textContent?.replace(/\s+/g, ' ').trim() ||
    document.title;
  const content =
    document.querySelector(config.selectors.content)?.textContent?.replace(/\s+/g, ' ').trim() ||
    '';
  const canonicalUrl = document.querySelector('link[rel="canonical"]')?.href || location.href;
  const page = { url: location.href, canonicalUrl, domain: location.hostname, title };
  const article =
    content.length >= 80
      ? { content: content.slice(0, 500000), wordCount: content.split(/\s+/).length }
      : undefined;
  chrome.runtime.sendMessage({
    kind: 'TRACKING_SIGNAL',
    signal: {
      type: 'DOCUMENT_OPENED',
      at: Date.now(),
      page,
      article,
      reason: article ? undefined : 'EXTRACTION_FAILED',
      visible: !document.hidden,
      windowFocused: document.hasFocus(),
    },
  });
  const send = (signal) => chrome.runtime.sendMessage({ kind: 'TRACKING_SIGNAL', signal });
  document.addEventListener('visibilitychange', () =>
    send({ type: 'VISIBILITY_CHANGED', at: Date.now(), visible: !document.hidden }),
  );
  for (const type of ['click', 'keydown', 'scroll', 'pointermove'])
    document.addEventListener(
      type,
      () => send({ type: 'INTERACTION', at: Date.now(), interactionType: type }),
      { passive: true },
    );
  const heartbeat = setInterval(() => send({ type: 'HEARTBEAT', at: Date.now() }), 5000);
  addEventListener(
    'pagehide',
    () => {
      clearInterval(heartbeat);
      send({ type: 'DOCUMENT_LEFT', at: Date.now(), reason: 'pagehide' });
    },
    { once: true },
  );
})();
