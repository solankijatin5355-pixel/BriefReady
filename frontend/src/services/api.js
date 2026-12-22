const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '') + '/api';

async function request(path, options = {}) {
  const config = {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  };

  let response;
  try {
    response = await fetch(`${API_BASE}${path}`, config);
  } catch {
    throw new Error(
      'Cannot connect to the BriefReady backend server. Make sure the backend is running on port 5000.'
    );
  }

  let payload = null;
  try {
    payload = await response.json();
  } catch {
    throw new Error(`Unexpected response from server (HTTP ${response.status}).`);
  }

  if (!response.ok || payload?.success === false) {
    const err = new Error(payload?.error || `Request failed with status ${response.status}`);
    err.status = response.status;
    err.code = payload?.code || 'API_ERROR';
    err.details = payload?.details || null;
    throw err;
  }

  return payload;
}

export const api = {
  async getStatus() {
    const res = await request('/status');
    return res.data;
  },

  async analyzeRequest({ rawRequest, projectHint = '', forceDemo = false }) {
    const res = await request('/analyze', {
      method: 'POST',
      body: JSON.stringify({ rawRequest, projectHint, forceDemo }),
    });
    return res.data;
  },

  async getStats() {
    const res = await request('/projects/stats');
    return res.data;
  },

  async listProjects({ search = '', mode = '' } = {}) {
    const params = new URLSearchParams();
    if (search) params.set('search', search);
    if (mode) params.set('mode', mode);
    const qs = params.toString();
    const res = await request(`/projects${qs ? `?${qs}` : ''}`);
    return res.data;
  },

  async getProject(id) {
    const res = await request(`/projects/${encodeURIComponent(id)}`);
    return res.data;
  },

  async createProject(payload) {
    const res = await request('/projects', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return res.data;
  },

  async updateProject(id, payload) {
    const res = await request(`/projects/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
    return res.data;
  },

  async deleteProject(id) {
    const res = await request(`/projects/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    return res.data;
  },
};
