/**
 * Secure Service Worker for Neon Auth PWA
 * 
 * SECURITY PRINCIPLES:
 * 1. Never cache authentication API calls
 * 2. Never cache requests with sensitive headers (Authorization, tokens)
 * 3. Never cache POST/PUT/DELETE requests to auth endpoints
 * 4. Always fetch auth-related content from network
 * 5. Cache only static assets and UI shells
 * 
 * @author Security-First PWA Architecture
 * @version 1.0.0
 */

// ============================================
// CACHE CONFIGURATION
// ============================================

const CACHE_NAME = 'neon-auth-v1';
const STATIC_ASSETS = [
  '/',
  '/icons/icon-192x192.png',
  '/icons/icon-512x512.png'
];

// Security-critical: Patterns that should NEVER be cached
const AUTH_API_PATTERNS = [
  /\/api\/auth/i,           // Auth API endpoints
  /\/auth\/api/i,           // Alternative auth API pattern
  /\/api\/session/i,        // Session API
  /\/api\/token/i,          // Token endpoints
  /\/api\/login/i,          // Login endpoints
  /\/api\/logout/i,         // Logout endpoints
  /\/api\/signup/i,         // Registration endpoints
  /\/api\/password/i,       // Password-related endpoints
  /\/api\/user\/me/i,       // Current user endpoint
  /\/api\/verify/i,         // Verification endpoints
  /\/api\/oauth/i,          // OAuth endpoints
  /\/api\/magic-link/i,     // Magic link endpoints
  /\/api\/reset-password/i  // Password reset
];

// Auth page patterns - cache UI shell only, never form data
const AUTH_PAGE_PATTERNS = [
  /\/auth/i,                // Auth pages
  /\/login/i,               // Login pages
  /\/signup/i,              // Signup pages
  /\/register/i,            // Registration pages
  /\/forgot-password/i,     // Password reset pages
  /\/reset-password/i       // Password reset pages
];

// Sensitive headers that should trigger network-only
const SENSITIVE_HEADERS = [
  'authorization',
  'x-auth-token',
  'x-access-token',
  'x-refresh-token',
  'x-session-token',
  'x-api-key',
  'cookie'
];

// Sensitive content patterns in URLs or body
const SENSITIVE_PATTERNS = [
  /password/i,
  /token/i,
  /session/i,
  /secret/i,
  /api[_-]?key/i,
  /auth/i,
  /credential/i,
  /bearer/i
];

// ============================================
// INSTALL EVENT - Cache Static Assets
// ============================================

self.addEventListener('install', (event) => {
  console.log('[SW:SECURITY] Installing Service Worker v1...');
  
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => {
        console.log('[SW:SECURITY] Caching static assets:', STATIC_ASSETS);
        return cache.addAll(STATIC_ASSETS);
      })
      .then(() => {
        console.log('[SW:SECURITY] Static assets cached successfully');
        // Skip waiting to activate immediately
        return self.skipWaiting();
      })
      .catch((error) => {
        console.error('[SW:SECURITY] Failed to cache static assets:', error);
      })
  );
});

// ============================================
// ACTIVATE EVENT - Clean Up Old Caches
// ============================================

self.addEventListener('activate', (event) => {
  console.log('[SW:SECURITY] Activating Service Worker v1...');
  
  event.waitUntil(
    caches.keys()
      .then((cacheNames) => {
        return Promise.all(
          cacheNames.map((cacheName) => {
            // Delete old cache versions but keep current
            if (cacheName !== CACHE_NAME) {
              console.log('[SW:SECURITY] Deleting old cache:', cacheName);
              return caches.delete(cacheName);
            }
          })
        );
      })
      .then(() => {
        console.log('[SW:SECURITY] Old caches cleaned up');
        // Take control of all clients immediately
        return self.clients.claim();
      })
  );
});

// ============================================
// FETCH EVENT - Apply Security-Focused Strategies
// ============================================

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  
  // CORS FIX: Don't intercept cross-origin requests at all
  // Let the browser handle external API calls (Neon Auth, etc.)
  if (url.origin !== self.location.origin) {
    console.log('[SW:CORS] Cross-origin request, passing through:', url.origin);
    return; // Don't call event.respondWith, let browser handle it
  }
  
  // SECURITY CHECK 1: Never cache auth API calls
  if (isAuthAPI(url, request)) {
    console.log('[SW:SECURITY] Auth API detected - Network only:', url.pathname);
    event.respondWith(
      fetch(request)
        .catch((error) => {
          console.error('[SW:SECURITY] Auth API fetch failed:', error);
          // For auth APIs, we don't return cache - let it fail
          throw error;
        })
    );
    return;
  }
  
  // SECURITY CHECK 2: Never cache requests with sensitive headers
  if (hasSensitiveHeaders(request)) {
    console.log('[SW:SECURITY] Sensitive headers detected - Network only:', url.pathname);
    event.respondWith(fetch(request));
    return;
  }
  
  // SECURITY CHECK 3: Never cache POST/PUT/DELETE to sensitive endpoints
  if (isSensitiveMethod(request)) {
    console.log('[SW:SECURITY] Sensitive method detected - Network only:', request.method, url.pathname);
    event.respondWith(fetch(request));
    return;
  }
  
  // Route to appropriate caching strategy based on request type
  if (isStaticAsset(url, request)) {
    // Cache First for static assets (JS, CSS, images, fonts)
    event.respondWith(cacheFirstStrategy(request));
  } else if (isAuthPage(url)) {
    // Network First for auth pages (UI shell only)
    event.respondWith(networkFirstStrategy(request, { cacheUIOnly: true }));
  } else if (isPage(url, request)) {
    // Network First for regular pages
    event.respondWith(networkFirstStrategy(request));
  } else {
    // Default: Stale While Revalidate
    event.respondWith(staleWhileRevalidateStrategy(request));
  }
});

// ============================================
// SECURITY HELPER FUNCTIONS
// ============================================

/**
 * Check if request is to an authentication API endpoint
 * SECURITY: Returns true if request should NEVER be cached
 * 
 * @param {URL} url - Request URL object
 * @param {Request} request - Fetch request object
 * @returns {boolean} True if auth API call
 */
function isAuthAPI(url, request) {
  const pathname = url.pathname.toLowerCase();
  const search = url.search.toLowerCase();
  
  // Check URL against auth patterns
  for (const pattern of AUTH_API_PATTERNS) {
    if (pattern.test(pathname) || pattern.test(search)) {
      return true;
    }
  }
  
  // Check for sensitive query parameters
  if (search.includes('token=') || 
      search.includes('session=') || 
      search.includes('code=') ||
      search.includes('state=')) {
    return true;
  }
  
  return false;
}

/**
 * Check if request contains sensitive headers
 * SECURITY: Returns true if request has auth tokens or credentials
 * 
 * @param {Request} request - Fetch request object
 * @returns {boolean} True if sensitive headers present
 */
function hasSensitiveHeaders(request) {
  const headers = request.headers;
  
  for (const header of SENSITIVE_HEADERS) {
    if (headers.has(header)) {
      console.log('[SW:SECURITY] Sensitive header detected:', header);
      return true;
    }
  }
  
  return false;
}

/**
 * Check if request method is sensitive (POST/PUT/DELETE to auth endpoints)
 * SECURITY: Returns true for state-changing methods on sensitive endpoints
 * 
 * @param {Request} request - Fetch request object
 * @returns {boolean} True if sensitive method
 */
function isSensitiveMethod(request) {
  const method = request.method.toUpperCase();
  const url = new URL(request.url);
  const pathname = url.pathname.toLowerCase();
  
  // Only check state-changing methods
  if (method === 'GET' || method === 'HEAD') {
    return false;
  }
  
  // Check if URL contains sensitive patterns
  for (const pattern of SENSITIVE_PATTERNS) {
    if (pattern.test(pathname)) {
      console.log('[SW:SECURITY] Sensitive pattern in POST/PUT/DELETE:', pathname);
      return true;
    }
  }
  
  // Check against auth patterns
  for (const pattern of AUTH_API_PATTERNS) {
    if (pattern.test(pathname)) {
      return true;
    }
  }
  
  // Check against auth page patterns
  for (const pattern of AUTH_PAGE_PATTERNS) {
    if (pattern.test(pathname)) {
      return true;
    }
  }
  
  return false;
}

/**
 * Check if URL is an auth page
 * SECURITY: Auth pages should use network-first with UI-only caching
 * 
 * @param {URL} url - Request URL object
 * @returns {boolean} True if auth page
 */
function isAuthPage(url) {
  const pathname = url.pathname.toLowerCase();
  
  for (const pattern of AUTH_PAGE_PATTERNS) {
    if (pattern.test(pathname)) {
      return true;
    }
  }
  
  return false;
}

/**
 * Check if request is for a static asset
 * 
 * @param {URL} url - Request URL object
 * @param {Request} request - Fetch request object
 * @returns {boolean} True if static asset
 */
function isStaticAsset(url, request) {
  const pathname = url.pathname.toLowerCase();
  const destination = request.destination;
  
  // Check by destination
  if (destination === 'script' || 
      destination === 'style' || 
      destination === 'image' || 
      destination === 'font') {
    return true;
  }
  
  // Check by extension
  const staticExtensions = /\.(js|css|png|jpg|jpeg|gif|svg|webp|ico|woff|woff2|ttf|otf|eot|json|webmanifest)$/i;
  if (staticExtensions.test(pathname)) {
    return true;
  }
  
  // Check if in static assets list
  if (STATIC_ASSETS.includes(url.pathname)) {
    return true;
  }
  
  return false;
}

/**
 * Check if request is for a page/document
 * 
 * @param {URL} url - Request URL object
 * @param {Request} request - Fetch request object
 * @returns {boolean} True if page request
 */
function isPage(url, request) {
  const destination = request.destination;
  const pathname = url.pathname;
  
  // Document requests
  if (destination === 'document') {
    return true;
  }
  
  // HTML files
  if (pathname.endsWith('.html') || pathname.endsWith('.htm')) {
    return true;
  }
  
  // Root path
  if (pathname === '/' || pathname === '') {
    return true;
  }
  
  return false;
}

// ============================================
// CACHING STRATEGIES
// ============================================

/**
 * Cache First Strategy
 * Used for: Static assets (JS, CSS, images, fonts)
 * Behavior: Try cache first, fall back to network
 * 
 * @param {Request} request - Fetch request object
 * @returns {Promise<Response>} Response from cache or network
 */
async function cacheFirstStrategy(request) {
  const cache = await caches.open(CACHE_NAME);
  
  // Try cache first
  const cachedResponse = await cache.match(request);
  
  if (cachedResponse) {
    console.log('[SW:STRATEGY] Cache First - Returning cached:', request.url);
    
    // Refresh cache in background (stale-while-revalidate pattern)
    fetch(request)
      .then((networkResponse) => {
        if (networkResponse.ok) {
          cache.put(request, networkResponse.clone());
          console.log('[SW:STRATEGY] Cache refreshed in background:', request.url);
        }
      })
      .catch(() => {
        // Silent fail for background refresh
      });
    
    return cachedResponse;
  }
  
  // Not in cache, fetch from network
  console.log('[SW:STRATEGY] Cache First - Fetching from network:', request.url);
  
  try {
    const networkResponse = await fetch(request);
    
    if (networkResponse.ok) {
      // Cache the new response
      cache.put(request, networkResponse.clone());
      console.log('[SW:STRATEGY] Cache First - Cached new response:', request.url);
    }
    
    return networkResponse;
  } catch (error) {
    console.error('[SW:STRATEGY] Cache First - Network failed:', request.url, error);
    throw error;
  }
}

/**
 * Network First Strategy
 * Used for: Pages (home page, auth pages)
 * Behavior: Try network first, fall back to cache
 * SECURITY: For auth pages, only cache the UI shell, never form data
 * 
 * @param {Request} request - Fetch request object
 * @param {Object} options - Strategy options
 * @param {boolean} options.cacheUIOnly - If true, only cache HTML shell
 * @returns {Promise<Response>} Response from network or cache
 */
async function networkFirstStrategy(request, options = {}) {
  const { cacheUIOnly = false } = options;
  const cache = await caches.open(CACHE_NAME);
  
  console.log('[SW:STRATEGY] Network First - Trying network:', request.url);
  
  try {
    const networkResponse = await fetch(request);
    
    if (networkResponse.ok) {
      // SECURITY: For auth pages, we might want to skip caching entirely
      // or only cache if it's a GET request for the UI shell
      if (cacheUIOnly && request.method === 'GET') {
        // Clone and cache the response
        cache.put(request, networkResponse.clone());
        console.log('[SW:STRATEGY] Network First - Cached UI shell:', request.url);
      } else if (!cacheUIOnly) {
        // Regular page - cache normally
        cache.put(request, networkResponse.clone());
        console.log('[SW:STRATEGY] Network First - Cached response:', request.url);
      }
    }
    
    return networkResponse;
  } catch (error) {
    console.log('[SW:STRATEGY] Network First - Network failed, trying cache:', request.url);
    
    // Network failed, try cache
    const cachedResponse = await cache.match(request);
    
    if (cachedResponse) {
      console.log('[SW:STRATEGY] Network First - Returning cached:', request.url);
      return cachedResponse;
    }
    
    // Nothing in cache
    console.error('[SW:STRATEGY] Network First - No cache available:', request.url);
    throw error;
  }
}

/**
 * Stale While Revalidate Strategy
 * Used for: Other resources (default strategy)
 * Behavior: Return cached version immediately, refresh in background
 * 
 * @param {Request} request - Fetch request object
 * @returns {Promise<Response>} Response from cache or network
 */
async function staleWhileRevalidateStrategy(request) {
  const cache = await caches.open(CACHE_NAME);
  
  // Try to get from cache
  const cachedResponse = await cache.match(request);
  
  // Always fetch from network to refresh cache
  const fetchPromise = fetch(request)
    .then((networkResponse) => {
      if (networkResponse.ok) {
        cache.put(request, networkResponse.clone());
        console.log('[SW:STRATEGY] SWR - Cache refreshed:', request.url);
      }
      return networkResponse;
    })
    .catch((error) => {
      console.log('[SW:STRATEGY] SWR - Network fetch failed:', request.url);
      throw error;
    });
  
  // Return cached version immediately if available
  if (cachedResponse) {
    console.log('[SW:STRATEGY] SWR - Returning stale cache:', request.url);
    // Don't await the fetch, let it happen in background
    fetchPromise.catch(() => {});
    return cachedResponse;
  }
  
  // No cache, wait for network
  console.log('[SW:STRATEGY] SWR - No cache, waiting for network:', request.url);
  return fetchPromise;
}

// ============================================
// MESSAGE HANDLING
// ============================================

/**
 * Handle messages from the main thread
 * Used for: Cache invalidation, skip waiting, etc.
 */
self.addEventListener('message', (event) => {
  const { type, payload } = event.data;
  
  switch (type) {
    case 'SKIP_WAITING':
      console.log('[SW:MESSAGE] Skip waiting received');
      self.skipWaiting();
      break;
      
    case 'CLEAR_CACHE':
      console.log('[SW:MESSAGE] Clear cache received');
      event.waitUntil(
        caches.delete(CACHE_NAME)
          .then(() => {
            console.log('[SW:MESSAGE] Cache cleared successfully');
            event.ports[0].postMessage({ success: true });
          })
          .catch((error) => {
            console.error('[SW:MESSAGE] Failed to clear cache:', error);
            event.ports[0].postMessage({ success: false, error: error.message });
          })
      );
      break;
      
    case 'GET_CACHE_STATUS':
      console.log('[SW:MESSAGE] Get cache status received');
      event.waitUntil(
        caches.open(CACHE_NAME)
          .then((cache) => cache.keys())
          .then((requests) => {
            event.ports[0].postMessage({ 
              success: true, 
              cacheName: CACHE_NAME,
              itemCount: requests.length,
              items: requests.map(r => r.url)
            });
          })
      );
      break;
      
    default:
      console.log('[SW:MESSAGE] Unknown message type:', type);
  }
});

// ============================================
// SYNC & PUSH (Future Extensions)
// ============================================

/**
 * Background Sync - For offline form submissions
 * SECURITY: Only queue safe, non-sensitive operations
 */
self.addEventListener('sync', (event) => {
  console.log('[SW:SYNC] Background sync event:', event.tag);
  
  // Handle specific sync tags
  if (event.tag === 'sync-non-sensitive-data') {
    // Implement safe background sync
    // NEVER sync auth data or sensitive information
  }
});

/**
 * Push Notifications - For auth alerts
 * SECURITY: Only show notifications, never process auth in SW
 */
self.addEventListener('push', (event) => {
  console.log('[SW:PUSH] Push notification received');
  
  if (event.data) {
    const data = event.data.json();
    
    // SECURITY: Validate notification data before showing
    const title = data.title || 'Neon Auth';
    const options = {
      body: data.body || '',
      icon: '/icons/icon-192x192.png',
      badge: '/icons/icon-192x192.png',
      tag: data.tag || 'default',
      requireInteraction: data.requireInteraction || false,
      data: {
        url: data.url || '/'
      }
    };
    
    event.waitUntil(
      self.registration.showNotification(title, options)
    );
  }
});

/**
 * Notification Click Handler
 */
self.addEventListener('notificationclick', (event) => {
  console.log('[SW:NOTIFICATION] Notification clicked:', event.notification.tag);
  
  event.notification.close();
  
  const url = event.notification.data?.url || '/';
  
  event.waitUntil(
    clients.openWindow(url)
  );
});

console.log('[SW:SECURITY] Service Worker loaded successfully');
