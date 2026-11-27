const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:3000';

export async function request(path, { method = 'GET', body, signal, withMeta = false } = {}) {
  const headers = {};
  const init = { method, headers, signal };

  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
    init.body = JSON.stringify(body);
  }

  const response = await fetch(`${API_BASE}${path}`, init);

  if (response.status === 204) {
    return null;
  }

  const contentType = response.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await response.json() : null;

  if (!response.ok) {
    const message = (data && data.error) || `Request failed with status ${response.status}`;
    const err = new Error(message);
    err.status = response.status;
    err.details = Array.isArray(data?.details) ? data.details : [];
    throw err;
  }

  if (withMeta) {
    const rawTotal = response.headers.get('X-Total-Count');
    return {
      data,
      totalCount: rawTotal !== null ? Number(rawTotal) : Array.isArray(data) ? data.length : 0,
    };
  }

  return data;
}
