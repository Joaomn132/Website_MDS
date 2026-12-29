document.addEventListener('DOMContentLoaded', () => {
  initServiceMap();
  initPortfolioLightbox();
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

function initPortfolioLightbox() {
  const lightbox = document.getElementById('portfolio-lightbox');
  const cards = Array.from(document.querySelectorAll('.bento-card'));
  if (!lightbox || cards.length === 0) return;

  const frame = document.getElementById('lightbox-frame');
  const imageEl = document.getElementById('lightbox-image');
  const locationEl = document.getElementById('lightbox-location');
  const locationTextEl = document.getElementById('lightbox-location-text');
  const titleEl = document.getElementById('lightbox-title');
  const descEl = document.getElementById('lightbox-description');
  const counterEl = document.getElementById('lightbox-counter');

  const closeBtn = document.getElementById('lightbox-close');
  const prevBtn = document.getElementById('lightbox-prev');
  const nextBtn = document.getElementById('lightbox-next');
  const zoomInBtn = document.getElementById('lightbox-zoom-in');
  const zoomOutBtn = document.getElementById('lightbox-zoom-out');
  const zoomResetBtn = document.getElementById('lightbox-zoom-reset');

  const projects = cards.map((card) => {
    const img = card.querySelector('img');
    return {
      src: img ? img.getAttribute('src') : '',
      alt: img ? img.getAttribute('alt') : '',
      title: card.dataset.title || (img ? img.alt : 'Project'),
      location: card.dataset.location || '',
      description: card.dataset.description || '',
      triggerEl: card,
    };
  });

  const MIN_ZOOM = 1;
  const MAX_ZOOM = 3.5;
  const ZOOM_STEP = 0.5;

  let currentIndex = 0;
  let isOpen = false;
  let zoom = 1;
  let panX = 0;
  let panY = 0;

  // Estado de arraste (mouse) e gestos (touch)
  let isDragging = false;
  let dragMoved = false;
  let dragStartX = 0;
  let dragStartY = 0;
  let panStartX = 0;
  let panStartY = 0;

  let pinchStartDist = 0;
  let pinchStartZoom = 1;
  let swipeStartX = 0;
  let swipeStartY = 0;
  let isSwiping = false;
  let lastTapTime = 0;
  let lastTouchEndTime = 0;
  let lastClickZoomInTime = 0;

  function clamp(value, min, max) {
    return Math.min(Math.max(value, min), max);
  }

  function clampPan() {
    if (zoom <= MIN_ZOOM) {
      panX = 0;
      panY = 0;
      return;
    }

    const maxPanX = Math.max(0, (imageEl.offsetWidth * (zoom - 1)) / 2);
    const maxPanY = Math.max(0, (imageEl.offsetHeight * (zoom - 1)) / 2);
    panX = clamp(panX, -maxPanX, maxPanX);
    panY = clamp(panY, -maxPanY, maxPanY);
  }

  function applyTransform() {
    clampPan();
    imageEl.style.transform = `translate3d(${panX}px, ${panY}px, 0) scale(${zoom})`;
    frame.classList.toggle('is-zoomed', zoom > MIN_ZOOM);
    zoomResetBtn.textContent = `${Math.round(zoom * 100)}%`;
    zoomOutBtn.disabled = zoom <= MIN_ZOOM;
    zoomInBtn.disabled = zoom >= MAX_ZOOM;
  }

  function setZoom(nextZoom, clientX = null, clientY = null) {
    const clampedZoom = clamp(Number(nextZoom.toFixed(2)), MIN_ZOOM, MAX_ZOOM);
    if (clampedZoom === zoom) return;

    const prevZoom = zoom;
    if (clampedZoom === MIN_ZOOM) {
      panX = 0;
      panY = 0;
    } else if (clientX !== null && clientY !== null) {
      const rect = frame.getBoundingClientRect();
      const offsetX = clientX - (rect.left + rect.width / 2);
      const offsetY = clientY - (rect.top + rect.height / 2);
      panX = offsetX - ((offsetX - panX) / prevZoom) * clampedZoom;
      panY = offsetY - ((offsetY - panY) / prevZoom) * clampedZoom;
    } else {
      panX = (panX / prevZoom) * clampedZoom;
      panY = (panY / prevZoom) * clampedZoom;
    }

    zoom = clampedZoom;
    applyTransform();
  }

  function resetZoom() {
    zoom = MIN_ZOOM;
    panX = 0;
    panY = 0;
    frame.classList.remove('is-dragging');
    applyTransform();
  }

  function renderProject(index) {
    currentIndex = (index + projects.length) % projects.length;
    const project = projects[currentIndex];

    resetZoom();
    imageEl.src = project.src;
    imageEl.alt = project.alt;
    titleEl.textContent = project.title;
    descEl.textContent = project.description;
    counterEl.textContent = `${currentIndex + 1} / ${projects.length}`;

    if (project.location) {
      locationTextEl.textContent = project.location;
      locationEl.style.display = 'inline-flex';
    } else {
      locationEl.style.display = 'none';
    }
  }

  function openLightbox(index) {
    renderProject(index);
    isOpen = true;
    lightbox.classList.add('is-open');
    lightbox.setAttribute('aria-hidden', 'false');
    document.body.classList.add('lightbox-open');
    closeBtn.focus({ preventScroll: true });
  }

  function closeLightbox() {
    if (!isOpen) return;
    isOpen = false;
    lightbox.classList.remove('is-open');
    lightbox.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('lightbox-open');
    resetZoom();

    const trigger = projects[currentIndex]?.triggerEl;
    if (trigger) {
      trigger.focus({ preventScroll: true });
    }
  }

  // Abre o lightbox ao clicar ou pressionar Enter/Espaço em qualquer card do portfólio
  cards.forEach((card, index) => {
    card.addEventListener('click', () => openLightbox(index));
    card.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        openLightbox(index);
      }
    });

    // Se existir algum link apontando para o ID deste card (ex: href="#bento-services"), abre o lightbox ao clicar
    if (card.id) {
      document.querySelectorAll(`a[href="#${card.id}"]`).forEach((link) => {
        link.addEventListener('click', (event) => {
          event.preventDefault();
          card.scrollIntoView({ behavior: 'smooth', block: 'center' });
          openLightbox(index);
        });
      });
    }
  });

  // Botões principais
  closeBtn.addEventListener('click', closeLightbox);
  prevBtn.addEventListener('click', () => renderProject(currentIndex - 1));
  nextBtn.addEventListener('click', () => renderProject(currentIndex + 1));
  zoomInBtn.addEventListener('click', () => setZoom(zoom + ZOOM_STEP));
  zoomOutBtn.addEventListener('click', () => setZoom(zoom - ZOOM_STEP));
  zoomResetBtn.addEventListener('click', resetZoom);

  // Fecha ao clicar na área embaçada fora da foto e dos botões
  lightbox.addEventListener('click', (event) => {
    if (event.target === lightbox || event.target.classList.contains('lightbox-stage')) {
      closeLightbox();
    }
  });

  // Zoom com a roda do mouse sobre a imagem
  frame.addEventListener(
    'wheel',
    (event) => {
      if (!isOpen) return;
      event.preventDefault();
      const delta = event.deltaY < 0 ? 0.35 : -0.35;
      setZoom(zoom + delta, event.clientX, event.clientY);
    },
    { passive: false }
  );

  // Clique para dar zoom (1x -> 2x) e arraste para mover quando ampliado
  frame.addEventListener('mousedown', (event) => {
    if (event.button !== 0) return;
    event.preventDefault();
    dragMoved = false;
    dragStartX = event.clientX;
    dragStartY = event.clientY;
    panStartX = panX;
    panStartY = panY;

    if (zoom > MIN_ZOOM) {
      isDragging = true;
      frame.classList.add('is-dragging');
    }
  });

  window.addEventListener('mousemove', (event) => {
    if (!isDragging) return;
    const dx = event.clientX - dragStartX;
    const dy = event.clientY - dragStartY;
    if (Math.abs(dx) > 4 || Math.abs(dy) > 4) {
      dragMoved = true;
    }
    panX = panStartX + dx;
    panY = panStartY + dy;
    applyTransform();
  });

  window.addEventListener('mouseup', () => {
    if (!isDragging) return;
    isDragging = false;
    frame.classList.remove('is-dragging');
  });

  frame.addEventListener('click', (event) => {
    if (Date.now() - lastTouchEndTime < 500) return;
    if (dragMoved) {
      dragMoved = false;
      return;
    }
    if (zoom === MIN_ZOOM) {
      lastClickZoomInTime = Date.now();
      setZoom(2, event.clientX, event.clientY);
    }
  });

  frame.addEventListener('dblclick', (event) => {
    if (Date.now() - lastTouchEndTime < 500) return;
    event.preventDefault();
    if (Date.now() - lastClickZoomInTime < 400) return;
    if (zoom > MIN_ZOOM) {
      resetZoom();
    } else {
      setZoom(2.2, event.clientX, event.clientY);
    }
  });

  // Suporte completo a touch: pinch-to-zoom, pan, double-tap e swipe entre fotos
  function getTouchDistance(touches) {
    const dx = touches[0].clientX - touches[1].clientX;
    const dy = touches[0].clientY - touches[1].clientY;
    return Math.hypot(dx, dy);
  }

  frame.addEventListener(
    'touchstart',
    (event) => {
      if (event.touches.length === 2) {
        isDragging = false;
        isSwiping = false;
        pinchStartDist = getTouchDistance(event.touches);
        pinchStartZoom = zoom;
        frame.classList.add('is-dragging');
      } else if (event.touches.length === 1) {
        const touch = event.touches[0];
        const now = Date.now();
        if (now - lastTapTime < 280) {
          event.preventDefault();
          if (zoom > MIN_ZOOM) {
            resetZoom();
          } else {
            setZoom(2.2, touch.clientX, touch.clientY);
          }
          lastTapTime = 0;
          return;
        }
        lastTapTime = now;

        if (zoom > MIN_ZOOM) {
          isDragging = true;
          dragStartX = touch.clientX;
          dragStartY = touch.clientY;
          panStartX = panX;
          panStartY = panY;
          frame.classList.add('is-dragging');
        } else {
          isSwiping = true;
          swipeStartX = touch.clientX;
          swipeStartY = touch.clientY;
        }
      }
    },
    { passive: false }
  );

  frame.addEventListener(
    'touchmove',
    (event) => {
      if (event.touches.length === 2 && pinchStartDist > 0) {
        event.preventDefault();
        const currentDist = getTouchDistance(event.touches);
        const centerX = (event.touches[0].clientX + event.touches[1].clientX) / 2;
        const centerY = (event.touches[0].clientY + event.touches[1].clientY) / 2;
        setZoom(pinchStartZoom * (currentDist / pinchStartDist), centerX, centerY);
      } else if (event.touches.length === 1 && isDragging) {
        event.preventDefault();
        const touch = event.touches[0];
        panX = panStartX + (touch.clientX - dragStartX);
        panY = panStartY + (touch.clientY - dragStartY);
        applyTransform();
      }
    },
    { passive: false }
  );

  frame.addEventListener('touchend', (event) => {
    lastTouchEndTime = Date.now();
    if (event.touches.length < 2) {
      pinchStartDist = 0;
    }

    if (event.touches.length === 0) {
      if (isSwiping && zoom === MIN_ZOOM && event.changedTouches.length === 1) {
        const touch = event.changedTouches[0];
        const dx = touch.clientX - swipeStartX;
        const dy = touch.clientY - swipeStartY;
        if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.4) {
          renderProject(dx < 0 ? currentIndex + 1 : currentIndex - 1);
        }
      }
      isDragging = false;
      isSwiping = false;
      frame.classList.remove('is-dragging');
    }
  });

  // Atalhos de teclado
  document.addEventListener('keydown', (event) => {
    if (!isOpen) return;
    if (event.key === 'Escape') {
      closeLightbox();
    } else if (event.key === 'ArrowLeft') {
      renderProject(currentIndex - 1);
    } else if (event.key === 'ArrowRight') {
      renderProject(currentIndex + 1);
    } else if (event.key === '+' || event.key === '=') {
      setZoom(zoom + ZOOM_STEP);
    } else if (event.key === '-') {
      setZoom(zoom - ZOOM_STEP);
    } else if (event.key === '0') {
      resetZoom();
    }
  });

  window.addEventListener('resize', () => {
    if (isOpen) applyTransform();
  });
}
