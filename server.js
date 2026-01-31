const express = require('express');
const cors = require('cors');
const path = require('path');
const { scrapeAllEvents } = require('./scrapers');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// API endpoint to get events
app.get('/api/events', async (req, res) => {
  try {
    const { lat, lng } = req.query;
    
    if (!lat || !lng) {
      return res.status(400).json({ error: 'Latitude and longitude are required' });
    }

    const userLocation = {
      lat: parseFloat(lat),
      lng: parseFloat(lng)
    };

    // Scrape events from all sources
    const allEvents = await scrapeAllEvents(userLocation);
    
    // Filter out paid events (only keep free ones)
    const freeEvents = allEvents.filter(event => event.isFree);
    
    // Calculate distance and sort by distance
    const eventsWithDistance = freeEvents.map(event => ({
      ...event,
      distance: calculateDistance(userLocation, event.location)
    }));
    
    eventsWithDistance.sort((a, b) => a.distance - b.distance);
    
    res.json(eventsWithDistance);
  } catch (error) {
    console.error('Error fetching events:', error);
    res.status(500).json({ error: 'Failed to fetch events' });
  }
});

// Haversine formula to calculate distance between two points
function calculateDistance(point1, point2) {
  const R = 3959; // Earth's radius in miles
  const dLat = toRad(point2.lat - point1.lat);
  const dLng = toRad(point2.lng - point1.lng);
  const a = 
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(point1.lat)) * Math.cos(toRad(point2.lat)) *
    Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10; // Round to 1 decimal place
}

function toRad(deg) {
  return deg * (Math.PI / 180);
}

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
