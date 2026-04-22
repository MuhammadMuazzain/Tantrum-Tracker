import axios from 'axios';
import { Platform } from 'react-native'; // <-- IMPORT PLATFORM
import AsyncStorage from '@react-native-async-storage/async-storage';

// --- Define Backend URLs ---

// URL for testing web locally (browser accessing local backend)
const WEB_DEV_API_URL = 'http://localhost:5001/api';

// URL for testing on mobile device (Expo Go accessing local backend via LAN IP)
// --- IMPORTANT: Replace YOUR_COMPUTER_IP with your actual local network IP ---
const NATIVE_DEV_API_URL = 'http://192.168.1.12:5001/api';

// URL for deployed production backend (replace later)
const PRODUCTION_API_URL = 'https://tantrumtracker-backend.example.com/api';

// --- Determine Correct URL ---
let finalApiUrl;

const USE_LOCAL_API = true; // MVP: default to local during development

if (USE_LOCAL_API) {
  // Use local API based on platform
  if (Platform.OS === 'web') {
    finalApiUrl = WEB_DEV_API_URL;
  } else {
    finalApiUrl = NATIVE_DEV_API_URL;
  }
} else {
  // Use production API
  finalApiUrl = PRODUCTION_API_URL;
}

console.log(`Connecting to API (${Platform.OS}):`, finalApiUrl);
// Check if we're running in a development client (development build)
//const isDevClient = Constants.appOwnership === 'standalone' && __DEV__;

// Modified logic to handle development builds correctly
//if (process.env.NODE_ENV === 'production' && !isDevClient) {
// True production build
//finalApiUrl = PRODUCTION_API_URL;
//} else {
// Development environment (including dev client builds)
//if (Platform.OS === 'web') {
//finalApiUrl = WEB_DEV_API_URL; // Use localhost for web dev
//} else {
//finalApiUrl = NATIVE_DEV_API_URL; // Use LAN IP for native dev
//}
//}

// Log the final URL being used for verification
// Update this line
//console.log(`Connecting to API (${Platform.OS} - ${process.env.NODE_ENV} - DevClient: ${isDevClient} - AppOwnership: ${Constants.appOwnership || 'undefined'}):`, finalApiUrl);

// --- Create Axios Instance ---
const apiClient = axios.create({
  baseURL: finalApiUrl, // Use the determined URL
});

const ACCESS_TOKEN_KEY = 'tt_access_token';
const REFRESH_TOKEN_KEY = 'tt_refresh_token';

export async function setTokens({ accessToken, refreshToken }) {
  if (accessToken) await AsyncStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
  if (refreshToken) await AsyncStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
}

export async function clearTokens() {
  await AsyncStorage.multiRemove([ACCESS_TOKEN_KEY, REFRESH_TOKEN_KEY]);
}

async function getAccessToken() {
  return await AsyncStorage.getItem(ACCESS_TOKEN_KEY);
}

async function getRefreshToken() {
  return await AsyncStorage.getItem(REFRESH_TOKEN_KEY);
}

apiClient.interceptors.request.use(async (config) => {
  const token = await getAccessToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

apiClient.interceptors.response.use(
  (r) => r,
  async (error) => {
    const original = error.config;
    if (error.response?.status === 401 && !original.__retry) {
      original.__retry = true;
      const refreshToken = await getRefreshToken();
      if (refreshToken) {
        try {
          const resp = await apiClient.post('/auth/refresh', { refreshToken });
          const newAccess = resp.data?.accessToken;
          const newRefresh = resp.data?.refreshToken;
          await setTokens({ accessToken: newAccess, refreshToken: newRefresh });
          original.headers.Authorization = `Bearer ${newAccess}`;
          return apiClient(original);
        } catch {
          await clearTokens();
        }
      }
    }
    throw error;
  }
);

export async function register({ email, password }) {
  const resp = await apiClient.post('/auth/register', { email, password });
  await setTokens({ accessToken: resp.data.accessToken, refreshToken: resp.data.refreshToken });
  return resp.data;
}

export async function login({ email, password }) {
  const resp = await apiClient.post('/auth/login', { email, password });
  await setTokens({ accessToken: resp.data.accessToken, refreshToken: resp.data.refreshToken });
  return resp.data;
}

export async function createTantrumEvent({ formData }) {
  const resp = await apiClient.post('/tantrum-events', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return resp.data;
}

export async function listTantrumEvents() {
  const resp = await apiClient.get('/tantrum-events');
  return resp.data;
}

export async function submitReflection(payload) {
  const resp = await apiClient.post('/reflections', payload);
  return resp.data;
}

export async function registerDeviceToken({ token, platform }) {
  const resp = await apiClient.post('/notifications/register', { token, platform });
  return resp.data;
}

export async function generateReportPdf() {
  const resp = await apiClient.post('/reports/generate', {}, { responseType: 'arraybuffer' });
  return resp.data; // ArrayBuffer
}

// --- Default Export ---
// Note: No need for default export if you only export named functions
// export default {
//   getJournalEntries,
//   createJournalEntry,
// };