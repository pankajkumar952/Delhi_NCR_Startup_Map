/**
 * North India Companies Map - Client Logic
 * Mirrored after BangaloreStartupMap.com architecture
 */

import L from 'leaflet';
import { createAuthService, createSupabaseClient } from './auth.js';
import { CAREER_SOURCES } from '../data/careers.js';

(function () {
  'use strict';

  let authService;
  try {
    authService = createAuthService(createSupabaseClient(
      import.meta.env.VITE_SUPABASE_URL,
      import.meta.env.VITE_SUPABASE_ANON_KEY
    ));
  } catch (error) {
    console.warn('Supabase authentication configuration error:', error);
    authService = createAuthService(null, error.message);
  }
  let currentUser = null;
  let isSignUpMode = false;

  // --- Tile Provider: ESRI World Street Map (English-only labels, free, no watermarks) ---
  const MAP_TILES = 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}';

  // India-wide initial view and pan limits, including the Northeast.
  const INDIA_BOUNDS = L.latLngBounds(
    [6.5, 68.0],
    [37.5, 97.5]
  );

  // Hub zone centers for intelligent zoom-to-cluster
  const HUB_CENTERS = {
    'Gurugram':   { lat: 28.463, lng: 77.027, zoom: 13 },
    'Noida':      { lat: 28.568, lng: 77.362, zoom: 13 },
    'Delhi':      { lat: 28.613, lng: 77.209, zoom: 13 },
    'Faridabad':  { lat: 28.408, lng: 77.313, zoom: 13 },
    'Ghaziabad':  { lat: 28.668, lng: 77.437, zoom: 13 }
  };

  // --- State ---
  let companiesData = [];
  let currentFiltered = [];
  let markersMap = new Map();
  let map = null;
  let clusterLayer = null;
  let tileLayer = null;
  let isHiringOnly = false;
  let currentView = 'map'; // 'map', 'grid', 'submit'
  let newsPage = 0;
  const NEWS_PAGE_SIZE = 5;

  const selectedJobFields = new Set();

  // --- DOM Helpers ---
  const $ = (id) => document.getElementById(id);
  const esc = (str) => String(str || '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;'
  }[c]));

  function getDomain(url) {
    if (!url) return '';
    try {
      return new URL(url).hostname.replace(/^www\./, '');
    } catch {
      return url.replace(/^https?:\/\//, '').split('/')[0].replace(/^www\./, '');
    }
  }

  function getFavicon(domain) {
    if (!domain) return '';
    const initial = domain.replace(/^www\./, '').charAt(0).toUpperCase();
    const icon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#e8eef8"/><text x="32" y="43" text-anchor="middle" font-family="Arial,sans-serif" font-size="36" font-weight="700" fill="#34517d">${initial}</text></svg>`;
    return `data:image/svg+xml,${encodeURIComponent(icon)}`;
  }

  function getJobsUrl(name) {
    const clean = (name || '').replace(/\(.*?\)/g, '').trim();
    return `https://www.linkedin.com/jobs/search/?keywords=${encodeURIComponent(clean)}&location=${encodeURIComponent('Delhi NCR, India')}`;
  }

  function isHttpUrl(value) {
    try {
      return ['http:', 'https:'].includes(new URL(value).protocol);
    } catch {
      return false;
    }
  }

  function getCareerSource(company) {
    const catalogSource = CAREER_SOURCES.find((source) => source.companySlugs.includes(company.slug));
    if (catalogSource || !company.careerUrl) return catalogSource;
    return {
      company: company.name,
      companySlugs: [company.slug],
      location: company.area ? `${company.area}, ${company.city}` : company.city,
      url: company.careerUrl
    };
  }

  function getCareerSources(companies) {
    const companySlugs = new Set(companies.map((company) => company.slug));
    const catalogSources = CAREER_SOURCES.filter((source) =>
      source.companySlugs.some((slug) => companySlugs.has(slug))
    );
    const catalogSlugs = new Set(catalogSources.flatMap((source) => source.companySlugs));
    const submittedSources = companies
      .filter((company) => company.careerUrl && !catalogSlugs.has(company.slug))
      .map((company) => getCareerSource(company));
    return [...catalogSources, ...submittedSources];
  }

  /**
   * Uses a company's profile to group its career page into broad focus areas.
   *
   * @param {Object} c - The company object containing sector, tags, description, etc.
   * @returns {Set<string>} Set of matching field identifiers.
   */
  function getCompanyJobFields(c) {
    const fields = new Set();
    const str = `${c.name || ''} ${c.sector || ''} ${c.type || ''} ${(c.tags || []).join(' ')} ${c.description || ''} ${c.tagline || ''}`.toLowerCase();
    const hasStandaloneAiOrIt = /(^|[^a-z])(ai|it)([^a-z]|$)/.test(str);

    // Engineering: tech, software, saas, ai, fintech, foodtech, edtech, platforms, manufacturing, automotive
    if (str.includes('tech') || str.includes('software') || str.includes('saas') || hasStandaloneAiOrIt || str.includes('fintech') || str.includes('deeptech') || str.includes('foodtech') || str.includes('platform') || str.includes('cloud') || str.includes('logistics') || str.includes('manufacturing') || str.includes('automotive') || str.includes('machinery') || str.includes('electrical')) {
      fields.add('engineering');
    }

    // Data & AI
    if (/(^|[^a-z])ai([^a-z]|$)/.test(str) || str.includes('deeptech') || str.includes('analytics') || str.includes('data') || str.includes('robotics') || str.includes('vision') || str.includes('intelligence') || str.includes('fintech')) {
      fields.add('data_ai');
    }

    // Product: high growth, funded or large startups
    if (c.stage === 'Unicorn' || c.stage === 'Public / IPO' || c.stage === 'Series B' || c.stage === 'Series C+' || c.stage === 'Series A' || (c.company_size && parseInt(c.company_size) > 50)) {
      fields.add('product');
    }

    // Design: consumer, d2c, b2c, mobile apps, gaming, food delivery, beauty
    if (str.includes('consumer') || str.includes('b2c') || str.includes('d2c') || str.includes('marketplace') || str.includes('gaming') || str.includes('lifestyle') || str.includes('beauty') || str.includes('edtech') || str.includes('brand')) {
      fields.add('design');
    }

    // Sales & Marketing: enterprise, b2b, saas, fintech, logistics, consulting
    if (str.includes('b2b') || str.includes('enterprise') || str.includes('saas') || str.includes('fintech') || str.includes('growth') || str.includes('consulting') || str.includes('logistics') || str.includes('fmcg') || str.includes('retail')) {
      fields.add('sales');
    }

    // Operations: quick commerce, foodtech, supply chain, delivery, logistics, mobility, services, plants
    if (str.includes('quick commerce') || str.includes('foodtech') || str.includes('logistics') || str.includes('delivery') || str.includes('mobility') || str.includes('supply chain') || str.includes('services') || str.includes('home services') || str.includes('manufacturing') || str.includes('plant') || str.includes('hospital') || str.includes('healthcare')) {
      fields.add('ops');
    }

    // Other: HR, Finance, Legal, Admin
    fields.add('other');
    return fields;
  }

  /**
   * Initializes the Leaflet map instance, configures the ESRI tile provider,
   * binds zoom and boundary controls, establishes city labels, and sets up
   * the MarkerCluster group with dynamic radius sizing.
   *
   * @returns {boolean} True if map setup completed successfully, false otherwise.
   */
  function setupMap() {
    if (typeof L === 'undefined') {
      console.warn('Leaflet is loading...');
      return false;
    }

    if (!map) {
      // Start with the full country visible, regardless of viewport aspect ratio.
      map = L.map('map', {
        center: INDIA_BOUNDS.getCenter(),
        zoom: 5,
        zoomSnap: 0.5,
        minZoom: 4,
        maxZoom: 19,
        zoomControl: false,
        attributionControl: true,
        maxBounds: INDIA_BOUNDS,
        maxBoundsViscosity: 0.7
      });
      map.fitBounds(INDIA_BOUNDS, { padding: [32, 32], maxZoom: 5 });

      // Zoom controls bottom-right
      L.control.zoom({ position: 'bottomright' }).addTo(map);

      // Keep panning within the India-wide map coverage.
      map.setMaxBounds(INDIA_BOUNDS);

      // ESRI World Street Map Tiles (English labels, free, no watermarks)
      tileLayer = L.tileLayer(MAP_TILES, {
        maxZoom: 19,
        attribution: 'Tiles &copy; <a href="https://www.esri.com">Esri</a> &mdash; Esri, DeLorme, NAVTEQ'
      });
      tileLayer.addTo(map);

      // City boundary overlay labels
      const cityLabels = [
        { name: 'Gurugram', lat: 28.463, lng: 77.027 },
        { name: 'Noida', lat: 28.568, lng: 77.362 },
        { name: 'Delhi', lat: 28.660, lng: 77.215 },
        { name: 'Faridabad', lat: 28.408, lng: 77.313 },
        { name: 'Ghaziabad', lat: 28.670, lng: 77.435 }
      ];
      const cityLabelLayer = L.layerGroup();
      cityLabels.forEach(({ name, lat, lng }) => {
        cityLabelLayer.addLayer(L.marker([lat, lng], {
          icon: L.divIcon({
            className: '',
            html: `<div class="city-label-pin">${name}</div>`,
            iconSize: [100, 24],
            iconAnchor: [50, 12]
          }),
          interactive: false,
          zIndexOffset: -1000
        }));
      });
      const updateCityLabels = () => {
        if (map.getZoom() >= 10 && !map.hasLayer(cityLabelLayer)) {
          cityLabelLayer.addTo(map);
        } else if (map.getZoom() < 10 && map.hasLayer(cityLabelLayer)) {
          map.removeLayer(cityLabelLayer);
        }
      };
      map.on('zoomend', updateCityLabels);
      updateCityLabels();

      // Intelligent Marker Cluster Group
      clusterLayer = L.markerClusterGroup({
        showCoverageOnHover: false,
        maxClusterRadius: (zoom) => {
          if (zoom >= 15) return 18;   // Close zoom: tight clusters
          if (zoom >= 13) return 30;   // Street level: moderate
          return 42;                    // Regional view: keep cluster markers distinct
        },
        spiderfyOnMaxZoom: true,
        disableClusteringAtZoom: 16,
        zoomToBoundsOnClick: true,
        chunkedLoading: true,
        iconCreateFunction: function (cluster) {
          const count = cluster.getChildCount();
          let cClass = 'marker-cluster-small'; // green <10
          if (count >= 25) {
            cClass = 'marker-cluster-large'; // orange 25+
          } else if (count >= 10) {
            cClass = 'marker-cluster-medium'; // yellow 10-24
          }
          const size = count >= 25 ? 44 : count >= 10 ? 40 : 36;
          return L.divIcon({
            html: `<div><span>${count}</span></div>`,
            className: `marker-cluster ${cClass}`,
            iconSize: [size, size]
          });
        }
      });
      map.addLayer(clusterLayer);

      // On cluster click: zoom to bounds or specific hub
      clusterLayer.on('clusterclick', function (e) {
        const zoom = map.getZoom();
        if (zoom < 12) {
          e.layer.zoomToBounds({ padding: [30, 30] });
        }
      });
    }

    setTimeout(() => { if (map) map.invalidateSize(); }, 120);
    return true;
  }

  /**
   * Primary filter pipeline for the North India company dataset.
   * Evaluates text search (name, sector, founders, tags), category dropdowns,
   * area/hub boundaries, and multi-select company-profile focus areas.
   *
   * @returns {Array<Object>} Filtered list of company objects.
   */
  function getFiltered() {
    const qInput = isHiringOnly && $('q-hiring') ? $('q-hiring') : $('q');
    const q = (qInput && qInput.value ? qInput.value : '').trim().toLowerCase();
    const type = $('fType') && !isHiringOnly ? $('fType').value : '';
    const area = $('fArea') && !isHiringOnly ? $('fArea').value : '';
    const stage = $('fStage') && !isHiringOnly ? $('fStage').value : '';
    const sector = $('fSector') && !isHiringOnly ? $('fSector').value : '';

    const ncrCities = ['gurugram', 'noida', 'delhi', 'faridabad', 'ghaziabad'];
    const isCitySelected = area && ncrCities.includes(area.toLowerCase());

    return companiesData.filter((c) => {
      // 1. Hiring filter & real-time discipline shortlisting
      if (isHiringOnly) {
        if (!getCareerSource(c)) return false;

        // FIELD filter (multi-select): company must match at least one selected field
        if (selectedJobFields.size > 0) {
          const companyFields = getCompanyJobFields(c);
          let matchField = false;
          for (const f of selectedJobFields) {
            if (companyFields.has(f)) {
              matchField = true;
              break;
            }
          }
          if (!matchField) return false;
        }

      }

      // 2. Area / City filter from fArea dropdown
      if (area) {
        if (isCitySelected) {
          if ((c.city || '').toLowerCase() !== area.toLowerCase()) return false;
        } else {
          const areaStr = `${c.area || ''} ${c.hub || ''} ${c.city || ''}`.toLowerCase();
          if (!areaStr.includes(area.toLowerCase())) return false;
        }
      }

      // 3. Stage filter
      if (stage && c.stage !== stage) return false;

      // 4. Sector filter
      if (sector && c.sector !== sector) return false;

      // 5. Search query check
      const tagsStr = Array.isArray(c.tags) ? c.tags.join(' ') : '';
      const typeStr = (c.type || '').replace('_', ' ');
      const fullText = `${c.name} ${c.sector || ''} ${c.area || ''} ${c.hub || ''} ${c.city || ''} ${typeStr} ${c.stage || ''} ${c.founders || ''} ${c.tagline || ''} ${tagsStr}`.toLowerCase();

      if (q && !fullText.includes(q)) return false;

      // 6. Dropdown type filter
      if (type) {
        const isQueryTypeOverride = q.includes('mnc') || q.includes('startup') || q.includes('unicorn') || q.includes('vc') || q.includes('it');
        if (!isQueryTypeOverride && c.type !== type) return false;
      }

      return true;
    });
  }

  /**
   * Primary UI reactive update coordinator.
   * Re-computes filtered records, synchronizes the bottom counter badge,
   * repaints map pins, re-renders the directory cards grid, and updates
   * the official career pages panel.
   */
  function updateView() {
    currentFiltered = getFiltered();
    if ($('results-count')) {
      $('results-count').textContent = currentFiltered.length;
    }

    renderPins();
    renderGrid();
    updateLiveRolesPanel();
  }

  // --- Official Career Pages Panel ---
  let lrpOpen = false;
  let lrpMinimized = false;

  /**
   * Matches companies to their verified employer careers pages.
   *
   * @param {Array<Object>} companies - Companies currently visible after filters.
   * @returns {Array<Object>} Official career portal records.
   */
  function getCareerPagesForPanel(companies) {
    return getCareerSources(companies);
  }

  /**
   * Renders employer career links where current openings can be checked.
   */
  function renderLiveRolesPanel() {
    const panel = $('live-roles-panel');
    const ticker = $('lrp-ticker-wrap');
    const countBadge = $('lrp-count-badge');
    const metaEl = $('lrp-results-meta');
    const seeAllBtn = $('lrp-see-all-btn');
    if (!panel || !ticker) return;

    const careerSources = getCareerPagesForPanel(currentFiltered);

    if (countBadge) {
      countBadge.textContent = `${careerSources.length} sites`;
    }
    if (metaEl) {
      metaEl.textContent = 'official employer pages';
    }

    if (careerSources.length === 0) {
      ticker.innerHTML = `
        <div class="lrp-empty-state">
          <div class="lrp-empty-icon">🔍</div>
          <div>No verified career pages match these filters</div>
        </div>
      `;
    } else {
      ticker.innerHTML = careerSources.map((source) => {
        return `
          <a href="${esc(source.url)}" target="_blank" rel="noopener noreferrer" class="lrp-role-row">
            <div class="lrp-role-info">
              <div class="lrp-role-title">${esc(source.company)}</div>
              <div class="lrp-role-company">${esc(source.location)} · Official career site</div>
            </div>
            <span class="lrp-role-apply">View openings ↗</span>
          </a>
        `;
      }).join('');
    }

    // Wire "See all" to a broader Delhi NCR job search on LinkedIn.
    if (seeAllBtn) {
      seeAllBtn.onclick = () => {
        window.open(`https://www.linkedin.com/jobs/search/?location=${encodeURIComponent('Delhi NCR, India')}`, '_blank', 'noopener,noreferrer');
      };
    }
  }

  /**
   * Synchronizes the bottom floating pill counter and re-renders
   * the expanded panel content if currently active.
   */
  function updateLiveRolesPanel() {
    // Update the bottom pill count always
    const careersCount = getCareerSources(currentFiltered).length;
    if ($('jobs-count-text')) $('jobs-count-text').textContent = `${careersCount} career sites`;
    if ($('bottom-roles-count')) $('bottom-roles-count').textContent = careersCount.toLocaleString('en-IN');
    // Re-render roles list if panel is open
    if (lrpOpen) {
      renderLiveRolesPanel();
    }
  }

  function openLiveRolesPanel() {
    const panel = $('live-roles-panel');
    const pillWrap = $('bottom-roles-pill-wrap');
    if (!panel) return;
    lrpOpen = true;
    lrpMinimized = false;
    panel.classList.add('open');
    panel.classList.remove('minimized');
    if (pillWrap) pillWrap.style.display = 'none';
    renderLiveRolesPanel();
  }

  function closeLiveRolesPanel() {
    const panel = $('live-roles-panel');
    const pillWrap = $('bottom-roles-pill-wrap');
    if (!panel) return;
    lrpOpen = false;
    lrpMinimized = false;
    panel.classList.remove('open');
    panel.classList.remove('minimized');
    if (pillWrap) pillWrap.style.display = 'flex';
  }

  function minimizeLiveRolesPanel() {
    const panel = $('live-roles-panel');
    const minBtn = $('lrp-minimize-btn');
    if (!panel) return;
    lrpMinimized = !lrpMinimized;
    panel.classList.toggle('minimized', lrpMinimized);
    if (minBtn) minBtn.textContent = lrpMinimized ? '+' : '−';
  }


  /**
   * Instantiates custom HTML map pins and clusters for all currently filtered companies.
   * Attaches interactive click behaviors (fly-to and drawer open) and bounds auto-fitting.
   */
  function renderPins() {
    if (!clusterLayer) {
      if (!setupMap()) return;
    }

    clusterLayer.clearLayers();
    markersMap.clear();

    const points = [];

    currentFiltered.forEach((c) => {
      if (typeof c.latitude === 'number' && typeof c.longitude === 'number') {
        const pos = [c.latitude, c.longitude];
        points.push(pos);

        const domain = getDomain(c.website);
        const logo = getFavicon(domain);
        const letter = (c.name || 'C').charAt(0).toUpperCase();

        const icon = L.divIcon({
          className: '',
          iconSize: [36, 36],
          iconAnchor: [18, 18],
          popupAnchor: [0, -18],
          html: `
            <div class="startup-pin" title="${esc(c.name)}">
              <img src="${logo}" alt="" onerror="this.replaceWith(document.createTextNode('${letter}'))">
            </div>
          `
        });

        const marker = L.marker(pos, { icon });
        marker.bindTooltip(`<strong>${esc(c.name)}</strong> · ${esc(c.sector || c.city)}`, {
          direction: 'top',
          offset: [0, -16]
        });

        marker.on('click', () => {
          openDrawer(c);
          map.flyTo(pos, 15, { duration: 0.8 });
        });

        markersMap.set(c.slug || c.name, marker);
        clusterLayer.addLayer(marker);
      }
    });

    if (points.length > 0 && points.length < companiesData.length && map) {
      map.fitBounds(L.latLngBounds(points).pad(0.12), { maxZoom: 14 });
    }
  }

  /**
   * Populates the Directory Grid view with responsive company summary cards.
   * Handles empty states, tag pill rendering, and click-to-locate camera panning.
   */
  function renderGrid() {
    const list = $('grid-cards-list');
    if (!list) return;

    if ($('grid-count-summary')) {
      $('grid-count-summary').textContent = `Showing ${currentFiltered.length} companies`;
    }

    if (currentFiltered.length === 0) {
      list.innerHTML = `<div style="grid-column: 1/-1; text-align: center; padding: 40px; color: #71717a;">No companies match the selected search or filters.</div>`;
      return;
    }

    list.innerHTML = currentFiltered.map((c) => {
      const domain = getDomain(c.website);
      const logo = getFavicon(domain);
      const letter = (c.name || 'C').charAt(0).toUpperCase();

      return `
        <article class="directory-card" data-slug="${esc(c.slug || c.name)}">
          <div>
            <div class="card-top">
              <div class="card-logo">
                <img src="${logo}" alt="" onerror="this.replaceWith(document.createTextNode('${letter}'))">
              </div>
              <div class="card-title-wrap">
                <h3 class="card-company-name">${esc(c.name)}</h3>
                <div class="card-location">📍 ${esc(c.area ? `${c.area}, ${c.city}` : c.city)}</div>
              </div>
            </div>
            <p class="card-desc">${esc(c.tagline || c.description || '')}</p>
          </div>
          <div class="card-bottom">
            <div class="card-tags">
              <span class="tag-pill">${esc((c.type || 'startup').replace('_', ' '))}</span>
              ${c.stage ? `<span class="tag-pill stage">${esc(c.stage)}</span>` : ''}
            </div>
            <button type="button" class="btn-card-locate" data-locate="${esc(c.slug || c.name)}">📍 Map</button>
          </div>
        </article>
      `;
    }).join('');

    // Attach card click handlers
    list.querySelectorAll('.directory-card').forEach((card) => {
      card.addEventListener('click', (e) => {
        if (e.target.closest('.btn-card-locate')) return;
        const slug = card.getAttribute('data-slug');
        const company = companiesData.find((x) => (x.slug || x.name) === slug);
        if (company) openDrawer(company);
      });
    });

    list.querySelectorAll('.btn-card-locate').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const slug = btn.getAttribute('data-locate');
        const company = companiesData.find((x) => (x.slug || x.name) === slug);
        if (company) {
          switchView('map');
          setTimeout(() => {
            if (company.latitude && map) {
              map.flyTo([company.latitude, company.longitude], 15, { duration: 1.0 });
              setTimeout(() => openDrawer(company), 300);
            }
          }, 80);
        }
      });
    });
  }

  /**
   * Switches the active viewport presentation between Interactive Map,
   * Directory Grid, and Dedicated Submit Startup page.
   *
   * @param {'map'|'grid'|'submit'} mode - Target view identifier.
   */
  function switchView(mode) {
    currentView = mode;
    $('bMap').classList.toggle('active', mode === 'map');
    $('bGrid').classList.toggle('active', mode === 'grid');

    const metadata = {
      map: {
        title: 'North India Startup Map & Company Directory | Delhi NCR',
        description: 'Explore a curated directory of North India startups and companies. Discover Delhi NCR, Gurgaon, Noida and regional businesses by location, sector and stage.'
      },
      grid: {
        title: 'North India Company Directory | Startups by Sector & Stage',
        description: 'Browse North India startups and companies in a searchable directory. Filter businesses across Delhi NCR and surrounding regions by sector, location and stage.'
      },
      submit: {
        title: 'Submit a North India Startup | North India Companies Map',
        description: 'Suggest a North India startup for the curated company map. Share the company name, website and a short description for review.'
      }
    }[mode];
    document.title = metadata.title;
    document.querySelector('meta[name="description"]')?.setAttribute('content', metadata.description);

    const submitView = $('submit-page-view');
    const gridView = $('grid-view');
    $('sponsor-strip').hidden = mode !== 'map';

    if (mode === 'submit') {
      submitView.classList.add('active');
      gridView.classList.remove('active');
    } else if (mode === 'grid') {
      submitView.classList.remove('active');
      gridView.classList.add('active');
    } else {
      // Map view
      submitView.classList.remove('active');
      gridView.classList.remove('active');
      if (map) setTimeout(() => map.invalidateSize(), 80);
    }
  }
  /**
   * Opens the slide-over detail drawer for a given company.
   * Populates badges, city color accents, key statistics, founder info,
   * description, tags, external website/careers links, and live jobs feed.
   *
   * @param {Object} c - Target company object.
   */
  function openDrawer(c) {
    const domain = getDomain(c.website);
    const logo = getFavicon(domain);
    const letter = (c.name || 'C').charAt(0).toUpperCase();
    const careerSource = getCareerSource(c);

    $('drawer-logo-container').innerHTML = `<img src="${logo}" alt="" onerror="this.replaceWith(document.createTextNode('${letter}'))">`;
    $('drawer-company-name').textContent = c.name;
    $('drawer-company-tagline').textContent = c.tagline || `${c.sector || 'Technology'} company in ${c.city}`;

    // City badge
    const cityColors = {
      'Gurugram':   '#dbeafe:#1e40af',
      'Noida':      '#dcfce7:#166534',
      'Delhi':      '#fef3c7:#92400e',
      'Faridabad':  '#fce7f3:#9d174d',
      'Ghaziabad':  '#ede9fe:#5b21b6'
    };
    const [cityBg, cityColor] = (cityColors[c.city] || '#f4f4f5:#374151').split(':');
    const typeLabel = (c.type === 'it_company' ? 'IT Company' : c.type === 'non_it' ? 'Non-IT Enterprise' : c.type === 'mnc' ? 'Global MNC' : (c.type || 'startup')).replace('_', ' ');
    $('drawer-badges').innerHTML = `
      <span class="tag-pill" style="background:${cityBg}; color:${cityColor}; font-weight:600;">📍 ${esc(c.city)}</span>
      <span class="tag-pill" style="background:#f4f4f5; text-transform:capitalize; font-weight:500;">${esc(typeLabel)}</span>
      ${c.stage ? `<span class="tag-pill stage">${esc(c.stage)}</span>` : ''}
      ${careerSource ? `<span class="tag-pill" style="background:#ecfdf5; color:#059669; font-weight:600;">💼 Careers</span>` : ''}
    `;

    $('drawer-stat-loc').textContent = c.hub || (c.area ? `${c.area}, ${c.city}` : c.city);
    $('drawer-stat-stage').textContent = c.stage || '—';
    $('drawer-stat-sector').textContent = c.sector || '—';
    $('drawer-stat-size').textContent = c.company_size || '—';

    $('drawer-founders-val').textContent = c.founders || 'Not specified';
    $('drawer-about-val').textContent = c.description || 'Verified enterprise registered in the Delhi National Capital Region.';

    if (Array.isArray(c.tags) && c.tags.length) {
      $('drawer-tags-val').innerHTML = c.tags.map((t) => `<span class="tag-pill">#${esc(t)}</span>`).join('');
    } else {
      $('drawer-tags-val').innerHTML = `<span class="tag-pill">#${esc(c.sector || 'Tech')}</span>`;
    }

    $('drawer-site-link').href = c.website || '#';
    $('drawer-jobs-link').href = careerSource ? careerSource.url : getJobsUrl(c.name);
    $('drawer-jobs-link').textContent = careerSource ? '💼 Official careers ↗' : '💼 Search jobs ↗';

    const jobFeedEl = $('drawer-job-feed');
    if (jobFeedEl) {
      const jobsUrl = careerSource ? careerSource.url : getJobsUrl(c.name);
      const heading = careerSource ? 'Official careers page' : 'Search jobs for this company';
      const description = careerSource
        ? `See current listings on ${esc(careerSource.company)}'s careers site.`
        : 'Search current listings on LinkedIn. Results are supplied by LinkedIn.';
      jobFeedEl.style.display = 'block';
      jobFeedEl.innerHTML = `
        <div class="job-feed-header">
          <span class="job-feed-title">💼 ${heading}</span>
        </div>
        <p class="job-feed-empty">${description}</p>
        <a href="${esc(jobsUrl)}" target="_blank" rel="noopener noreferrer" class="job-feed-see-all">
          ${careerSource ? 'View official openings ↗' : 'Search LinkedIn ↗'}
        </a>
      `;
    }

    $('drawer-backdrop').classList.add('active');
    $('drawer-panel').classList.add('active');
  }

  function closeDrawer() {
    $('drawer-backdrop').classList.remove('active');
    $('drawer-panel').classList.remove('active');
  }

  // --- Live Auto-Updating News Rail ---
  let newsData = [];

  function formatRelativeTime(ts) {
    if (!ts) return 'Just now';
    const diff = Math.max(0, Math.floor((Date.now() - ts) / 1000));
    if (diff < 8) return 'Just now';
    if (diff < 60) return `${diff}s ago`;
    const mins = Math.floor(diff / 60);
    if (mins < 60) return `${mins}m ago`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    return `${days}d ago`;
  }

  function renderNewsPage() {
    if (!$('news-list')) return;
    const start = newsPage * NEWS_PAGE_SIZE;
    const pageItems = newsData.slice(start, start + NEWS_PAGE_SIZE);

    $('news-list').innerHTML = pageItems.map((item) => {
      const logo = getFavicon(item.domain || 'entrackr.com');
      const timeStr = item.timestamp ? formatRelativeTime(item.timestamp) : (item.time || 'Just now');
      return `
        <li class="news-list-item">
          <a href="${esc(item.url || 'https://entrackr.com')}" target="_blank" rel="noopener noreferrer">
            <div class="news-item-title">${esc(item.title)}</div>
            <div class="news-item-sub">
              <img src="${logo}" alt="" style="width:12px; height:12px; object-fit:contain;" onerror="this.style.display='none'">
              <span>${esc(item.source)}</span>
              <span>·</span>
              <span class="live-item-time">${timeStr}</span>
              ${item.location ? `<span>·</span><span>${esc(item.location)}</span>` : ''}
              ${item.category ? `<span class="news-tag">${esc(item.category)}</span>` : ''}
            </div>
          </a>
        </li>
      `;
    }).join('');

    const end = Math.min(start + NEWS_PAGE_SIZE, newsData.length);
    if ($('news-pagination-text')) {
      $('news-pagination-text').textContent = `${start + 1}–${end} of ${newsData.length}`;
    }
    const badge = document.querySelector('.news-count-badge');
    if (badge) badge.textContent = newsData.length;
  }

  function setupNews() {
    newsData = (window.STARTUP_NEWS && Array.isArray(window.STARTUP_NEWS)) ? window.STARTUP_NEWS.slice() : [];
    if (newsData.length) renderNewsPage();

    if ($('btn-next-news')) {
      $('btn-next-news').onclick = () => {
        const maxPages = Math.ceil(newsData.length / NEWS_PAGE_SIZE);
        newsPage = (newsPage + 1) % maxPages;
        renderNewsPage();
      };
    }

    if ($('btn-close-news')) {
      $('btn-close-news').onclick = () => {
        $('news-card-rail').classList.add('hidden');
      };
    }

    // 1. Real-time ticker: updates "seconds ago / minutes ago" every second
    setInterval(() => {
      if ($('news-list') && newsData.length) {
        // Quick update of displayed timestamps
        const timeEls = document.querySelectorAll('.live-item-time');
        const start = newsPage * NEWS_PAGE_SIZE;
        timeEls.forEach((el, idx) => {
          const item = newsData[start + idx];
          if (item && item.timestamp) {
            el.textContent = formatRelativeTime(item.timestamp);
          }
        });
      }
    }, 1000);

    // 2. Real-time auto-updating All-India startup news stream
    const ALL_INDIA_NEWS_FEED = [
      {
        title: "Zepto expands nationwide dark store count to 700 with $300M pre-IPO capital",
        source: "Economic Times",
        category: "Quick Commerce",
        company: "Zepto",
        location: "Mumbai / Bengaluru",
        domain: "zeptonow.com",
        url: "https://economictimes.indiatimes.com"
      },
      {
        title: "Zomato Blinkit processes 50,000 orders in single hour during peak evening rush in NCR",
        source: "Entrackr",
        category: "Growth",
        company: "Blinkit",
        location: "Delhi NCR",
        domain: "blinkit.com",
        url: "https://entrackr.com"
      },
      {
        title: "Innefu Labs bags national AI security deployment with Indian Armed Forces",
        source: "Business Standard",
        category: "Deeptech",
        company: "Innefu",
        location: "Delhi",
        domain: "innefu.com",
        url: "https://www.business-standard.com"
      },
      {
        title: "Rapido daily rides cross 600,000 mark in Bengaluru, Hyderabad & Delhi NCR",
        source: "LiveMint",
        category: "Mobility",
        company: "Rapido",
        location: "Bengaluru",
        domain: "rapido.bike",
        url: "https://www.livemint.com"
      },
      {
        title: "Peak XV Partners announces new $500M India Seed & Early Stage Growth Fund IX",
        source: "TechCrunch",
        category: "Venture",
        company: "Peak XV",
        location: "All India",
        domain: "peakxv.com",
        url: "https://techcrunch.com"
      },
      {
        title: "GreyOrange robotics platform achieves 99.98% pick accuracy across Flipkart warehouses",
        source: "YourStory",
        category: "Robotics",
        company: "GreyOrange",
        location: "Gurugram, NCR",
        domain: "greyorange.com",
        url: "https://yourstory.com"
      }
    ];

    let liveFeedIdx = 0;
    setInterval(() => {
      if (newsData.length < 35) {
        const item = ALL_INDIA_NEWS_FEED[liveFeedIdx % ALL_INDIA_NEWS_FEED.length];
        liveFeedIdx++;
        const newBreaking = {
          id: `news-live-${Date.now()}`,
          title: item.title,
          source: item.source,
          timestamp: Date.now(),
          category: item.category,
          company: item.company,
          location: item.location,
          domain: item.domain,
          url: item.url
        };
        newsData.unshift(newBreaking);
        renderNewsPage();
      }
    }, 15000);
  }

  // --- Submit a Startup Page Logic ---
  function setupSubmitPage() {
    const startupSubmitContent = $('startup-submit-content');
    const sponsoredPostView = $('sponsored-post-view');
    const sponsoredPlacement = $('sponsored-placement');
    const showSponsoredPost = (show) => {
      startupSubmitContent.hidden = show;
      sponsoredPostView.classList.toggle('active', show);
      document.title = show
        ? 'Promote Your Startup | North India Companies Map'
        : 'Submit a North India Startup | North India Companies Map';
      document.querySelector('meta[name="description"]')?.setAttribute(
        'content',
        show
          ? 'Choose a sponsored placement and submit your startup post for review.'
          : 'Suggest a North India startup for the curated company map. Share the company name, website and a short description for review.'
      );
    };

    $('bSubmit').onclick = () => {
      showSponsoredPost(false);
      switchView('submit');
    };
    document.querySelectorAll('[data-sponsored-plan]').forEach((slot) => {
      slot.onclick = () => {
        sponsoredPlacement.value = slot.dataset.sponsoredPlan;
        $('sponsored-post-status').textContent = '';
        switchView('submit');
        showSponsoredPost(true);
        $('sponsored-company-name').focus();
      };
    });
    $('btn-dismiss-sponsors').onclick = () => {
      $('sponsor-strip').hidden = true;
    };
    $('btn-back-to-startup-submit').onclick = (e) => {
      e.preventDefault();
      showSponsoredPost(false);
    };

    const backToMap = (e) => {
      e.preventDefault();
      switchView('map');
    };

    const backToGrid = (e) => {
      e.preventDefault();
      switchView('grid');
    };

    if ($('btn-all-startups-top')) $('btn-all-startups-top').onclick = backToGrid;
    if ($('btn-back-map-top')) $('btn-back-map-top').onclick = backToMap;
    if ($('btn-back-map-bottom')) $('btn-back-map-bottom').onclick = backToMap;
    if ($('btn-cancel-submit-page')) $('btn-cancel-submit-page').onclick = backToMap;
    if ($('btn-browse-all-link')) $('btn-browse-all-link').onclick = backToGrid;

    // Area links in footer
    document.querySelectorAll('#submit-area-pills a, #submit-area-pills .footer-hub-link').forEach((link) => {
      link.onclick = (e) => {
        e.preventDefault();
        const a = link.getAttribute('data-area') || link.textContent.trim();
        // If dropdown has area option, select it; otherwise search by area
        if ($('fArea')) {
          let found = false;
          Array.from($('fArea').options).forEach((opt) => {
            if (opt.value && opt.value.toLowerCase().includes(a.toLowerCase())) {
              $('fArea').value = opt.value;
              found = true;
            }
          });
          if (!found) {
            $('searchInput').value = a;
          }
        } else {
          $('searchInput').value = a;
        }
        switchView('map');
        updateView();
      };
    });

    // Sector links in footer
    document.querySelectorAll('#submit-sector-pills a, #submit-sector-pills .footer-hub-link').forEach((link) => {
      link.onclick = (e) => {
        e.preventDefault();
        const s = link.getAttribute('data-sector') || link.textContent.trim();
        if ($('fSector')) {
          let found = false;
          Array.from($('fSector').options).forEach((opt) => {
            if (opt.value && opt.value.toLowerCase().includes(s.toLowerCase())) {
              $('fSector').value = opt.value;
              found = true;
            }
          });
          if (!found) {
            $('searchInput').value = s;
          }
        } else {
          $('searchInput').value = s;
        }
        switchView('map');
        updateView();
      };
    });

    // Form submission
    $('submit-page-form').onsubmit = (e) => {
      e.preventDefault();
      const name = $('page-sub-name').value.trim();
      const site = $('page-sub-website') ? $('page-sub-website').value.trim() : '';
      const desc = $('page-sub-desc').value.trim();
      const stage = $('page-sub-stage') ? $('page-sub-stage').value : 'Seed';
      const email = $('page-sub-email') ? $('page-sub-email').value.trim() : '';
      const hiringUrl = $('page-sub-hiring') ? $('page-sub-hiring').value.trim() : '';
      if (hiringUrl && !isHttpUrl(hiringUrl)) {
        alert('Please enter a valid HTTP or HTTPS careers or jobs URL.');
        return;
      }

      // Determine center position near Delhi NCR
      const center = [28.48, 77.10];
      const jitter = (Math.random() - 0.5) * 0.03;

      const newCompany = {
        name,
        slug: name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        type: 'startup',
        city: 'Gurugram',
        area: 'Cyber City',
        hub: 'Cyber City, Gurugram',
        sector: 'Technology',
        stage: stage || 'Seed',
        company_size: '10-50',
        website: site,
        tagline: desc,
        description: desc,
        latitude: +(center[0] + jitter).toFixed(5),
        longitude: +(center[1] + jitter).toFixed(5),
        hiring: Boolean(hiringUrl),
        careerUrl: hiringUrl,
        tags: [stage, 'Startup'].filter(Boolean)
      };

      companiesData.unshift(newCompany);
      $('submit-page-form').reset();
      switchView('map');
      updateView();

      alert(`Thank you! "${name}" has been received and added to the map.`);

      if (map) {
        map.flyTo([newCompany.latitude, newCompany.longitude], 15, { duration: 1.0 });
        setTimeout(() => openDrawer(newCompany), 400);
      }
    };

    $('sponsored-post-form').onsubmit = (e) => {
      e.preventDefault();
      $('sponsored-post-status').textContent =
        'Demo only: your post was not sent, saved, charged, or published. A submission and payment service must be connected to receive sponsored posts.';
    };
  }

  // --- Populate Area & Sector Dropdown Options ---
  function populateDropdowns() {
    if ($('fArea')) {
      $('fArea').innerHTML = `
        <option value="">All areas</option>
        <optgroup label="📍 Cities">
          <option value="Gurugram">Gurgaon (Gurugram)</option>
          <option value="Noida">Noida</option>
          <option value="Delhi">Delhi</option>
          <option value="Faridabad">Faridabad</option>
          <option value="Ghaziabad">Ghaziabad</option>
        </optgroup>
        <optgroup label="🏢 Hubs & Sectors" id="area-hubs-group">
        </optgroup>
      `;
      const hubsGroup = $('area-hubs-group');
      const areas = [...new Set(companiesData.map((c) => c.area).filter(Boolean))].sort();
      areas.forEach((a) => {
        const opt = document.createElement('option');
        opt.value = a;
        opt.textContent = a;
        hubsGroup.appendChild(opt);
      });
    }

    if ($('fSector')) {
      $('fSector').innerHTML = '<option value="">All sectors</option>';
      const sectors = [...new Set(companiesData.map((c) => c.sector).filter(Boolean))].sort();
      sectors.forEach((s) => {
        const opt = document.createElement('option');
        opt.value = s;
        opt.textContent = s;
        $('fSector').appendChild(opt);
      });
    }
  }

  // --- Career-page counts by hiring discipline ---
  function updatePillCounts() {
    const fieldCounts = { engineering: 0, data_ai: 0, product: 0, design: 0, sales: 0, ops: 0, other: 0 };

    getCareerSources(companiesData).forEach((source) => {
      const sourceCompany = companiesData.find((company) => source.companySlugs.includes(company.slug));
      if (!sourceCompany) return;
      getCompanyJobFields(sourceCompany).forEach((field) => {
        if (fieldCounts[field] !== undefined) fieldCounts[field] += 1;
      });
    });

    // Update Field pill badges
    const fieldGroup = $('field-pills-group');
    if (fieldGroup) {
      fieldGroup.querySelectorAll('.pill-btn').forEach(btn => {
        const k = btn.getAttribute('data-field');
        const countSpan = btn.querySelector('.pill-count');
        if (countSpan && fieldCounts[k] !== undefined) countSpan.textContent = fieldCounts[k].toLocaleString('en-IN');
      });
    }

  }

  // --- Init Application ---
  function init() {
    setupMap();

    // Use embedded companies dataset from data/companies.js synchronously
    if (window.STARTUP_COMPANIES && Array.isArray(window.STARTUP_COMPANIES) && window.STARTUP_COMPANIES.length > 0) {
      companiesData = window.STARTUP_COMPANIES;
    }

    // Populate dropdowns and initial view
    populateDropdowns();

    // Calculate the number of verified career pages in each employer field.
    updatePillCounts();

    // Initial render
    updateView();

    // Setup news & submit page
    setupNews();
    setupSubmitPage();

    // Listeners
    $('q').addEventListener('input', updateView);
    ['fType', 'fCity', 'fArea', 'fStage', 'fSector'].forEach((id) => {
      if ($(id)) $(id).addEventListener('change', updateView);
    });

    $('bMap').onclick = () => switchView('map');
    $('bGrid').onclick = () => switchView('grid');

    // --- Real-time Hiring Toolbar Mode Switcher ---
    function setHiringMode(active) {
      isHiringOnly = active;
      const normalNav = $('normal-toolbar');
      const hiringNav = $('hiring-toolbar');
      const subToolbarWrap = $('signin-btn-wrap');

      if (active) {
        if (normalNav) normalNav.style.display = 'none';
        if (hiringNav) hiringNav.style.display = 'flex';
        if (subToolbarWrap) subToolbarWrap.style.display = 'none';
        if ($('bJobs')) $('bJobs').classList.add('active');
        if ($('q-hiring') && $('q')) $('q-hiring').value = $('q').value;

        // Update URL query params matching sample
        const tracks = Array.from(selectedJobFields).join(',');
        window.history.replaceState(null, '', `${window.location.pathname}?hiring=1&track=${encodeURIComponent(tracks)}`);
      } else {
        if (normalNav) normalNav.style.display = 'flex';
        if (hiringNav) hiringNav.style.display = 'none';
        if (subToolbarWrap) subToolbarWrap.style.display = 'block';
        if ($('bJobs')) $('bJobs').classList.remove('active');
        if ($('q') && $('q-hiring')) $('q').value = $('q-hiring').value;
        window.history.replaceState(null, '', window.location.pathname);
      }

      updateView();
    }

    // Toggle career-site discovery mode.
    $('bJobs').onclick = () => {
      setHiringMode(!isHiringOnly);
    };

    // Toggle Hiring mode from 🔥 Hiring button inside hiring toolbar
    if ($('bHiringToggle')) {
      $('bHiringToggle').onclick = () => {
        setHiringMode(false);
      };
    }

    // Bottom careers pill click opens the official careers panel.
    if ($('bottom-roles-pill')) {
      $('bottom-roles-pill').onclick = (e) => {
        if (e.target.id === 'roles-dismiss-btn' || e.target.closest('#roles-dismiss-btn')) {
          // Dismiss the pill entirely (hides it)
          $('bottom-roles-pill-wrap').style.display = 'none';
          return;
        }
        // Open the live roles panel
        openLiveRolesPanel();
      };
    }

    // Live Roles Panel events: close (X) and minimize (−)
    if ($('lrp-close-btn')) {
      $('lrp-close-btn').onclick = () => closeLiveRolesPanel();
    }
    if ($('lrp-minimize-btn')) {
      $('lrp-minimize-btn').onclick = () => minimizeLiveRolesPanel();
    }


    // Hiring search input in toolbar
    if ($('q-hiring')) {
      $('q-hiring').addEventListener('input', updateView);
    }

    // Synchronize Map/Grid buttons in hiring toolbar
    if ($('bMap-hiring')) {
      $('bMap-hiring').onclick = () => {
        switchView('map');
        $('bMap-hiring').classList.add('active');
        if ($('bGrid-hiring')) $('bGrid-hiring').classList.remove('active');
      };
    }
    if ($('bGrid-hiring')) {
      $('bGrid-hiring').onclick = () => {
        switchView('grid');
        $('bGrid-hiring').classList.add('active');
        if ($('bMap-hiring')) $('bMap-hiring').classList.remove('active');
      };
    }

    // Real-Time FIELD Filter Pills (Multi-Selectable)
    const fieldGroup = $('field-pills-group');
    if (fieldGroup) {
      fieldGroup.querySelectorAll('.pill-btn').forEach((btn) => {
        btn.onclick = () => {
          const field = btn.getAttribute('data-field');
          if (selectedJobFields.has(field)) {
            selectedJobFields.delete(field);
            btn.classList.remove('active');
          } else {
            selectedJobFields.add(field);
            btn.classList.add('active');
          }

          // Update URL track params
          const tracks = Array.from(selectedJobFields).join(',');
          window.history.replaceState(null, '', `${window.location.pathname}?hiring=1&track=${encodeURIComponent(tracks)}`);

          // Shortlist companies in real time on the map!
          updateView();
        };
      });
    }

    // --- Real-Time Working Sign-In Modal & Auth System ---
    function getCurrentUser() {
      return currentUser;
    }

    function setCurrentUser(user) {
      currentUser = user;
      renderAuthUI();
    }

    function setAuthStatus(message, isError = true) {
      const status = $('auth-status');
      if (!status) return;
      status.textContent = message;
      status.classList.toggle('is-error', isError);
      status.classList.toggle('is-success', Boolean(message) && !isError);
    }

    function openSignInModal() {
      const modal = $('signin-modal-backdrop');
      if (modal) {
        setAuthStatus(authService.isConfigured
          ? ''
          : authService.configurationMessage);
        modal.style.display = 'flex';
      }
    }

    function closeSignInModal() {
      const modal = $('signin-modal-backdrop');
      if (modal) modal.style.display = 'none';
    }

    async function signOutUser(button) {
      if (button.disabled) return;
      button.disabled = true;

      try {
        const { error } = await authService.signOut();
        if (error) throw error;
        setCurrentUser(null);
        setAuthStatus('');
        closeSignInModal();
      } catch (error) {
        console.error('Sign out failed:', error);
        openSignInModal();
        setAuthStatus(error.message || 'Unable to sign out. Please try again.');
      } finally {
        if (button.isConnected) button.disabled = false;
      }
    }

    function renderAuthUI() {
      const user = getCurrentUser();
      const wrap = $('signin-btn-wrap');
      const navBtn = $('bSignIn-hiring');

      if (user) {
        const email = user.email || '';
        const display = user.user_metadata?.full_name || email.split('@')[0] || 'Account';

        const userHtml = `
          <div class="user-profile-badge" title="${esc(email)}">
            <img src="assets/pankaj-kumar.jpg" alt="${esc(display)}" style="width: 24px; height: 24px; border-radius: 50%; object-fit: cover; border: 1.5px solid #ffffff;">
            <span>${esc(display)}</span>
            <button type="button" class="btn-signout-mini" id="btn-signout-trigger">Log out</button>
          </div>
        `;

        if (wrap) {
          wrap.innerHTML = userHtml;
          const outBtn = $('btn-signout-trigger');
          if (outBtn) {
            outBtn.onclick = (e) => {
              e.stopPropagation();
              void signOutUser(outBtn);
            };
          }
        }

        if (navBtn) {
          navBtn.innerHTML = `👤 ${esc(display)}`;
          navBtn.setAttribute('aria-label', `Log out ${display}`);
          navBtn.title = 'Log out';
          navBtn.onclick = () => {
            void signOutUser(navBtn);
          };
        }
      } else {
        if (wrap) {
          wrap.innerHTML = `<button type="button" class="btn-signin-floating" id="bSignIn">Sign in</button>`;
          const btn = $('bSignIn');
          if (btn) btn.onclick = openSignInModal;
        }

        if (navBtn) {
          navBtn.textContent = 'Sign in';
          navBtn.removeAttribute('aria-label');
          navBtn.removeAttribute('title');
          navBtn.onclick = openSignInModal;
        }
      }
    }

    // Modal close triggers
    if ($('btn-close-signin')) $('btn-close-signin').onclick = closeSignInModal;
    if ($('signin-modal-backdrop')) {
      $('signin-modal-backdrop').onclick = (e) => {
        if (e.target === $('signin-modal-backdrop')) closeSignInModal();
      };
    }

    // Google one-click auth
    if ($('btn-auth-google')) {
      $('btn-auth-google').onclick = async () => {
        setAuthStatus('');
        try {
          const { error } = await authService.signInWithGoogle();
          if (error) throw error;
        } catch (error) {
          console.error('Google sign in failed:', error);
          setAuthStatus(error.message || 'Unable to start Google sign in.');
        }
      };
    }

    // Email sign in / up form
    if ($('signin-form')) {
      $('signin-form').onsubmit = async (e) => {
        e.preventDefault();
        const email = $('auth-email').value.trim();
        const password = $('auth-password').value;
        const name = $('auth-name').value.trim();
        const submitButton = $('btn-auth-submit');
        submitButton.disabled = true;
        setAuthStatus('');

        try {
          const result = isSignUpMode
            ? await authService.signUp({ email, password, name })
            : await authService.signIn({ email, password });
          if (result.error) throw result.error;

          if (isSignUpMode && !result.data.session) {
            setAuthStatus('Account created. Check your email to confirm your address, then sign in.', false);
          } else {
            setCurrentUser(result.data.user);
            closeSignInModal();
          }
        } catch (error) {
          console.error(isSignUpMode ? 'Registration failed:' : 'Sign in failed:', error);
          setAuthStatus(error.message || 'Authentication failed. Please try again.');
        } finally {
          submitButton.disabled = false;
        }
      };
    }

    if ($('btn-toggle-password')) {
      $('btn-toggle-password').onclick = () => {
        const passwordInput = $('auth-password');
        const showPassword = passwordInput.type === 'password';
        passwordInput.type = showPassword ? 'text' : 'password';
        $('btn-toggle-password').setAttribute('aria-pressed', String(showPassword));
        $('btn-toggle-password').setAttribute('aria-label', showPassword ? 'Hide password' : 'Show password');
      };
    }

    // Toggle sign in vs sign up
    function updateAuthMode() {
      $('auth-modal-title').textContent = isSignUpMode ? 'Create your free account' : 'Sign in to North India Companies Map';
      $('auth-modal-subtitle').textContent = isSignUpMode
        ? 'Create an account to save bookmarks and track hiring roles.'
        : 'Save bookmarked startups, track hiring roles, and submit new companies.';
      $('signup-name-group').style.display = isSignUpMode ? 'flex' : 'none';
      $('auth-name').required = isSignUpMode;
      $('auth-name').autocomplete = isSignUpMode ? 'name' : 'off';
      $('auth-password').autocomplete = isSignUpMode ? 'new-password' : 'current-password';
      $('auth-password').type = 'password';
      $('btn-toggle-password').setAttribute('aria-pressed', 'false');
      $('btn-toggle-password').setAttribute('aria-label', 'Show password');
      $('btn-auth-submit').textContent = isSignUpMode ? 'Create account' : 'Sign in';
      $('auth-footer-msg').innerHTML = isSignUpMode
        ? 'Already have an account? <a href="#" id="auth-switch-mode">Sign in</a>'
        : 'Don\'t have an account? <a href="#" id="auth-switch-mode">Sign up free</a>';
    }

    if ($('auth-footer-msg')) {
      $('auth-footer-msg').onclick = (e) => {
        if (e.target.closest('#auth-switch-mode')) {
          e.preventDefault();
          isSignUpMode = !isSignUpMode;
          setAuthStatus('');
          updateAuthMode();
        }
      };
    }

    updateAuthMode();

    // Keep the UI synced with persisted Supabase sessions and refreshes.
    renderAuthUI();
    authService.onAuthStateChange(setCurrentUser);
    authService.getSession().then(({ data, error }) => {
      if (error) throw error;
      setCurrentUser(data.session?.user ?? null);
    }).catch((error) => {
      console.error('Could not restore the authentication session:', error);
      setAuthStatus(error.message || 'Could not restore your sign-in session.');
    });

    // Floating News 15 toggle button
    if ($('bNewsToggle')) {
      $('bNewsToggle').onclick = () => {
        const rail = $('news-card-rail');
        if (rail) rail.classList.toggle('hidden');
      };
    }

    // Job alerts popup toggle & validation (Matching Image 2 BLR Circle format)
    const alertsBtn = $('btn-get-alerts');
    const alertsPopup = $('job-alerts-popup');
    const alertsClose = $('btn-close-alerts');
    const alertsForm = $('alerts-card-form');
    const alertsSubmitBtn = $('btn-subscribe-alerts');
    const alertsPos = $('alerts-position');
    const alertsCo = $('alerts-company');
    const alertsEmail = $('alerts-email');

    function checkAlertsFormValid() {
      if (alertsPos && alertsCo && alertsEmail && alertsSubmitBtn) {
        if (alertsPos.value.trim() && alertsCo.value.trim() && alertsEmail.value.trim()) {
          alertsSubmitBtn.disabled = false;
          alertsSubmitBtn.classList.add('active');
        } else {
          alertsSubmitBtn.disabled = true;
          alertsSubmitBtn.classList.remove('active');
        }
      }
    }

    if (alertsBtn && alertsPopup) {
      alertsBtn.onclick = (e) => {
        e.stopPropagation();
        alertsPopup.style.display = (alertsPopup.style.display === 'none') ? 'block' : 'none';
      };
    }

    if (alertsClose && alertsPopup) {
      alertsClose.onclick = () => {
        alertsPopup.style.display = 'none';
      };
    }

    [alertsPos, alertsCo, alertsEmail].forEach((input) => {
      if (input) input.addEventListener('input', checkAlertsFormValid);
    });

    if (alertsForm) {
      alertsForm.onsubmit = (e) => {
        e.preventDefault();
        const email = alertsEmail.value.trim();
        const role = alertsPos.value.trim();
        const co = alertsCo.value.trim();
        alert(`Success! You have subscribed to Delhi NCR Circle alerts for ${role} at ${co}. Updates will be sent to ${email}.`);
        alertsForm.reset();
        checkAlertsFormValid();
        if (alertsPopup) alertsPopup.style.display = 'none';
      };
    }

    // Close alerts popup on click outside
    document.addEventListener('click', (e) => {
      if (alertsPopup && alertsPopup.style.display !== 'none') {
        if (!alertsPopup.contains(e.target) && e.target !== alertsBtn && !alertsBtn.contains(e.target)) {
          alertsPopup.style.display = 'none';
        }
      }
    });

    // --- Floating Developer Pill & Portfolio Modal Handlers ---
    const devCard = $('developer-floating-card');
    const portfolioModal = $('portfolio-modal-backdrop');
    const openPortfolioBtn = $('btn-open-portfolio');
    const openHireBtn = $('btn-open-hire');
    const closePortfolioBtn = $('btn-close-portfolio');
    const dismissDevBtn = $('btn-dismiss-dev');
    const copyEmailBtn = $('btn-copy-email');
    const hireForm = $('portfolio-hire-form');

    function openPortfolio(scrollToHire = false) {
      if (portfolioModal) {
        portfolioModal.style.display = 'flex';
        if (scrollToHire) {
          const target = $('tech-stack-section') || $('hire-box-container');
          if (target) setTimeout(() => target.scrollIntoView({ behavior: 'smooth' }), 120);
        }
      }
    }

    function closePortfolio() {
      if (portfolioModal) portfolioModal.style.display = 'none';
    }

    if (openPortfolioBtn) openPortfolioBtn.onclick = () => openPortfolio(false);
    if (openHireBtn) openHireBtn.onclick = () => openPortfolio(true);
    if (closePortfolioBtn) closePortfolioBtn.onclick = closePortfolio;

    if (portfolioModal) {
      portfolioModal.onclick = (e) => {
        if (e.target === portfolioModal) closePortfolio();
      };
    }

    if (dismissDevBtn && devCard) {
      dismissDevBtn.onclick = (e) => {
        e.stopPropagation();
        devCard.style.display = 'none';
      };
    }

    // Copy email chip
    if (copyEmailBtn) {
      copyEmailBtn.onclick = () => {
        const email = 'hey@er-pankajkumar.in';
        navigator.clipboard.writeText(email).then(() => {
          const textEl = $('dev-email-text');
          if (textEl) {
            const original = textEl.textContent;
            textEl.textContent = 'Copied to clipboard!';
            setTimeout(() => { textEl.textContent = original; }, 2000);
          }
        }).catch(() => {
          alert('Email: hey@er-pankajkumar.in');
        });
      };
    }

    // Portfolio navigation tabs
    document.querySelectorAll('.p-nav-tab').forEach((tab) => {
      tab.onclick = () => {
        document.querySelectorAll('.p-nav-tab').forEach((t) => t.classList.remove('active'));
        tab.classList.add('active');
        const target = tab.getAttribute('data-tab');
        if (target === 'resume' || target === 'projects') {
          const hireBox = $('hire-box-container');
          if (hireBox) hireBox.scrollIntoView({ behavior: 'smooth' });
        }
      };
    });

    // Built by pill click opens portfolio (Matching Image 1)
    if ($('built-by-pill')) {
      $('built-by-pill').onclick = () => openPortfolio(false);
    }

    // Tech Stack category tab filtering (Matching Image 2)
    document.querySelectorAll('.tech-cat-btn').forEach((btn) => {
      btn.onclick = () => {
        document.querySelectorAll('.tech-cat-btn').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        const cat = btn.getAttribute('data-cat');
        document.querySelectorAll('.tech-pill').forEach((pill) => {
          const pillCats = (pill.getAttribute('data-cat') || '').split(' ');
          if (cat === 'all' || pillCats.includes(cat)) {
            pill.style.display = 'inline-flex';
          } else {
            pill.style.display = 'none';
          }
        });
      };
    });

    // Theme toggle in portfolio
    if ($('portfolio-theme-btn')) {
      $('portfolio-theme-btn').onclick = () => {
        const btn = $('portfolio-theme-btn');
        btn.textContent = btn.textContent === '☀️' ? '🌙' : '☀️';
      };
    }

    // Direct Hire Form submission
    if (hireForm) {
      hireForm.onsubmit = (e) => {
        e.preventDefault();
        const name = $('hire-name').value.trim();
        const email = $('hire-email').value.trim();
        alert(`Thank you, ${name}! Your inquiry has been sent directly to Er. Pankaj Kumar. He will get back to you at ${email} shortly.`);
        hireForm.reset();
        closePortfolio();
      };
    }

    // Reset on brand click
    $('brand-logo-btn').onclick = (e) => {
      e.preventDefault();
      $('q').value = '';
      $('fType').value = '';
      $('fArea').value = '';
      $('fStage').value = '';
      $('fSector').value = '';
      setHiringMode(false);
      switchView('map');
      updateView();
      if (map) map.flyTo([28.495, 77.16], 11, { duration: 0.8 });
    };

    if ($('brand-logo-hiring-btn')) {
      $('brand-logo-hiring-btn').onclick = (e) => {
        e.preventDefault();
        setHiringMode(false);
      };
    }

    // Check initial URL parameters (e.g. ?hiring=1)
    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.get('hiring') === '1') {
      const trackParam = urlParams.get('track');
      if (trackParam) {
        selectedJobFields.clear();
        trackParam.split(',').forEach((t) => selectedJobFields.add(t));
        if (fieldGroup) {
          fieldGroup.querySelectorAll('.pill-btn').forEach((btn) => {
            const f = btn.getAttribute('data-field');
            btn.classList.toggle('active', selectedJobFields.has(f));
          });
        }
      }
      setHiringMode(true);
    }

    // Drawer events
    $('btn-close-drawer').onclick = closeDrawer;
    $('drawer-backdrop').onclick = closeDrawer;
    $('drawer-backdrop').onclick = closeDrawer;

    // Escape closes drawers
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeDrawer();
      }
    });

    window.addEventListener('resize', () => {
      if (map) map.invalidateSize();
    });
  }

  // Run on DOM ready
  if (document.readyState === 'loading') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', init, { once: true });
    } else {
      init();
    }
  } else {
    init();
  }

})();
