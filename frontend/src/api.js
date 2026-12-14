const API_BASE = '';

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      ...options.headers,
    },
    ...options,
  });
  let data = null;
  try {
    data = await res.json();
  } catch {
    /* non-JSON body */
  }
  if (!res.ok || (data && data.ok === false)) {
    const err = new Error((data && data.error) || `http_${res.status}`);
    err.data = data;
    throw err;
  }
  return data;
}

export const api = {
  getMenu: () => request('/api/menu'),
  createReservation: (payload) => request('/api/reservations', { method: 'POST', body: JSON.stringify(payload) }),
  createOrder: (payload) => request('/api/orders', { method: 'POST', body: JSON.stringify(payload) }),
  getOrderStatus: (id, phone) => request(`/api/orders/status`, {
    method: 'POST',
    body: JSON.stringify({ id, phone }),
  }),
};