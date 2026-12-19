# 🗺️ North India Companies Map

### Discover. Explore. Connect. Find Opportunities.

An interactive, location-based company discovery platform that brings businesses, startups, employers, and career resources across **North India** together in one place.

Explore companies on an interactive map, discover official websites, access employer career portals, and stay informed through a curated company news directory.

Built to make company discovery and career exploration simpler, smarter, and more accessible.

---

## ✨ Key Features

### 🗺️ Interactive Company Map
- Explore companies across nine North Indian regions.
- Interactive maps powered by Leaflet.
- Clustered company markers for a cleaner map experience.
- Search companies by name and explore their locations.
- Filter companies and browse the complete directory.

### 🏢 Company Directory
- Curated company and startup listings.
- Company profiles with available details.
- Direct links to official company websites.
- Official employer career-page links.
- Location-based company discovery.

### 💼 Careers Finder
- Access **21 curated employer career portals** across Delhi NCR and North India.
- Explore official recruitment and career pages.
- Discover employers using profile-based focus filters.
- Navigate directly to company-controlled job listings.

**Important:** The platform links to official employer portals rather than displaying unverified job vacancies. Actual openings, eligibility, and location availability are determined by each employer.

### 📰 Company News
- Dedicated news section.
- Curated company-related updates.
- Organized news dataset for easy maintenance.

### 🔐 Authentication System
Powered by Supabase Authentication.

- Email and password registration.
- Secure user login.
- Persistent authentication sessions.
- Sign out functionality.
- Optional Google OAuth authentication.

### 📱 Responsive User Interface
- Desktop-friendly dashboard.
- Mobile-responsive layouts.
- Clean navigation and accessible content.
- Optimized company discovery experience.

---

## 🌍 Regions Covered

Explore companies across these nine North Indian regions:

| Region | Coverage |
|---|---|
| Delhi | Delhi |
| Haryana | Gurugram, Faridabad and other areas |
| Punjab | Major cities and business locations |
| Uttar Pradesh | Major cities and business locations |
| Rajasthan | Major cities and business locations |
| Himachal Pradesh | Major cities and business locations |
| Uttarakhand | Major cities and business locations |
| Chandigarh | Chandigarh |
| Jammu & Kashmir | Major cities and business locations |

*The dataset is curated and continuously maintainable, not an exhaustive company registry.*

---

## 🛠️ Technology Stack

| Technology | Purpose |
|---|---|
| HTML5 | Application structure |
| CSS3 | Styling and responsive layouts |
| JavaScript (Vanilla) | Application logic and interactions |
| Vite | Development server and build tooling |
| Leaflet.js | Interactive mapping |
| Supabase Auth | User registration and authentication |
| JavaScript Data Modules | Company, news and careers datasets |
| JSON | Human-readable companion datasets |
| npm | Dependency management |

---

## 📂 Project Structure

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

---

## 🚀 Getting Started

Follow these steps to run the project locally.

### 1. Prerequisites

Make sure you have installed:

- Node.js 20.19+ or 22.12+
- npm
- A code editor such as Visual Studio Code
- A Supabase account (for real authentication)

### 2. Clone the Repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
```

```bash
cd North-India-Companies-Map
```

### 3. Install Dependencies

```bash
npm install
```

### 4. Configure Environment Variables

Create a `.env` file in the project root.

Copy the configuration from `.env.example`:

```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-public-anon-or-publishable-key
```

Replace the placeholder values with your Supabase project credentials.

**Security Notice:**
- Use only the public anon/publishable key in browser-facing environment variables.
- Never expose your Supabase service-role key or other private credentials.
- Keep your `.env` file out of GitHub.

### 5. Configure Supabase Authentication

In your Supabase dashboard:

1. Open Authentication.
2. Enable Email authentication.
3. Configure your Site URL.
4. Add your local development URL to the redirect URL allowlist:

```text
http://localhost:5174
```

5. For Google login, enable the Google provider and configure its OAuth credentials and callback URL.

Use the actual Vite port if it selects a different one.

### 6. Start the Development Server

```bash
npm start
```

Open the URL displayed in your terminal.

Default local URL:

```text
http://localhost:5174
```

---

## 🧪 Testing & Production Build

### Run Authentication Tests

```bash
npm test
```

Runs the authentication service unit tests.

### Create Production Build

```bash
npm run build
```

The optimized production files will be generated inside:

```text
dist/
```

### Preview Production Build

```bash
npm run preview
```

**Note:** Automated end-to-end browser testing is not currently included. The existing test suite covers the Supabase authentication wrapper.

---

## ☁️ Deployment with Vercel

The project supports static deployment using Vercel.

### Deployment Configuration

| Setting | Value |
|---|---|
| Framework | Vite |
| Build Command | `npm run build` |
| Output Directory | `dist` |
| Install Command | `npm install` |

### Environment Variables

Add the following variables in Vercel:

```env
VITE_SUPABASE_URL
VITE_SUPABASE_ANON_KEY
```

Configure them for Preview and Production environments, then redeploy.

Update your Supabase Site URL and redirect allowlist with your production domain.

---

## 📊 Data Architecture

The application uses JavaScript datasets as its runtime data source.

### Company Data
`data/companies.js`

Exposes:

```javascript
window.STARTUP_COMPANIES
```

### News Data
`data/news.js`

Exposes:

```javascript
window.STARTUP_NEWS
```

### Careers Data
`data/careers.js`

Contains selected employer career-page mappings for the careers finder.

### JSON Companion Files

```text
data/companies.json
data/news.json
```

These files are maintained as human-readable companion datasets.

**Important implementation details:**
- The browser does not fetch the companion JSON files at runtime.
- JavaScript datasets are loaded directly by the application.
- Keep the JavaScript and JSON datasets synchronized when updating company or news records.
- Careers portal counts represent employer portals, not available job vacancies.

---

## ⚠️ Current Limitations

Transparency matters. Here are the current implementation boundaries:

| Feature | Current Status |
|---|---|
| Interactive company map | Implemented |
| Company search and filters | Implemented |
| Company directory | Implemented |
| Employer career links | 21 curated portals |
| Company news panel | Implemented |
| Email/password authentication | Supabase integration |
| Google OAuth | Optional configuration |
| Company submission persistence | Browser-session demonstration only |
| Sponsored post persistence | Browser-session demonstration only |
| Alert signup persistence | Browser-session demonstration only |
| Payment integration | Not implemented |
| Automated E2E testing | Not implemented |

Company submissions, sponsored-post submissions, and alert signups are not persisted to a backend. Sponsored placement prices are illustrative examples only.

External map tiles and the optional Google Fonts stylesheet require an internet connection. Leaflet libraries are bundled with the Vite application.

---

## 🔮 Future Improvements

Potential directions for future development:

- [ ] Backend-powered company data management.
- [ ] Persistent company submissions.
- [ ] Advanced location-based search.
- [ ] Company profile enrichment.
- [ ] Real-time job opportunity integration.
- [ ] User bookmarks and saved companies.
- [ ] Personalized job alerts.
- [ ] Admin dashboard for company management.
- [ ] Automated end-to-end testing.
- [ ] Improved company verification and data freshness.

---

## 🎯 Project Vision

The goal of North India Companies Map is to create a centralized discovery platform where users can explore companies, understand the regional business landscape, and access authentic employer career resources.

By combining interactive mapping, structured company information, and official recruitment portals, the project aims to bridge the gap between company discovery and career exploration.

---

## 👨‍💻 Developer

**Er. Pankaj Kumar**

B.Tech – Computer Science & Engineering

Interested in Full Stack Development, Java, Artificial Intelligence, and building practical technology solutions.

---

## 📜 License

This project is licensed under the **MIT License**.

You are welcome to explore, learn from, and contribute to the project in accordance with the license terms.

---

### ⭐ Support the Project

If you find this project useful:

- Give the repository a ⭐ on GitHub.
- Share it with developers and job seekers.
- Suggest improvements and report issues.
- Contribute to making company discovery easier across North India.

**Explore North India. Discover Companies. Find Opportunities.**

*Built with ❤️ by Er. Pankaj Kumar.*
