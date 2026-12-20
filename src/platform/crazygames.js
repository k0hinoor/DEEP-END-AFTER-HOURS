// CrazyGames HTML5 SDK v3 adapter. The official script is optional outside the portal.
const sdk = () => window.CrazyGames?.SDK;
let ready = false, wanted = false, sent = null, platformMute = false, mutedCallback = () => {}, pauseCallback = () => {};
function safe(fn) { try { return fn(); } catch (error) { console.info('[CrazyGames] SDK call skipped:', error?.message || error); } }
function syncLifecycle() {
  if (!ready || sent === wanted) return;
  sent = wanted;
  safe(() => wanted ? sdk().game.gameplayStart() : sdk().game.gameplayStop());
}
export async function initPlatform({ onMute = () => {}, onPause = () => {} } = {}) {
  mutedCallback = onMute; pauseCallback = onPause;
  const api = sdk();
  if (!api || api.environment === 'disabled') return false;
  try {
    await api.init(); ready = true; sent = false;
    platformMute = Boolean(api.game?.settings?.muteAudio); mutedCallback(platformMute);
    api.game?.addSettingsChangeListener?.((settings) => { platformMute = Boolean(settings?.muteAudio); mutedCallback(platformMute); });
    syncLifecycle();
    return true;
  } catch (error) { console.info('[CrazyGames] Running without SDK:', error?.message || error); return false; }
}
export function gameplay(active) { wanted = Boolean(active); syncLifecycle(); }
export function platformMuted() { return platformMute; }
export function requestBreakAd() {
  // Reserved for natural results-screen breaks after Full Launch review; Basic Launch has no ads.
  const api = sdk(); if (!ready || !api?.ad?.requestAd) return false;
  gameplay(false);
  safe(() => api.ad.requestAd('midgame', {
    adStarted: () => { pauseCallback(true); },
    adFinished: () => { pauseCallback(false); gameplay(true); },
    adError: () => { pauseCallback(false); gameplay(true); }
  }));
  return true;
}
export function platformStatus() { return ready ? (sdk()?.environment || 'initialized') : (sdk() ? 'initializing/unavailable' : 'offline fallback'); }
