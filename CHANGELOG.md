# Changelog

All notable changes to the **Delhi NCR Startup Map** project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

---

## [1.3.0] - 2026-10-22

### Added
- **Live Open Roles Panel (`#live-roles-panel`)**:
  - Interactive bottom-center floating card that expands smoothly from the "View open roles" pill.
  - Real-time live open vacancies ticker with direct links to live LinkedIn job applications.
  - Reactive sync with active category, area, stage, and multi-select hiring filters.
  - Built-in minimize (`−` / `+`), dismiss (`✕`), and "See all on LinkedIn" actions.
- **Codebase Documentation**:
  - Added comprehensive JSDoc comments to complex functions across `js/app.js` (`setupMap`, `getFiltered`, `updateView`, `generateLiveJobs`, `generateLiveRolesForPanel`, `renderPins`, `renderGrid`, `openDrawer`).
- **Open Source Licensing**:
  - Added official [MIT LICENSE](LICENSE) attributed to Er. Pankaj Kumar.

### Changed
- **HTML5 Validator & Spec Hardening**:
  - Encoded SVG data URI inside favicon link (`%3Csvg...%3E`) to prevent HTML tokenizer token corruption.
  - Resolved duplicate landmark violation by ensuring a single valid `<main>` element (`#grid-view`) exists per page.
  - Refactored heading levels to enforce semantic hierarchy: single top-level `<h1>` for the primary branding, with modal and sub-view titles utilizing `<h2>`.
  - Replaced all inline styles across grid headers, statistics badges, drawer labels, and tech stack dots with modular utility classes in `css/style.css`.
  - Added accessible names (`aria-label`) to landmark elements, search inputs, filter dropdowns, and form fields.
  - Added `autocomplete="current-password"` to auth password input.
  - Scanned with `html-validate`, achieving **0 errors and 0 warnings**.

---

## [1.2.0] - 2026-10-21

### Added
- **Real-Time Hiring Matrix Toolbar**:
  - Added interactive hiring filter drawer with instant shortlisting by functional discipline (Engineering, Data & AI, Product, Design, Sales & Marketing, Operations, Other).
  - Added seniority level filtering (Fresher, Junior, Mid, Senior, Lead, Unspecified).
  - Added posting freshness filter options (3 days, 2 weeks, 1 month).
- **Developer Portfolio Modal**:
  - Added interactive portfolio modal for Er. Pankaj Kumar featuring a nomad mindset bio, verified contact actions, social links, resume preview, and direct hiring proposal form.
  - Filterable tech stack section with category pills (Frontend, Backend, Design, Tools).
- **Floating Developer Card**:
  - Added bottom-left persistent badge with developer avatar, online status indicator, and one-click access to portfolio and hire flows.
- **Job Alerts Subscription Popup**:
  - Added Delhi NCR Circle job alerts subscription card with form fields for current position, company, and email.

### Changed
- **Header & Navigation Redesign**:
  - Restructured top navigation into a compact layout matching the Bangalore Startup Map reference design.
  - Decoupled secondary actions into a floating sub-toolbar row containing "Sign in" and "News" pill triggers.

---

## [1.1.0] - 2026-10-21

### Added
- **Dedicated Submit a Startup Flow**:
  - Added full `/submit` view (`#submit-page-view`) with validation for company name, website, one-line tagline, stage selection, and careers URL.
  - Included footer links for quick navigation across Delhi NCR hubs (DLF Cyber City, Sector 62 Noida, Aerocity, Okhla, etc.) and industry sectors.
- **Slide-Over Company Detail Drawer**:
  - Added slide-out inspection drawer displaying company brand logo, city badge, stage, sector, team size, founder names, description, and tags.
  - Integrated procedural live job feed ticker with localized salary ranges, seniority labels, and remote/hybrid work designations.
- **Directory Grid View**:
  - Added full-width responsive company cards view alternative to the interactive map.
  - Integrated bidirectional "📍 Map" cross-navigation to automatically pan and open details for any card.
- **Live News Rail**:
  - Added real-time right-hand rail displaying NCR venture capital, fundraises, startup launches, and tech news with client-side pagination.

### Changed
- **Geospatial & Map Enhancements**:
  - Switched map tile provider to ESRI World Street Map with clear English labels, zero watermarks, and smooth rendering.
  - Clamped pan boundaries strictly to the Delhi NCR bounding box coordinates `[27.9, 76.7]` to `[28.95, 77.85]`.
  - Configured intelligent MarkerCluster grouping with dynamic cluster radii matching zoom depth.

---

## [1.0.0] - 2026-10-21

### Initial Release
- **Delhi NCR Startup Ecosystem Map**:
  - Interactive map built with Vanilla JavaScript, Leaflet.js, and Leaflet.markercluster.
  - Dataset of 134+ verified companies across Gurugram, Noida, Delhi, Faridabad, and Ghaziabad.
  - Comprehensive categorization across IT Services, Non-IT / Industrial Enterprises, Global MNCs, Startups, Unicorns, and Venture Capital funds.
  - Fast client-side search across company names, sectors, founder names, and tags.
