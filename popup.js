const DEFAULTS = { enabled: true, sound: true, notify: true, volume: 0.6 };

chrome.storage.sync.get(DEFAULTS).then((s) => {
  for (const k of ["enabled", "sound", "notify"]) {
    const el = document.getElementById(k);
    el.checked = s[k];
    el.addEventListener("change", () => chrome.storage.sync.set({ [k]: el.checked }));
  }
  const vol = document.getElementById("volume");
  vol.value = s.volume;
  vol.addEventListener("change", () => chrome.storage.sync.set({ volume: Number(vol.value) }));
});

document.getElementById("test").addEventListener("click", () => {
  chrome.runtime.sendMessage({ type: "TEST_CHIME" });
});

const logEl = document.getElementById("log");
let entries = [];

function fmt(e) {
  const time = e.t ? e.t.slice(11, 19) : "";
  const { t, event, ...rest } = e;
  const details = Object.entries(rest)
    .filter(([, v]) => v !== "" && v !== undefined && v !== null)
    .map(([k, v]) => `${k}=${typeof v === "string" ? JSON.stringify(v) : v}`)
    .join(" ");
  return { time, event, details };
}

function render() {
  if (!entries.length) { logEl.textContent = "No log yet. Reload your Learning Catalytics tab."; return; }
  logEl.innerHTML = "";
  for (const e of entries.slice().reverse()) {
    const { time, event, details } = fmt(e);
    const line = document.createElement("div");
    if (/ALERT|chime played/.test(event)) line.className = "alert";
    if (/ERROR|lost/.test(event) || /error=/.test(details)) line.className = "err";
    line.textContent = `${time} ${event} ${details}`;
    logEl.appendChild(line);
  }
}

async function load() {
  entries = (await chrome.storage.local.get("log")).log || [];
  render();
}
chrome.storage.onChanged.addListener((c, area) => { if (area === "local" && c.log) load(); });
load();

document.getElementById("copy").addEventListener("click", async () => {
  const text = entries.map((e) => { const f = fmt(e); return `${e.t} ${f.event} ${f.details}`; }).join("\n");
  await navigator.clipboard.writeText(text);
  document.getElementById("copy").textContent = "Copied";
  setTimeout(() => (document.getElementById("copy").textContent = "Copy log"), 1200);
});

document.getElementById("clear").addEventListener("click", () => chrome.storage.local.set({ log: [] }));
