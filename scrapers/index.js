const axios = require('axios');
const cheerio = require('cheerio');

// Configuration for scrapers - add your local sources here
const SCRAPER_CONFIGS = {
  // Example municipal calendar URLs - replace with your local ones
  municipal: [
    // 'https://your-city.gov/events',
  ],
  // Example library calendar URLs - replace with your local ones  
  library: [
    // 'https://your-library.org/calendar',
  ]
};

/**
 * Main function to scrape all configured event sources
 */
async function scrapeAllEvents(userLocation) {
  const events = [];
  
  // Scrape municipal events
  for (const url of SCRAPER_CONFIGS.municipal) {
    try {
      const municipalEvents = await scrapeMunicipalEvents(url, userLocation);
      events.push(...municipalEvents);
    } catch (error) {
      console.error(`Failed to scrape municipal events from ${url}:`, error.message);
    }
  }
  
  // Scrape library events
  for (const url of SCRAPER_CONFIGS.library) {
    try {
      const libraryEvents = await scrapeLibraryEvents(url, userLocation);
      events.push(...libraryEvents);
    } catch (error) {
      console.error(`Failed to scrape library events from ${url}:`, error.message);
    }
  }
  
  // If no real sources configured, use sample data for demo
  if (events.length === 0) {
    return getSampleEvents(userLocation);
  }
  
  return events;
}

/**
 * Generic municipal events scraper
 * Customize selectors based on your local municipality's website structure
 */
async function scrapeMunicipalEvents(url, userLocation) {
  const response = await axios.get(url, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (compatible; LocalEventsBot/1.0)'
    },
    timeout: 10000
  });
  
  const $ = cheerio.load(response.data);
  const events = [];
  
  // Example selectors - adjust for your municipality's website
  $('.event-item, .calendar-event, [data-event]').each((i, el) => {
    const $el = $(el);
    
    const title = $el.find('.event-title, .title, h3, h4').first().text().trim();
    const dateText = $el.find('.event-date, .date, time').first().text().trim();
    const description = $el.find('.event-description, .description, p').first().text().trim();
    const locationText = $el.find('.event-location, .location, .venue').first().text().trim();
    const priceText = $el.find('.event-price, .price, .cost').first().text().trim().toLowerCase();
    
    // Determine if event is free
    const isFree = determineFreeStatus(priceText, $el.text());
    
    if (title) {
      events.push({
        id: `municipal-${i}-${Date.now()}`,
        title,
        date: parseDate(dateText),
        dateDisplay: dateText,
        description: description || 'No description available',
        venue: locationText || 'Municipal venue',
        source: 'Municipal Calendar',
        sourceUrl: url,
        isFree,
        category: 'municipal',
        location: generateNearbyLocation(userLocation)
      });
    }
  });
  
  return events;
}

/**
 * Generic library events scraper
 * Customize selectors based on your local library's website structure
 */
async function scrapeLibraryEvents(url, userLocation) {
  const response = await axios.get(url, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (compatible; LocalEventsBot/1.0)'
    },
    timeout: 10000
  });
  
  const $ = cheerio.load(response.data);
  const events = [];
  
  // Example selectors - adjust for your library's website
  $('.event, .program, .calendar-item, [data-event-id]').each((i, el) => {
    const $el = $(el);
    
    const title = $el.find('.event-title, .program-name, h3, h4, a').first().text().trim();
    const dateText = $el.find('.event-date, .date, time, .when').first().text().trim();
    const description = $el.find('.event-description, .summary, p').first().text().trim();
    const locationText = $el.find('.branch, .location, .where').first().text().trim();
    const priceText = $el.find('.price, .cost, .fee').first().text().trim().toLowerCase();
    
    // Most library events are free
    const isFree = determineFreeStatus(priceText, $el.text(), true);
    
    if (title) {
      events.push({
        id: `library-${i}-${Date.now()}`,
        title,
        date: parseDate(dateText),
        dateDisplay: dateText,
        description: description || 'No description available',
        venue: locationText || 'Local Library',
        source: 'Library Calendar',
        sourceUrl: url,
        isFree,
        category: 'library',
        location: generateNearbyLocation(userLocation)
      });
    }
  });
  
  return events;
}

/**
 * Determine if an event is free based on price text and context
 */
function determineFreeStatus(priceText, fullText, defaultFree = false) {
  const freeIndicators = ['free', 'no cost', 'no charge', 'complimentary', '$0', 'gratis'];
  const paidIndicators = ['$', '€', '£', 'ticket', 'admission', 'fee', 'cost:', 'price:'];
  
  const textLower = (priceText + ' ' + fullText).toLowerCase();
  
  // Check for explicit free indicators
  if (freeIndicators.some(indicator => textLower.includes(indicator))) {
    return true;
  }
  
  // Check for paid indicators (excluding "free" context)
  if (paidIndicators.some(indicator => {
    if (indicator === '$' && textLower.includes('$0')) return false;
    return textLower.includes(indicator) && !textLower.includes('free');
  })) {
    return false;
  }
  
  return defaultFree;
}

/**
 * Parse various date formats into a Date object
 */
function parseDate(dateText) {
  if (!dateText) return new Date();
  
  // Try various date formats
  const parsed = new Date(dateText);
  if (!isNaN(parsed.getTime())) {
    return parsed;
  }
  
  // Handle relative dates
  const lower = dateText.toLowerCase();
  const today = new Date();
  
  if (lower.includes('today')) return today;
  if (lower.includes('tomorrow')) {
    today.setDate(today.getDate() + 1);
    return today;
  }
  
  return new Date();
}

/**
 * Generate a random nearby location for demo purposes
 * In production, geocode actual addresses
 */
function generateNearbyLocation(center) {
  const radiusMiles = 10;
  const radiusDegrees = radiusMiles / 69; // Approximate degrees per mile
  
  return {
    lat: center.lat + (Math.random() - 0.5) * radiusDegrees * 2,
    lng: center.lng + (Math.random() - 0.5) * radiusDegrees * 2
  };
}

/**
 * Sample events for demonstration when no real sources are configured
 */
function getSampleEvents(userLocation) {
  const today = new Date();
  
  const sampleEvents = [
    {
      title: 'Community Yoga in the Park',
      description: 'Free outdoor yoga session for all skill levels. Bring your own mat.',
      venue: 'Central Park Pavilion',
      category: 'municipal',
      source: 'Parks & Recreation',
      daysFromNow: 1,
      isFree: true
    },
    {
      title: 'Children\'s Storytime',
      description: 'Interactive storytime for ages 3-6. Songs, stories, and crafts included.',
      venue: 'Main Library - Children\'s Section',
      category: 'library',
      source: 'Public Library',
      daysFromNow: 0,
      isFree: true
    },
    {
      title: 'City Council Town Hall',
      description: 'Open forum to discuss upcoming city projects and community concerns.',
      venue: 'City Hall - Room 201',
      category: 'municipal',
      source: 'City Government',
      daysFromNow: 3,
      isFree: true
    },
    {
      title: 'Tech Help Desk',
      description: 'Get free help with your smartphone, tablet, or computer. Walk-ins welcome.',
      venue: 'Westside Branch Library',
      category: 'library',
      source: 'Public Library',
      daysFromNow: 2,
      isFree: true
    },
    {
      title: 'Summer Concert Series',
      description: 'Live jazz music in the town square. Food trucks available.',
      venue: 'Downtown Plaza',
      category: 'municipal',
      source: 'Cultural Arts Department',
      daysFromNow: 5,
      isFree: true
    },
    {
      title: 'Book Club: Mystery Lovers',
      description: 'Monthly book club meeting. This month: "The Silent Patient".',
      venue: 'East Branch Library',
      category: 'library',
      source: 'Public Library',
      daysFromNow: 7,
      isFree: true
    },
    {
      title: 'Farmers Market',
      description: 'Fresh local produce, crafts, and live music every Saturday.',
      venue: 'Community Center Parking Lot',
      category: 'municipal',
      source: 'Chamber of Commerce',
      daysFromNow: 4,
      isFree: true
    },
    {
      title: 'Job Search Workshop',
      description: 'Learn resume writing and interview skills. Computers provided.',
      venue: 'Main Library - Meeting Room A',
      category: 'library',
      source: 'Public Library',
      daysFromNow: 6,
      isFree: true
    },
    {
      title: 'Community Garden Open Day',
      description: 'Tour the community garden and learn about available plots.',
      venue: 'Riverside Community Garden',
      category: 'municipal',
      source: 'Parks & Recreation',
      daysFromNow: 8,
      isFree: true
    },
    {
      title: 'ESL Conversation Circle',
      description: 'Practice English in a friendly, informal setting. All levels welcome.',
      venue: 'North Branch Library',
      category: 'library',
      source: 'Public Library',
      daysFromNow: 1,
      isFree: true
    },
    {
      title: 'Senior Fitness Class',
      description: 'Low-impact exercise class for adults 55+. No experience needed.',
      venue: 'Recreation Center - Gym B',
      category: 'municipal',
      source: 'Senior Services',
      daysFromNow: 2,
      isFree: true
    },
    {
      title: 'Teen Gaming Night',
      description: 'Video game tournament for teens. Pizza provided!',
      venue: 'Main Library - Teen Zone',
      category: 'library',
      source: 'Public Library',
      daysFromNow: 3,
      isFree: true
    },
    // Including some paid events to demonstrate filtering
    {
      title: 'Gala Fundraiser Dinner',
      description: 'Annual charity gala supporting local schools. $75 per ticket.',
      venue: 'Grand Ballroom',
      category: 'municipal',
      source: 'School District',
      daysFromNow: 14,
      isFree: false
    },
    {
      title: 'Author Talk & Book Signing',
      description: 'Meet bestselling author. Event is free but book purchase required.',
      venue: 'Main Library Auditorium',
      category: 'library',
      source: 'Public Library',
      daysFromNow: 10,
      isFree: false
    }
  ];
  
  return sampleEvents.map((event, i) => {
    const eventDate = new Date(today);
    eventDate.setDate(eventDate.getDate() + event.daysFromNow);
    
    return {
      id: `sample-${i}-${Date.now()}`,
      title: event.title,
      date: eventDate,
      dateDisplay: eventDate.toLocaleDateString('en-US', { 
        weekday: 'long', 
        month: 'long', 
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit'
      }),
      description: event.description,
      venue: event.venue,
      source: event.source,
      sourceUrl: '#',
      isFree: event.isFree,
      category: event.category,
      location: generateNearbyLocation(userLocation)
    };
  });
}

module.exports = { scrapeAllEvents };
