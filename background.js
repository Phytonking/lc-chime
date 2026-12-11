const DEFAULTS = { enabled: true, sound: true, notify: true, volume: 0.6 };
const MAX_LOG = 400;

async function settings() {
  return { ...DEFAULTS, ...(await chrome.storage.sync.get(DEFAULTS)) };
}

// Serialize log writes so entries don't overwrite each other.
let logChain = Promise.resolve();
function addLog(entry) {
  logChain = logChain.then(async () => {
    const { log = [] } = await chrome.storage.local.get("log");
    log.push(entry);
    await chrome.storage.local.set({ log: log.slice(-MAX_LOG) });
  }).catch(() => {});
  return logChain;
}
const bgLog = (event, data = {}) => addLog({ t: new Date().toISOString(), event: "bg: " + event, ...data });

async function ensureOffscreen() {
  const existing = await chrome.runtime.getContexts({ contextTypes: ["OFFSCREEN_DOCUMENT"] });
  if (existing.length) return;
  await chrome.offscreen.createDocument({
    url: "offscreen.html",
    reasons: ["AUDIO_PLAYBACK"],
    justification: "Play a chime when a new Learning Catalytics question appears."
  });
}

async function chime(volume) {
  await ensureOffscreen();
  try {
    await chrome.runtime.sendMessage({ type: "PLAY_CHIME", volume });
  } catch (e) { /* offscreen listener sends no reply; ignore */ }
}

async function alertUser(title, tabId, force = false) {
  const s = await settings();
  if (!s.enabled && !force) { bgLog("alert skipped (disabled)", { title }); return; }
  try {
    if (s.sound) { await chime(s.volume); bgLog("chime played", { title }); }
    if (s.notify) {
      chrome.notifications.create(tabId != null ? "lc-" + tabId + "-" + Date.now() : "lc-test-" + Date.now(), {
        type: "basic",
        iconUrl: "icon128.png",
        title: "New Learning Catalytics question",
        message: title || "A question just went live.",
        priority: 2,
        silent: s.sound
      }, () => bgLog("notification shown", { error: chrome.runtime.lastError?.message }));
    }
  } catch (e) {
    bgLog("ERROR while alerting", { error: String(e) });
  }
}

chrome.runtime.onMessage.addListener((msg, sender) => {
  if (msg.type === "LC_LOG") addLog({ ...msg.entry, tab: sender.tab?.id });
  if (msg.type === "LC_NEW_QUESTION") { bgLog("alert received", { title: msg.title, tab: sender.tab?.id }); alertUser(msg.title, sender.tab?.id); }
  if (msg.type === "TEST_CHIME") { bgLog("test chime"); alertUser("Test: this is what a new question sounds like.", null, true); }
});

chrome.notifications.onClicked.addListener(async (id) => {
  const m = id.match(/^lc-(\d+)-/);
  if (m) {
    const tab = await chrome.tabs.get(Number(m[1])).catch(() => null);
    if (tab) {
      await chrome.tabs.update(tab.id, { active: true });
      await chrome.windows.update(tab.windowId, { focused: true });
    }
  }
  chrome.notifications.clear(id);
});
