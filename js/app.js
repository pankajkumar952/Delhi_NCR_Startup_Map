import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import 'leaflet.markercluster/dist/MarkerCluster.css';
import 'leaflet.markercluster/dist/MarkerCluster.Default.css';

window.L = L;

import('leaflet.markercluster')
  .then(() => import('./app-core.js'))
  .catch((error) => {
    console.error('Unable to initialize the map:', error);
    document.body.insertAdjacentHTML(
      'afterbegin',
      '<p role="alert" style="position:fixed;z-index:10000;top:8px;left:8px;padding:12px;background:#fff;color:#b91c1c">The map could not be loaded. Refresh the page or check your network connection.</p>'
    );
  });
