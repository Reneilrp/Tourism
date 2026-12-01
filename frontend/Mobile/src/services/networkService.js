import { API_BASE_URL } from './api';

/**
 * Pure JavaScript Network Connectivity and Latency Monitor
 * Works seamlessly in Expo Go, Android Emulators, Web, and Native Builds
 * with ZERO unlinked native module dependencies.
 */

let lastKnownQuality = {
  isConnected: true,
  isLowBandwidth: false,
  mode: 'online',
  latencyMs: 50,
};

/**
 * Probe network connectivity and latency
 */
export async function checkConnectionQuality() {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 2000);
  const startTime = Date.now();

  try {
    // 1. Try local backend health endpoint first
    let response = null;
    try {
      response = await fetch(`${API_BASE_URL}/health`, {
        signal: controller.signal,
        headers: { Accept: 'application/json' },
      });
    } catch {
      // 2. If local backend failed or times out, try public fast ping
      response = await fetch('https://cloudflare.com/cdn-cgi/trace', {
        signal: controller.signal,
      });
    }
    clearTimeout(timeoutId);

    const latency = Date.now() - startTime;

    if (response && response.ok) {
      if (latency < 1800) {
        lastKnownQuality = {
          isConnected: true,
          isLowBandwidth: false,
          mode: 'online',
          latencyMs: latency,
        };
      } else {
        lastKnownQuality = {
          isConnected: true,
          isLowBandwidth: true,
          mode: 'low_bandwidth',
          latencyMs: latency,
        };
      }
    } else {
      lastKnownQuality = {
        isConnected: false,
        isLowBandwidth: true,
        mode: 'offline',
        latencyMs: latency,
      };
    }
  } catch (err) {
    // Timeout or network drop
    lastKnownQuality = {
      isConnected: false,
      isLowBandwidth: true,
      mode: 'offline',
      latencyMs: null,
    };
  }

  return lastKnownQuality;
}

/**
 * Periodically check connection in pure JS without requiring native modules
 */
export function subscribeToNetworkChanges(onStatusChange) {
  // Initial check
  checkConnectionQuality().then(onStatusChange);

  // Periodic poll every 20 seconds
  const intervalId = setInterval(async () => {
    const quality = await checkConnectionQuality();
    onStatusChange(quality);
  }, 20000);

  return () => clearInterval(intervalId);
}
