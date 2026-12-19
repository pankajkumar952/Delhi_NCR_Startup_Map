# North India Companies Map

An interactive map and directory of companies across Delhi, Haryana, Punjab, Uttar Pradesh, Rajasthan, Himachal Pradesh, Uttarakhand, Chandigarh, and Jammu & Kashmir. The curated dataset includes official company websites and sources where available; it is not an exhaustive registry.

The site uses vanilla JavaScript, CSS, Vite, Leaflet, and Supabase Auth. Company and news data are currently loaded as JavaScript globals from `data/companies.js` and `data/news.js`; `data/companies.json` and `data/news.json` are maintained as parallel human-readable datasets. The browser does not fetch those JSON files at runtime.

## Features

- Interactive Leaflet map with clustered company markers, search, filters, and a company directory.
- Company details, official employer career links, news panel, and responsive mobile layouts.
- A careers finder for 21 curated employer portals across Delhi NCR and North India. It links to employer pages rather than presenting unverified or estimated vacancies; each employer controls its live listings. Focus filters group employers by profile and do not verify specific role categories.
- Supabase email/password registration and login, persisted sessions, sign out, and optional Google OAuth.

## Requirements

- Node.js 20.19+ or 22.12+ and npm.
- A Supabase project for real authentication. The map can be built and previewed without Supabase credentials, but account actions remain unavailable until configured.

## Local development

1. Install dependencies:

   ```sh
   npm install
   ```

2. Copy `.env.example` to `.env` and set the Supabase project URL and public anon/publishable key:

   ```dotenv
   VITE_SUPABASE_URL=https://your-project.supabase.co
   VITE_SUPABASE_ANON_KEY=your-public-anon-or-publishable-key
   ```

   These are browser-visible public values. **Never put a Supabase service-role key or other secret in a `VITE_` variable.**

3. In the Supabase dashboard, enable Email authentication. For email confirmation, configure the site URL and redirect allowlist to include your local URL (normally `http://localhost:5174`; use the port Vite prints if it selects another one) and your production domain. To use Google sign-in, enable the Google provider in Supabase and configure its OAuth client credentials and callback URL there.

4. Start the Vite development server:

   ```sh
   npm start
   ```

   Open the URL printed by Vite (normally `http://localhost:5174`; if that port is in use, Vite selects the next available one).

## Build, tests, and preview

```sh
npm test       # Run the authentication service unit tests
npm run build  # Create the production site in dist/
npm run preview
```

The build produces a static site in `dist/`. Vercel can deploy it using `npm run build` as the build command and `dist` as the output directory. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` as Vercel project environment variables for Preview and Production deployments, then redeploy.

## Data and deployment notes

- `data/companies.js` and `data/news.js` are included on the page and expose `window.STARTUP_COMPANIES` and `window.STARTUP_NEWS`; they are not requested with the browser `fetch()` API.
- `data/careers.js` maps selected employers to their career pages. The careers finder reports portal counts, not job-opening counts; openings and location availability can change on each employer’s site. Company submissions may optionally include an HTTP(S) careers URL, but submissions exist only in the current browser session.
- `data/companies.json` and `data/news.json` are companion source files. Keep them synchronized with the JavaScript datasets when editing records.
- `npm test` currently covers the Supabase authentication wrapper. There is no automated end-to-end browser suite.
- Authentication users and sessions are managed by Supabase. Company submissions, sponsored-post submissions, and alert signups are front-end demonstrations and are not persisted to a server. Sponsored placement prices are examples only; there is no payment integration.
- Leaflet libraries are bundled by Vite. External map tiles and the optional Google font stylesheet still require network access.

## Project structure

```text
index.html
css/style.css
js/app.js
js/auth.js
data/companies.js
data/companies.json
data/careers.js
data/news.js
data/news.json
tests/auth.test.js
package.json
```

## License

MIT
