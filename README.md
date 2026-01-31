# Local Free Events App

A geolocation-based web app that displays free municipal and library events near you, sorted by distance.

## Features

- 📍 **Geolocation-based** - Automatically detects your location
- 🆓 **Free events only** - Filters out paid events
- 📏 **Distance sorting** - Events sorted from nearest to farthest
- 🏛️ **Multiple sources** - Scrapes municipal calendars and library events
- 🔍 **Filter by type** - View all events, or filter by municipal/library
- 📱 **Mobile-friendly** - Responsive design works on all devices
- 🔐 **No login required** - Just open and use

## Quick Start

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Start the server:**
   ```bash
   npm start
   ```

3. **Open in browser:**
   Navigate to `http://localhost:3000`

4. **Allow location access** when prompted

## Configuration

### Adding Real Event Sources

Edit `scrapers/index.js` to add your local event sources:

```javascript
const SCRAPER_CONFIGS = {
  municipal: [
    'https://your-city.gov/events',
    'https://your-city.gov/parks-recreation/calendar',
  ],
  library: [
    'https://your-library.org/events',
    'https://your-library.org/programs',
  ]
};
```

### Customizing Scrapers

The scrapers use generic CSS selectors that work with many municipal and library websites. You may need to customize the selectors in `scrapers/index.js` based on your local websites' HTML structure.

Common selectors to adjust:
- Event title: `.event-title`, `.title`, `h3`
- Event date: `.event-date`, `.date`, `time`
- Event location: `.event-location`, `.location`, `.venue`
- Event price: `.event-price`, `.price`, `.cost`

## Demo Mode

When no real sources are configured, the app displays sample events for demonstration purposes. These sample events are generated near your current location.

## API Endpoints

### GET /api/events

Fetch events near a location.

**Query Parameters:**
- `lat` (required) - Latitude
- `lng` (required) - Longitude

**Response:**
```json
[
  {
    "id": "sample-0-1234567890",
    "title": "Community Yoga in the Park",
    "date": "2026-02-02T10:00:00.000Z",
    "dateDisplay": "Monday, February 2 at 10:00 AM",
    "description": "Free outdoor yoga session for all skill levels.",
    "venue": "Central Park Pavilion",
    "source": "Parks & Recreation",
    "isFree": true,
    "category": "municipal",
    "distance": 1.2
  }
]
```

## Project Structure

```
local-events-app/
├── package.json
├── server.js           # Express server & API
├── scrapers/
│   └── index.js        # Event scraping logic
├── public/
│   ├── index.html      # Main HTML page
│   ├── styles.css      # Styles
│   └── app.js          # Frontend JavaScript
└── README.md
```

## Technologies

- **Backend:** Node.js, Express
- **Scraping:** Axios, Cheerio
- **Frontend:** Vanilla JavaScript, CSS3
- **Geolocation:** Browser Geolocation API
- **Reverse Geocoding:** OpenStreetMap Nominatim

## Privacy

- Location data is only used to calculate distances
- No personal data is stored or transmitted
- All processing happens locally on the server

## License

MIT
