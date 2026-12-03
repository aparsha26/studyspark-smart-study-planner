const rawApi = (import.meta.env.VITE_API_URL || "http://localhost:5001/api").replace(/\/+$/, "");
const API = rawApi.endsWith("/api") ? rawApi : `${rawApi}/api`;

let refreshPromise = null;

function clearSessionAndRedirect() {
  localStorage.removeItem("studyToken");
  localStorage.removeItem("studyRefreshToken");
  localStorage.removeItem("studyUser");
  if (window.location.pathname !== "/login" && window.location.pathname !== "/signup") {
    window.location.href = "/login";
  }
}

async function refreshAccessToken() {
  const refreshToken = localStorage.getItem("studyRefreshToken");
  if (!refreshToken) return null;

  if (!refreshPromise) {
    refreshPromise = fetch(`${API}/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken })
    })
      .then(async (res) => {
        if (!res.ok) return null;
        const data = await res.json();
        localStorage.setItem("studyToken", data.token);
        localStorage.setItem("studyRefreshToken", data.refreshToken);
        return data.token;
      })
      .catch(() => null)
      .finally(() => {
        refreshPromise = null;
      });
  }

  return refreshPromise;
}

export async function apiRequest(path, options = {}, retried = false) {
  const token = localStorage.getItem("studyToken");

  const response = await fetch(`${API}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers
    }
  });

  if (
    response.status === 401 &&
    !retried &&
    !path.startsWith("/auth/login") &&
    !path.startsWith("/auth/signup") &&
    !path.startsWith("/auth/refresh")
  ) {
    const newToken = await refreshAccessToken();
    if (newToken) {
      return apiRequest(path, options, true);
    }
    clearSessionAndRedirect();
  }

  const data = await response.json();

  if (!response.ok) {
    if (response.status === 401 && !path.startsWith("/auth/login") && !path.startsWith("/auth/signup")) {
      clearSessionAndRedirect();
    }
    throw new Error(data.message || "Something went wrong");
  }

  return data;
}

export default apiRequest;
