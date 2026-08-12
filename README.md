# Yaadon Ki Frequency

Single-page Next.js nostalgia music site with a visible YouTube IFrame Player, glass transport controls, responsive landscape/portrait scene art, India-time clock, Vercel Analytics and Speed Insights.

## 1. Add your background assets

Place your separately composed images at:

- `public/bg/scene-wide.png`
- `public/bg/scene-tall.png`

The portrait image is selected with `@media (orientation: portrait)` and is **not** cropped from the landscape scene.

## 2. Add authorized music

Edit `app/lib/playlists.ts`.

Only add videos you have the right to use, or rights-holder YouTube uploads with embedding enabled.

Each song is one line:

```ts
{ id: "rain-01", title: "Song title", artist: "Artist", film: "Film", year: 1994, duration: 248, videoId: "AUTHORIZED_VIDEO_ID" },
```

The project intentionally ships with empty playlists instead of inserting copyrighted music on your behalf.

## 3. Social links

Replace the placeholder URLs in `app/components/top-chrome.tsx`.

## 4. Listener count

The UI shows `Listeners —` because no real-time listener data source was specified. Connect your own presence/analytics backend before displaying a numeric count; avoid presenting a fabricated live metric.

## 5. Run

```bash
npm install
npm run dev
```

Then open `http://localhost:3000`.

## YouTube behavior

- The IFrame Player remains visibly rendered in a 16:9 panel.
- PLAYING and PAUSED states drive the transport UI and record animation.
- ENDED advances to the next playable track.
- `onError` records `youtube_player_error` with `code` and `videoId`, then skips forward.
- Failed IDs are remembered for the current playlist session to avoid repeatedly looping over a broken embed.
- Seeking uses pointer events and `touch-none`.
- No `canplay` gate is used.

## Design note

The spec asks for both a tiny spinning circular cover and a visible, usable YouTube player. Those goals conflict when the video itself must remain accessible for controls and ads. This build keeps the actual YouTube surface visible at 16:9 and uses a separate decorative spinning vinyl in the glass controls.
# 90s-india-radio
