export const DEFAULT_API_PREFIX = '/api/v1';

/**
 * Gets the API base URL from environment variables or defaults to relative path.
 * Uses import.meta.env (Vite) — process.env does NOT work for VITE_ prefixed vars.
 */
export const getApiBaseUrl = (): string => {
  // Vite exposes env vars via import.meta.env, not process.env
  const viteApiUrl = import.meta.env.VITE_API_URL as string | undefined;
  if (viteApiUrl) {
    return viteApiUrl;
  }
  return DEFAULT_API_PREFIX;
};

/**
 * Gets the backend Google Login initiation endpoint URL.
 */
export const getGoogleLoginEndpoint = (): string => {
  const baseUrl = getApiBaseUrl();
  return `${baseUrl.replace(/\/$/, '')}/auth/google`;
};

/**
 * Extracts and formats OAuth error messages from URL search parameters.
 * @param searchParams URLSearchParams object or URL string.
 * @returns Formatted error string or null if no error present.
 */
export const extractOAuthErrorFromUrl = (
  searchParams: URLSearchParams | string
): string | null => {
  const params =
    typeof searchParams === 'string'
      ? new URLSearchParams(searchParams)
      : searchParams;

  const error = params.get('error');
  const errorDescription = params.get('error_description') || params.get('message');

  if (!error && !errorDescription) {
    return null;
  }

  if (errorDescription) {
    return `OAuth Error (${error || 'AUTH_ERROR'}): ${errorDescription}`;
  }

  return `OAuth Error: ${error}`;
};

/**
 * Redirects browser to a target URL.
 * @param url Absolute or relative URL string.
 */
export const redirectToUrl = (url: string): void => {
  if (typeof window !== 'undefined') {
    window.location.href = url;
  }
};

/**
 * Cleans OAuth parameters (code, state, error) from browser URL without triggering page reload.
 */
export const cleanOAuthQueryParams = (): void => {
  if (typeof window === 'undefined' || !window.history || !window.location) {
    return;
  }

  const url = new URL(window.location.href);
  const paramsToClean = ['code', 'state', 'error', 'error_description', 'session_state'];
  let modified = false;

  paramsToClean.forEach((param) => {
    if (url.searchParams.has(param)) {
      url.searchParams.delete(param);
      modified = true;
    }
  });

  if (modified) {
    const cleanUrl = url.pathname + (url.search ? url.search : '') + url.hash;
    window.history.replaceState({}, document.title, cleanUrl);
  }
};
