# 📍 North India Companies Map

### Explore Companies. Discover Startups. Find Opportunities.

<p align="center">
  <a href="https://delhi-ncr-startup-map-phi.vercel.app/">
    <img src="https://img.shields.io/badge/🚀_LIVE_DEMO-Visit_Website-00C853?style=for-the-badge" alt="Live Demo"/>
  </a>
  <img src="https://img.shields.io/badge/JavaScript-Vanilla-yellow?style=for-the-badge&logo=javascript" alt="JavaScript"/>
  <img src="https://img.shields.io/badge/Vite-Build_Tool-646CFF?style=for-the-badge&logo=vite" alt="Vite"/>
  <img src="https://img.shields.io/badge/Leaflet-Interactive_Maps-199900?style=for-the-badge&logo=leaflet" alt="Leaflet"/>
  <img src="https://img.shields.io/badge/Supabase-Authentication-3FCF8E?style=for-the-badge&logo=supabase" alt="Supabase"/>
  <img src="https://img.shields.io/badge/License-MIT-blue?style=for-the-badge" alt="MIT License"/>
</p>

---

## 🌐 Live Demo

**Explore the application:** 

### 👉 [North India Companies Map – Live Website](https://delhi-ncr-startup-map-phi.vercel.app/)

Discover companies, explore startup locations, access official career portals, and browse company-related news through an interactive map and directory.

---

## 📖 About The Project

**North India Companies Map** is an interactive company discovery and career exploration platform designed to bring North India's startup ecosystem and business landscape together in one place.

The platform combines interactive geographical mapping, curated company information, official employer websites, career resources, and company-related news into a single user-friendly experience.

Instead of searching across multiple websites, users can explore companies geographically, discover business hubs, filter organizations, and navigate directly to official employer career pages.

The project focuses on making company discovery and career exploration easier, more organized, and more accessible.

---

## ✨ Features

### 🗺️ Interactive Company Discovery
- Interactive geographical map powered by Leaflet.
- Clustered markers for organized company visualization.
- Search companies by name and relevant keywords.
- Filter companies based on available information.
- Switch between map and grid views.
- Explore companies through an organized directory.

### 🏢 Company Directory
- Curated startup and company profiles.
- Company website links.
- Company locations and business information where available.
- Founder, sector, stage, and team information where available.
- Direct access to official company websites.

### 💼 Careers Finder
- 21 curated employer career portals across Delhi NCR and North India.
- Direct links to official recruitment websites.
- Employer focus filters for different professional profiles.
- Easy access to company-controlled job listings.

**Note:** Career portal counts represent employer websites, not actual job vacancies. The platform does not claim that a particular employer currently has an opening or verifies specific role categories through its focus filters.

### 📰 Company News
- Dedicated company news section.
- Curated industry and startup updates.
- Structured news dataset.
- Easy-to-maintain news records.

### 🔐 User Authentication
Integrated with Supabase Authentication.

- Email and password registration.
- Secure login and logout.
- Persistent user sessions.
- Optional Google OAuth.
- Authentication-based user experience.

### 📌 Startup Submission
- Submit a company for consideration.
- Provide company website and description.
- Optionally submit official careers links.
- Include company stage and contact information.

### 📢 Startup Promotion
- Startup promotion interface.
- Example sponsored placement options.
- Company and promotional post details.

*Submission and promotion interfaces are frontend demonstrations and do not currently persist data or process payments.*

### 📩 Job Alerts
- Job alert signup interface.
- Career discovery-oriented user experience.

*Alert signups are currently frontend demonstrations and are not saved to a backend.*

### 📱 Responsive Design
- Desktop-friendly interface.
- Mobile-responsive layouts.
- Organized navigation.
- User-friendly company browsing experience.

---

## 🌍 Regions Covered

The platform is designed to cover nine North Indian regions:

| Region | Coverage |
|---|---|
| Delhi | Delhi |
| Haryana | Gurugram, Faridabad and more |
| Punjab | Major business locations |
| Uttar Pradesh | Major business locations |
| Rajasthan | Major business locations |
| Himachal Pradesh | Major business locations |
| Uttarakhand | Major business locations |
| Chandigarh | Chandigarh |
| Jammu & Kashmir | Major business locations |

*The company database is curated and is not an exhaustive registry of all businesses in these regions.*

---

## 🛠️ Technology Stack

| Technology | Usage |
|---|---|
| HTML5 | Application structure |
| CSS3 | Styling and responsive UI |
| JavaScript | Frontend functionality |
| Vite | Development and build tooling |
| Leaflet.js | Interactive maps |
| Supabase | Authentication and sessions |
| JSON | Companion data storage |
| npm | Package management |
| Vercel | Cloud deployment |

---

## 🏗️ Project Architecture

The application uses a lightweight frontend architecture with JavaScript-based runtime datasets.

```text
North-India-Companies-Map/
│
├── index.html
│
├── css/
│   └── style.css
│
├── js/
│   ├── app.js
│   └── auth.js
│
├── data/
│   ├── companies.js
│   ├── companies.json
│   ├── careers.js
│   ├── news.js
│   └── news.json
│
├── tests/
│   └── auth.test.js
│
├── .env.example
├── .gitignore
├── package.json
└── README.md
```

### Data Management

The application loads JavaScript datasets directly into the page.

**Company dataset**

`data/companies.js`

Exposes:

```javascript
window.STARTUP_COMPANIES
```

**News dataset**

`data/news.js`

Exposes:

```javascript
window.STARTUP_NEWS
```

**Career dataset**

`data/careers.js`

Contains selected employer career-page mappings.

**JSON companion datasets**

- `data/companies.json`
- `data/news.json`

These files are maintained as human-readable companion datasets and are not fetched by the browser at runtime.

Keep the JavaScript and JSON datasets synchronized when modifying company or news records.

---

## 🚀 Installation & Local Setup

### Prerequisites

Install the following:

- Node.js 20.19+ or 22.12+
- npm
- Visual Studio Code (recommended)
- Supabase account (for authentication)

### Step 1: Clone Repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
```

```bash
cd North-India-Companies-Map
```

### Step 2: Install Dependencies

```bash
npm install
```

### Step 3: Configure Environment Variables

Create a `.env` file in the root directory.

Add your Supabase project credentials:

```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-public-anon-or-publishable-key
```

Replace the placeholder values with your actual Supabase credentials.

**Security:**
- Never upload `.env` to GitHub.
- Never expose your Supabase service-role key.
- Use only public anon/publishable credentials in frontend environment variables.

### Step 4: Configure Supabase

1. Open your Supabase dashboard.
2. Enable Email authentication.
3. Configure your Site URL.
4. Add the local development URL to the redirect allowlist.

```text
http://localhost:5174
```

For Google authentication, enable the Google provider and configure the OAuth client credentials and callback URL in Supabase.

### Step 5: Start Development Server

```bash
npm start
```

Open the local URL provided by Vite.

Default:

```text
http://localhost:5174
```

---

## 🧪 Testing & Production Build

Run authentication unit tests:

```bash
npm test
```

Create the production build:

```bash
npm run build
```

Preview the production build:

```bash
npm run preview
```

The production-ready static files are generated in:

```text
dist/
```

**Testing note:** The current test suite covers the Supabase authentication wrapper. Automated end-to-end browser testing is not currently included.

---

## ☁️ Deployment – Vercel

The application is deployed using Vercel.

**Live URL:**

https://delhi-ncr-startup-map-phi.vercel.app/

### Vercel Configuration

| Configuration | Value |
|---|---|
| Framework | Vite |
| Build Command | `npm run build` |
| Output Directory | `dist` |
| Install Command | `npm install` |

### Environment Variables

Configure these variables in Vercel Project Settings:

```env
VITE_SUPABASE_URL
VITE_SUPABASE_ANON_KEY
```

Add them to Preview and Production environments.

After configuration, redeploy the application and update the Supabase redirect allowlist with the production domain.

---

## ⚠️ Current Limitations

| Functionality | Status |
|---|---|
| Interactive map | Implemented |
| Company directory | Implemented |
| Company search and filters | Implemented |
| Map and grid views | Implemented |
| Employer career portals | 21 curated portals |
| Company news | Implemented |
| Supabase authentication | Integrated |
| Google OAuth | Optional configuration |
| Company submission backend | Not implemented |
| Sponsored post backend | Not implemented |
| Payment integration | Not implemented |
| Persistent job alerts | Not implemented |
| Automated E2E tests | Not implemented |

Company submissions, sponsored posts, and alert signups currently operate as frontend demonstrations. They are not persisted to a server.

Sponsored placement prices are examples only. There is no payment integration.

External map tiles and the optional Google Fonts stylesheet require an internet connection. Leaflet libraries are bundled with Vite.

---

## 🔮 Future Roadmap

- [ ] Backend-powered company database.
- [ ] Admin dashboard for company management.
- [ ] Persistent company submissions.
- [ ] Advanced company and location filters.
- [ ] Company verification system.
- [ ] Real job-opening integration.
- [ ] Personalized job alerts.
- [ ] Saved companies and bookmarks.
- [ ] Company analytics dashboard.
- [ ] Automated end-to-end testing.
- [ ] Improved data freshness and verification.

---

## 🎯 Project Vision

The vision behind North India Companies Map is to create a centralized digital platform for exploring the regional business ecosystem.

By combining geographical discovery, curated company information, and authentic employer career resources, the platform aims to help students, professionals, job seekers, and entrepreneurs discover companies and explore opportunities more efficiently.

---

## 👨‍💻 Developed By

**Er. Pankaj Kumar**

---

## 📜 License

This project is licensed under the MIT License.

---

## ⭐ Support the Project

If you find this project useful:

- ⭐ Star this repository.
- 🔗 Share the live application.
- 🐛 Report issues and suggest improvements.
- 🤝 Contribute to the project.

### 🚀 Explore North India. Discover Companies. Find Opportunities.

**Built with ❤️ by Er. Pankaj Kumar.**

[🌐 Open Live Website](https://delhi-ncr-startup-map-phi.vercel.app/)
