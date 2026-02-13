'use client';

import { useSyncExternalStore, useCallback, useEffect, useRef } from 'react';

type ServiceWorkerStateType =
  | 'installing'
  | 'installed'
  | 'activating'
  | 'activated'
  | 'redundant'
  | 'unsupported'
  | 'unregistered';

interface ServiceWorkerSnapshot {
  state: ServiceWorkerStateType;
  registration: ServiceWorkerRegistration | null;
  installing: ServiceWorker | null;
  waiting: ServiceWorker | null;
  active: ServiceWorker | null;
  controller: ServiceWorker | null;
  error: Error | null;
}

interface ServiceWorkerState extends ServiceWorkerSnapshot {
  isOfflineReady: boolean;
  updateAvailable: boolean;
  updateServiceWorker: () => void;
}

// Initial state for SSR (server-side)
const getServerSnapshot = (): ServiceWorkerSnapshot => ({
  state: 'unregistered',
  registration: null,
  installing: null,
  waiting: null,
  active: null,
  controller: null,
  error: null,
});

// Get current state snapshot (client-side)
const getSnapshot = (): ServiceWorkerSnapshot => {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
    return getServerSnapshot();
  }

  // Access the latest state from the module-level variable
  return latestState;
};

// Module-level state to share across all subscribers
let latestState: ServiceWorkerSnapshot = getServerSnapshot();
let registration: ServiceWorkerRegistration | null = null;
const listeners = new Set<() => void>();

// Notify all listeners of state change
const notifyListeners = () => {
  listeners.forEach((listener) => listener());
};

// Update state and notify listeners
const updateState = (newState: Partial<ServiceWorkerSnapshot>) => {
  latestState = { ...latestState, ...newState };
  notifyListeners();
};

// Get state type from ServiceWorker
const getStateFromWorker = (
  worker: ServiceWorker | null
): ServiceWorkerStateType => {
  if (!worker) return 'unregistered';
  return worker.state as ServiceWorkerStateType;
};

// Update state based on registration's workers
const syncStateWithRegistration = () => {
  if (!registration) return;

  const { installing, waiting, active } = registration;
  const controller = navigator.serviceWorker.controller;

  // Determine the current effective state
  let state: ServiceWorkerStateType = 'unregistered';
  if (waiting) {
    state = 'installed';
  } else if (installing) {
    state = getStateFromWorker(installing);
  } else if (active) {
    state = getStateFromWorker(active);
  }

  updateState({
    state,
    registration,
    installing,
    waiting,
    active,
    controller,
  });
};

// Handle state change on a service worker
const handleStateChange = (event: Event) => {
  const worker = event.target as ServiceWorker;
  console.log('[SW] State changed:', worker.state);

  // Check if worker became redundant
  if (worker.state === 'redundant') {
    updateState({ state: 'redundant' });
  }

  syncStateWithRegistration();
};

// Attach state change listeners to workers
const attachWorkerListeners = (
  reg: ServiceWorkerRegistration
) => {
  if (reg.installing) {
    reg.installing.addEventListener('statechange', handleStateChange);
  }
  if (reg.waiting) {
    reg.waiting.addEventListener('statechange', handleStateChange);
  }
  if (reg.active) {
    reg.active.addEventListener('statechange', handleStateChange);
  }
};

// Subscribe to service worker changes
const subscribe = (callback: () => void): (() => void) => {
  listeners.add(callback);

  // Register service worker if not already done
  if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
    registerServiceWorker();
  }

  return () => {
    listeners.delete(callback);
  };
};

// Register the service worker
const registerServiceWorker = async () => {
  if (registration) return; // Already registered

  if (!('serviceWorker' in navigator)) {
    updateState({ state: 'unsupported', error: null });
    return;
  }

  try {
    // Register the service worker
    const reg = await navigator.serviceWorker.register('/sw.js');
    registration = reg;

    console.log('[SW] Registered successfully:', reg.scope);

    // Initial state sync
    syncStateWithRegistration();

    // Listen for updates
    reg.addEventListener('updatefound', () => {
      console.log('[SW] Update found');

      const newWorker = reg.installing;
      if (!newWorker) return;

      // Listen for state changes on the new worker
      newWorker.addEventListener('statechange', handleStateChange);

      // Check if there's a waiting worker (update available)
      if (reg.waiting) {
        updateState({
          state: 'installed',
          waiting: reg.waiting,
        });
      }

      syncStateWithRegistration();
    });

    // Attach listeners to current workers
    attachWorkerListeners(reg);

    // Listen for controller changes (new SW activated)
    navigator.serviceWorker.addEventListener(
      'controllerchange',
      () => {
        console.log('[SW] Controller changed');
        updateState({
          controller: navigator.serviceWorker.controller,
          state: 'activated',
        });
        syncStateWithRegistration();
      }
    );
  } catch (error) {
    console.error('[SW] Registration failed:', error);
    updateState({
      state: 'unregistered',
      error:
        error instanceof Error
          ? error
          : new Error('Service Worker registration failed'),
    });
  }
};

// Hook to use service worker state
export function useServiceWorker(): ServiceWorkerState {
  const state = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot
  );

  // Function to skip waiting and activate new service worker
  const updateServiceWorker = useCallback(() => {
    if (!registration?.waiting) {
      console.log('[SW] No waiting service worker to activate');
      return;
    }

    console.log('[SW] Sending skipWaiting to waiting worker');

    // Listen for the waiting worker to become active
    const waitingWorker = registration.waiting;

    waitingWorker.addEventListener('statechange', (event) => {
      const worker = event.target as ServiceWorker;
      if (worker.state === 'activated') {
        console.log('[SW] New worker activated, reloading page');
        // Optionally reload the page to use the new service worker
        window.location.reload();
      }
    });

    // Send skipWaiting message
    waitingWorker.postMessage({ type: 'SKIP_WAITING' });
  }, []);

  return {
    ...state,
    isOfflineReady: state.state === 'activated' && state.active !== null,
    updateAvailable: state.waiting !== null,
    updateServiceWorker,
  };
}

// Component that registers the service worker
export function ServiceWorkerRegistration(): null {
  const hasRegistered = useRef(false);

  useEffect(() => {
    // Only run on client-side
    if (typeof window === 'undefined') return;

    // Only register once
    if (hasRegistered.current) return;
    hasRegistered.current = true;

    // Check if service workers are supported
    if (!('serviceWorker' in navigator)) {
      console.log('[SW] Service workers not supported');
      return;
    }

    // Register will be triggered by the subscription in useServiceWorker
    // But we also register here to ensure it happens even without the hook
    registerServiceWorker().catch((error) => {
      console.error('[SW] Failed to register:', error);
    });
  }, []);

  return null;
}

export type { ServiceWorkerStateType, ServiceWorkerSnapshot };
