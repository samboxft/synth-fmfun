# RadioFusion

Hybrid web radio station that combines:

- YouTube playlist playback (for your royalty-free catalog playlists)
- AI music generation with Lyria via Gemini API
- One dashboard/player flow with like/dislike preference feedback
- Auto mode that alternates between playlist tracks and generated songs

## Important security note

Your message included exposed API keys. Rotate/revoke those keys immediately in Google Cloud and use a new key in `.env`. Never commit keys to git.

## Features

- Genre picker
- Prompt-based AI song creation
- YouTube playlist source loading
- Like/dislike feedback stored in browser local storage
- Preference-weighted default prompt behavior
- Auto station mode

## Local run

1. Install dependencies:
   - `npm install`
2. Create `.env` from `.env.example` and set:
   - `GEMINI_API_KEY=...`
   - `YOUTUBE_API_KEY=...`
3. Start:
   - `npm run dev`
4. Open:
   - `http://localhost:3000`

## Deploy online (Render quick path)

1. Push this project to GitHub.
2. Create a new Web Service on [Render](https://render.com/).
3. Build command: `npm install`
4. Start command: `npm start`
5. Add environment variables:
   - `GEMINI_API_KEY`
   - `YOUTUBE_API_KEY`
   - `LYRIA_MODEL` (optional, default is `lyria-3-pro-preview`)
6. Deploy and use your Render URL.

### One-click deploy from `render.yaml`

1. Push this repo to GitHub.
2. In Render, choose **New +** -> **Blueprint**.
3. Select this repository.
4. Render auto-detects `render.yaml` and creates the service.
5. Add secret values when prompted:
   - `GEMINI_API_KEY`
   - `YOUTUBE_API_KEY`
6. Open `<your-render-url>/api/health` and confirm:
   - `"ok": true`
   - `"providerConfigured": true`
   - `"youtubeConfigured": true`

## Notes on royalty-free sourcing

This app can play any public YouTube playlist ID you provide. Ensure your chosen playlist is actually licensed for your usage (for example, your own uploads, Creative Commons, or properly licensed tracks). The app cannot legally verify licensing status automatically.

## New auto features

- `Auto Build + Play YouTube`: searches YouTube for `"<genre> royalty free music playlist"` and starts the first playlist.
- `Inject AI Into Now Playing`: auto-creates an AI prompt that includes `indie, pop, rock, alternative, contemporary`, then plays that generated track immediately.
