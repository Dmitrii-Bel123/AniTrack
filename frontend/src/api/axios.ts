import axios, { type InternalAxiosRequestConfig } from 'axios';

interface SessionRequest extends InternalAxiosRequestConfig {
  sessionVersion?: number;
  retried?: boolean;
}

interface RefreshResponse {
  access: string;
  refresh?: string;
}

const api = axios.create({ baseURL: '/api' });
let sessionVersion = 0;
let refreshInFlight: Promise<void> | undefined;

export function clearSession() {
  sessionVersion += 1;
  refreshInFlight = undefined;
  localStorage.removeItem('access');
  localStorage.removeItem('refresh');
}

function redirectToLogin() {
  clearSession();
  window.location.replace('/login');
}

async function refreshSession(refresh: string, version: number) {
  try {
    const { data } = await axios.post<RefreshResponse>('/api/auth/token/refresh/', { refresh });
    if (version !== sessionVersion || localStorage.getItem('refresh') !== refresh) {
      throw new axios.CanceledError();
    }

    localStorage.setItem('access', data.access);
    if (data.refresh) {
      localStorage.setItem('refresh', data.refresh);
    }
  } catch (error) {
    const status = axios.isAxiosError(error) ? error.response?.status : undefined;
    if (
      (status === 400 || status === 401 || status === 403) &&
      version === sessionVersion &&
      localStorage.getItem('refresh') === refresh
    ) {
      redirectToLogin();
    }
    throw error;
  } finally {
    if (version === sessionVersion) {
      refreshInFlight = undefined;
    }
  }
}

api.interceptors.request.use((config: SessionRequest) => {
  if (config.sessionVersion !== undefined && config.sessionVersion !== sessionVersion) {
    throw new axios.CanceledError();
  }

  config.sessionVersion = sessionVersion;
  const access = localStorage.getItem('access');
  if (access) {
    config.headers.set('Authorization', `Bearer ${access}`);
  }
  return config;
});

api.interceptors.response.use(undefined, async (error: unknown) => {
  if (!axios.isAxiosError(error) || error.response?.status !== 401) {
    throw error;
  }

  const request: SessionRequest | undefined = error.config;
  if (!request || request.sessionVersion !== sessionVersion) {
    throw error;
  }

  const access = localStorage.getItem('access');
  const usedCurrentAccess = !access || request.headers.get('Authorization') === `Bearer ${access}`;

  if (request.retried) {
    if (usedCurrentAccess) {
      redirectToLogin();
    }
    throw error;
  }

  const refresh = localStorage.getItem('refresh');
  if (!refresh) {
    redirectToLogin();
    throw error;
  }

  request.retried = true;
  if (!refreshInFlight && usedCurrentAccess) {
    refreshInFlight = refreshSession(refresh, sessionVersion);
  }
  await refreshInFlight;

  return api(request);
});

export default api;
