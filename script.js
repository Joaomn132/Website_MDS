document.addEventListener('DOMContentLoaded', () => {
  initServiceMap();
});

function initServiceMap() {
  const mapContainer = document.getElementById('service-map');
  if (!mapContainer || typeof L === 'undefined') return;

  const SERVICE_AREAS = {
    danbury: {
      name: 'Danbury, CT',
      coords: [41.3948, -73.454],
      zip: '06810',
      badge: 'Primary Region',
      description: 'Home base for custom trim work, cabinetry, fireplaces, and full remodeling.',
      zoom: 11,
      isPrimary: true,
    },
    ridgefield: {
      name: 'Ridgefield, CT',
      coords: [41.2815, -73.4982],
      zip: '06877',
      badge: 'Service Area',
      description: 'Custom crown molding, built-ins, and interior carpentry across Ridgefield.',
      zoom: 12,
    },
    stamford: {
      name: 'Stamford, CT',
      coords: [41.0534, -73.5387],
      zip: '06901',
      badge: 'Service Area',
      description: 'Kitchens, modern TV panels, and high-end home improvement in Stamford.',
      zoom: 12,
    },
    westport: {
      name: 'Westport, CT',
      coords: [41.1415, -73.3579],
      zip: '06880',
      badge: 'Service Area',
      description: 'Bespoke wainscoting, staircases, and architectural trim work in Westport.',
      zoom: 12,
    },
    greenwich: {
      name: 'Greenwich, CT',
      coords: [41.0262, -73.6282],
      zip: '06830',
      badge: 'Service Area',
      description: 'Fine finish carpentry and custom remodeling tailored for Greenwich homes.',
      zoom: 12,
    },
    'white-plains': {
      name: 'White Plains, NY',
      coords: [41.034, -73.7629],
      zip: '10601',
      badge: 'Service Area',
      description: 'Trusted remodeling and custom woodwork serving White Plains and Westchester.',
      zoom: 12,
    },
    norwalk: {
      name: 'Norwalk, CT',
      coords: [41.1177, -73.4082],
      zip: '06850',
      badge: 'Service Area',
      description: 'Cabinets, fireplace mantels, and interior upgrades throughout Norwalk.',
      zoom: 12,
    },
    brewster: {
      name: 'Brewster, NY',
      coords: [41.3973, -73.6171],
      zip: '10509',
      badge: 'Service Area',
      description: 'Custom trim work and residential renovations right across the NY border.',
      zoom: 12,
    },
  };

  const DEFAULT_CITY = 'danbury';
  const defaultArea = SERVICE_AREAS[DEFAULT_CITY];

  const map = L.map(mapContainer, {
    center: defaultArea.coords,
    zoom: defaultArea.zoom,
    scrollWheelZoom: false,
    zoomControl: true,
  });

  // OpenStreetMap (sem API key, harmonizado via CSS filter com a paleta off-white/dourada do site)
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution:
      '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors',
    maxZoom: 19,
  }).addTo(map);

  // Área de destaque suave em dourado centrada na região de Danbury
  L.circle(defaultArea.coords, {
    radius: 12000,
    color: '#b88a44',
    weight: 1.5,
    dashArray: '6 6',
    fillColor: '#d49643',
    fillOpacity: 0.12,
    interactive: false,
  }).addTo(map);

  const markers = {};
  const cityPills = Array.from(document.querySelectorAll('.city-pill[data-city]'));
  const zipInput = document.getElementById('zip');
  let activeCityKey = DEFAULT_CITY;

  function createMarkerIcon(isActive) {
    return L.divIcon({
      className: 'mds-marker-wrapper',
      html: `
        ${isActive ? '<span class="mds-marker-pulse" aria-hidden="true"></span>' : ''}
        <div class="mds-marker ${isActive ? 'is-active' : ''}"></div>
      `,
      iconSize: [28, 28],
      iconAnchor: [14, 34],
      popupAnchor: [0, -32],
    });
  }

  function createPopupContent(area) {
    return `
      <div class="map-popup">
        <span class="map-popup-badge">${area.badge}</span>
        <h4 class="map-popup-title">${area.name}</h4>
        <p class="map-popup-desc">${area.description}</p>
        <a href="#contact" class="map-popup-cta" data-zip="${area.zip}">Free Estimate</a>
      </div>
    `;
  }

  function updateActiveState(cityKey) {
    activeCityKey = cityKey;

    cityPills.forEach((pill) => {
      const isMatch = pill.dataset.city === cityKey;
      pill.classList.toggle('is-active', isMatch);
      pill.setAttribute('aria-pressed', String(isMatch));
    });

    Object.entries(markers).forEach(([key, marker]) => {
      const isMatch = key === cityKey;
      marker.setIcon(createMarkerIcon(isMatch));
      marker.setZIndexOffset(isMatch ? 500 : 0);
    });
  }

  function focusCity(cityKey, { openPopup = true, animate = true } = {}) {
    const area = SERVICE_AREAS[cityKey];
    const marker = markers[cityKey];
    if (!area || !marker) return;

    updateActiveState(cityKey);

    if (animate) {
      map.flyTo(area.coords, area.zoom, {
        duration: 0.85,
        easeLinearity: 0.25,
      });
    } else {
      map.setView(area.coords, area.zoom);
    }

    if (openPopup) {
      marker.openPopup();
    }
  }

  function fitAllAreas() {
    const allCoords = Object.values(SERVICE_AREAS).map((area) => area.coords);
    map.closePopup();
    map.flyToBounds(L.latLngBounds(allCoords), {
      padding: [36, 36],
      duration: 0.85,
    });
  }

  // Cria os marcadores para todas as cidades atendidas
  Object.entries(SERVICE_AREAS).forEach(([key, area]) => {
    const marker = L.marker(area.coords, {
      icon: createMarkerIcon(key === DEFAULT_CITY),
      zIndexOffset: key === DEFAULT_CITY ? 500 : 0,
      title: area.name,
    })
      .addTo(map)
      .bindPopup(createPopupContent(area), {
        maxWidth: 240,
      });

    marker.on('click', () => {
      updateActiveState(key);
    });

    markers[key] = marker;
  });

  // Controle customizado no canto superior direito (Danbury / All Areas)
  const ViewControl = L.Control.extend({
    options: { position: 'topright' },
    onAdd() {
      const container = L.DomUtil.create('div', 'map-view-control');
      L.DomEvent.disableClickPropagation(container);

      const danburyBtn = L.DomUtil.create('button', 'map-view-btn', container);
      danburyBtn.type = 'button';
      danburyBtn.textContent = 'Danbury';
      danburyBtn.title = 'Center map on Danbury, CT';
      danburyBtn.addEventListener('click', () => {
        focusCity(DEFAULT_CITY, { openPopup: true, animate: true });
      });

      const allBtn = L.DomUtil.create('button', 'map-view-btn', container);
      allBtn.type = 'button';
      allBtn.textContent = 'All Areas';
      allBtn.title = 'Show all service areas';
      allBtn.addEventListener('click', fitAllAreas);

      return container;
    },
  });
  map.addControl(new ViewControl());

  // Conecta as pílulas de cidade ao mapa (clique e teclado)
  cityPills.forEach((pill) => {
    const cityKey = pill.dataset.city;
    if (!SERVICE_AREAS[cityKey]) return;

    pill.addEventListener('click', () => {
      focusCity(cityKey, { openPopup: true, animate: true });
    });

    pill.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        focusCity(cityKey, { openPopup: true, animate: true });
      }
    });
  });

  // Preenche automaticamente o ZIP code no formulário ao clicar em "Free Estimate" no popup
  mapContainer.addEventListener('click', (event) => {
    const cta = event.target.closest('.map-popup-cta');
    if (!cta) return;
    const zip = cta.getAttribute('data-zip');
    if (zip && zipInput) {
      zipInput.value = zip;
    }
  });

  // Garante o estado inicial centrado em Danbury
  updateActiveState(activeCityKey);
}
