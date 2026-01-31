// Local Events App - Frontend JavaScript

const API_BASE = '';
let allEvents = [];
let currentFilter = 'all';

// DOM Elements
const locationStatus = document.getElementById('location-status');
const locationInfo = document.getElementById('location-info');
const locationText = document.getElementById('location-text');
const eventsContainer = document.getElementById('events-container');
const errorContainer = document.getElementById('error-container');
const errorMessage = document.getElementById('error-message');
const noEventsContainer = document.getElementById('no-events');
const refreshBtn = document.getElementById('refresh-btn');
const retryBtn = document.getElementById('retry-btn');
const filterBtns = document.querySelectorAll('.filter-btn');

// Initialize app
document.addEventListener('DOMContentLoaded', init);

function init() {
  setupEventListeners();
  getLocationAndFetchEvents();
}

function setupEventListeners() {
  refreshBtn.addEventListener('click', () => getLocationAndFetchEvents());
  retryBtn.addEventListener('click', () => getLocationAndFetchEvents());
  
  filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      filterBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      currentFilter = btn.dataset.filter;
      renderEvents();
    });
  });
}

function getLocationAndFetchEvents() {
  showLoading();
  
  if (!navigator.geolocation) {
    showError('Geolocation is not supported by your browser. Please use a modern browser.');
    return;
  }
  
  navigator.geolocation.getCurrentPosition(
    position => {
      const { latitude, longitude } = position.coords;
      updateLocationDisplay(latitude, longitude);
      fetchEvents(latitude, longitude);
    },
    error => {
      let message = 'Unable to get your location. ';
      switch (error.code) {
        case error.PERMISSION_DENIED:
          message += 'Please enable location permissions in your browser settings.';
          break;
        case error.POSITION_UNAVAILABLE:
          message += 'Location information is unavailable.';
          break;
        case error.TIMEOUT:
          message += 'Location request timed out. Please try again.';
          break;
        default:
          message += 'An unknown error occurred.';
      }
      showError(message);
    },
    {
      enableHighAccuracy: true,
      timeout: 10000,
      maximumAge: 300000 // Cache for 5 minutes
    }
  );
}

async function fetchEvents(lat, lng) {
  showLoadingSkeleton();
  
  try {
    const response = await fetch(`${API_BASE}/api/events?lat=${lat}&lng=${lng}`);
    
    if (!response.ok) {
      throw new Error(`Server error: ${response.status}`);
    }
    
    const events = await response.json();
    allEvents = events;
    
    if (events.length === 0) {
      showNoEvents();
    } else {
      renderEvents();
    }
  } catch (error) {
    console.error('Error fetching events:', error);
    showError('Failed to load events. Please check your connection and try again.');
  }
}

function updateLocationDisplay(lat, lng) {
  locationStatus.classList.add('hidden');
  locationInfo.classList.remove('hidden');
  
  // Try to get a readable location name
  reverseGeocode(lat, lng).then(name => {
    locationText.textContent = `📍 ${name}`;
  }).catch(() => {
    locationText.textContent = `📍 ${lat.toFixed(4)}, ${lng.toFixed(4)}`;
  });
}

async function reverseGeocode(lat, lng) {
  try {
    const response = await fetch(
      `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json`,
      { headers: { 'User-Agent': 'LocalEventsApp/1.0' } }
    );
    const data = await response.json();
    
    const city = data.address.city || data.address.town || data.address.village || '';
    const state = data.address.state || '';
    
    if (city && state) {
      return `${city}, ${state}`;
    }
    return data.display_name.split(',').slice(0, 2).join(',');
  } catch {
    throw new Error('Geocoding failed');
  }
}

function renderEvents() {
  const filtered = currentFilter === 'all' 
    ? allEvents 
    : allEvents.filter(e => e.category === currentFilter);
  
  if (filtered.length === 0) {
    eventsContainer.innerHTML = '';
    noEventsContainer.classList.remove('hidden');
    errorContainer.classList.add('hidden');
    return;
  }
  
  noEventsContainer.classList.add('hidden');
  errorContainer.classList.add('hidden');
  
  eventsContainer.innerHTML = filtered.map(event => createEventCard(event)).join('');
}

function createEventCard(event) {
  const categoryBadge = event.category === 'library' 
    ? '<span class="event-badge badge-library">📚 Library</span>'
    : '<span class="event-badge badge-municipal">🏛️ Municipal</span>';
  
  return `
    <article class="event-card" data-category="${event.category}">
      <div class="event-header">
        <h2 class="event-title">${escapeHtml(event.title)}</h2>
        <span class="event-distance">${event.distance} mi</span>
      </div>
      
      <div class="event-meta">
        <span>📅 ${escapeHtml(event.dateDisplay)}</span>
        <span>📍 ${escapeHtml(event.venue)}</span>
      </div>
      
      <p class="event-description">${escapeHtml(event.description)}</p>
      
      <div class="event-footer">
        <span class="event-source">Source: ${escapeHtml(event.source)}</span>
        <div>
          <span class="event-badge badge-free">✓ Free</span>
          ${categoryBadge}
        </div>
      </div>
    </article>
  `;
}

function showLoading() {
  locationStatus.classList.remove('hidden');
  locationInfo.classList.add('hidden');
  eventsContainer.innerHTML = '';
  errorContainer.classList.add('hidden');
  noEventsContainer.classList.add('hidden');
}

function showLoadingSkeleton() {
  errorContainer.classList.add('hidden');
  noEventsContainer.classList.add('hidden');
  
  eventsContainer.innerHTML = Array(3).fill(`
    <div class="skeleton-card">
      <div class="skeleton skeleton-title"></div>
      <div class="skeleton skeleton-text"></div>
      <div class="skeleton skeleton-text"></div>
      <div class="skeleton skeleton-text short"></div>
    </div>
  `).join('');
}

function showError(message) {
  locationStatus.classList.add('hidden');
  locationInfo.classList.add('hidden');
  eventsContainer.innerHTML = '';
  noEventsContainer.classList.add('hidden');
  errorContainer.classList.remove('hidden');
  errorMessage.textContent = message;
}

function showNoEvents() {
  eventsContainer.innerHTML = '';
  errorContainer.classList.add('hidden');
  noEventsContainer.classList.remove('hidden');
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}
