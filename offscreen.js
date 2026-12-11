// Two-tone bell made with Web Audio, so no sound file is needed.
let ctx;

function tone(freq, start, dur, vol) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "sine";
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(vol, start + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  osc.connect(gain).connect(ctx.destination);
  osc.start(start);
  osc.stop(start + dur + 0.05);
}

function playChime(volume = 0.6) {
  ctx = ctx || new AudioContext();
  const t = ctx.currentTime + 0.05;
  // Played twice so it's hard to miss in a lecture hall.
  for (const offset of [0, 0.7]) {
    tone(880, t + offset, 0.6, volume);         // A5
    tone(1318.5, t + offset + 0.15, 0.8, volume); // E6
  }
}

chrome.runtime.onMessage.addListener((msg) => {
  if (msg.type === "PLAY_CHIME") playChime(msg.volume);
});
