# Question Chime for Learning Catalytics

A Chrome extension that plays a chime and shows a desktop notification the moment a new
[Learning Catalytics](https://learningcatalytics.pearson.com) question goes live, so you can
keep the session tab in the background and still never miss a question.

> Not affiliated with or endorsed by Pearson.

## Features

- Two-tone chime (generated with Web Audio, no sound files) when a question goes live
- Desktop notification with the question type and the start of the prompt; click it to jump to the tab
- Works while the session tab is in the background
- Toggle watching, sound, and notifications, and set the volume, from the toolbar popup
- "Test chime" button and a live activity log for troubleshooting

## Install

The extension is not on the Chrome Web Store, so you load it yourself. It takes about a minute.

1. **Download the code.**
   - Easiest: on this page click **Code → Download ZIP**, then unzip it.
   - Or with git: `git clone https://github.com/Phytonking/lc-chime.git`
2. **Open the extensions page.** Go to `chrome://extensions` in the address bar.
3. **Turn on Developer mode** with the toggle in the top-right corner.
4. **Click "Load unpacked"** and select the unzipped folder (the one that contains `manifest.json`).
5. **Pin it (optional).** Click the puzzle-piece icon in the toolbar and pin *Question Chime for Learning Catalytics*.

Works in Chrome 116+ and other Chromium browsers (Edge, Brave, Arc) via their extensions page.

## Usage

1. Click the extension icon and press **Test chime** to check that you hear the sound and see a notification.
2. Open (or reload) your Learning Catalytics session at
   `https://learningcatalytics.pearson.com/class_sessions/...`.
3. Leave that tab open. It can be in the background or another window, but don't close it.
4. When your instructor opens a question, you get a chime and a notification.

Tabs that were already open before you installed the extension must be **reloaded** once.

## Troubleshooting

| Problem | Fix |
| --- | --- |
| No sound | Check the popup's **Play chime** and volume, your system volume, and that the tab isn't muted. Press **Test chime**. |
| No notification | Allow notifications for Chrome in your OS settings (macOS: System Settings → Notifications → Google Chrome; Windows: Settings → System → Notifications). Turn off Focus / Do Not Disturb. |
| Nothing happens on a new question | Reload the Learning Catalytics tab. Make sure **Watching for questions** is on. Open the popup and look at the log: you should see `started` and `change` entries. |
| Log says "extension context lost" | The extension was reloaded or updated. Reload the Learning Catalytics tab. |

If something still doesn't work, press **Copy log** in the popup and include it in a GitHub issue.

## Updating

Download the new version (or `git pull`), then click the reload icon on the extension's card at
`chrome://extensions`, and reload your Learning Catalytics tab.

## How it works

- `content.js` runs only on Learning Catalytics session pages. It watches the page title and question
  area. Between questions the title reads "Wait for Next Question"; when a question goes live it changes
  and the question text appears. A new question triggers an alert, debounced and de-duplicated.
- `background.js` (service worker) receives the alert, plays the chime through an offscreen document
  (`offscreen.html` / `offscreen.js`), and shows the notification.
- `popup.html` / `popup.js` hold the settings and the activity log.

## Privacy

The extension makes no network requests and collects nothing. Settings are kept in Chrome sync
storage; the activity log (the last 400 events, including short snippets of question text) stays in
local extension storage on your computer. Clear it any time with **Clear log**.

Permissions used:

- `notifications`: show the desktop alert
- `offscreen`: play audio from the background
- `storage`: save settings and the log
- Site access to `learningcatalytics.pearson.com/class_sessions/*` only

## License

[MIT](LICENSE)
