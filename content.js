// Watches a Learning Catalytics session page and tells the background
// worker when a new question goes live. Logs everything it sees.
//
// Signals (checked on the live page, Dec 2026):
//   - document.title is "Wait for Next Question" between questions and
//     names the question type (e.g. "Multiple Choice Question") when one is live
//   - #item holds the question text
//   - NOTE: hidden #round_id is EMPTY while a question is live, so it is
//     only logged, not used for detection.

(() => {
  const TAG = "[LC Chime]";
  const seenPrompts = new Set();
  let last = null;
  let lastAlertAt = 0;

  const isWaiting = (title) => /wait/i.test(title || "");

  function promptText() {
    const t = (document.getElementById("item")?.innerText || "")
      .replace(/\s+/g, " ").trim();
    // Drop the "multiple choice question" style header and keep the prompt.
    return t.replace(/^[a-z ]*question\s*/i, "").slice(0, 200);
  }

  function hash(s) {
    let h = 0;
    for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
    return (h >>> 0).toString(36);
  }

  function snapshot() {
    const prompt = promptText();
    return {
      title: document.title || "",
      waiting: isWaiting(document.title),
      fp: prompt ? hash(prompt.slice(0, 60)) : "",
      prompt: prompt.slice(0, 60),
      round: document.getElementById("round_id")?.value || "",
      status: document.getElementById("status")?.value || "",
      hidden: document.hidden
    };
  }

  function log(event, data) {
    const entry = { t: new Date().toISOString(), event, ...data };
    console.log(TAG, event, entry);
    try { chrome.runtime.sendMessage({ type: "LC_LOG", entry }); }
    catch (e) { console.warn(TAG, "extension context lost - reload this tab", e); }
  }

  function alertNow(reason, s) {
    const now = Date.now();
    if (now - lastAlertAt < 3000) { log("alert-suppressed (debounce)", { reason, ...s }); return; }
    lastAlertAt = now;
    if (s.fp) seenPrompts.add(s.fp);
    log("ALERT", { reason, ...s });
    try { chrome.runtime.sendMessage({ type: "LC_NEW_QUESTION", title: s.title + (s.prompt ? " - " + s.prompt : "") }); }
    catch (e) { console.warn(TAG, "extension context lost - reload this tab", e); }
  }

  function check(source) {
    const s = snapshot();
    const key = [s.title, s.fp, s.round, s.status].join("|");
    if (last && key === last.key) return;

    const prev = last;
    last = { ...s, key };
    log("change", { source, ...s, prevTitle: prev?.title, prevFp: prev?.fp });

    if (!prev) {
      // First look after page load: remember, don't chime for an old question.
      if (!s.waiting && s.fp) seenPrompts.add(s.fp);
      return;
    }
    if (s.waiting) return;

    if (prev.waiting) return alertNow("wait -> question", s);
    if (s.fp && s.fp !== prev.fp && !seenPrompts.has(s.fp)) return alertNow("new question text", s);
  }

  log("started", { url: location.href });
  check("init");

  const titleEl = document.querySelector("title");
  if (titleEl) {
    new MutationObserver(() => check("title-observer"))
      .observe(titleEl, { childList: true, characterData: true, subtree: true });
  }
  const content = document.getElementById("content") || document.body;
  new MutationObserver(() => check("content-observer"))
    .observe(content, { childList: true, subtree: true, characterData: true, attributes: true });

  setInterval(() => check("poll"), 1000);
  document.addEventListener("visibilitychange", () => log("visibility", { hidden: document.hidden }));
})();
