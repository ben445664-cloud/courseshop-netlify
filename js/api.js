// API helper for communicating with Netlify Functions
const API_BASE = '/.netlify/functions';

async function apiCall(endpoint, options = {}) {
  const url = `${API_BASE}/${endpoint}`;
  const config = {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  };

  // Add auth token if available
  const token = localStorage.getItem('admin_token');
  if (token) {
    config.headers['Authorization'] = `Bearer ${token}`;
  }

  const res = await fetch(url, config);
  const data = await res.json();

  if (!res.ok) {
    throw new Error(data.error || `API Error: ${res.status}`);
  }
  return data;
}

async function apiGet(endpoint) {
  return apiCall(endpoint, { method: 'GET' });
}

async function apiPost(endpoint, body) {
  return apiCall(endpoint, { method: 'POST', body: JSON.stringify(body) });
}

async function apiPut(endpoint, body) {
  return apiCall(endpoint, { method: 'PUT', body: JSON.stringify(body) });
}

async function apiDelete(endpoint) {
  return apiCall(endpoint, { method: 'DELETE' });
}

// Toast notifications
function showToast(message, type = 'success') {
  let container = document.getElementById('toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toast-container';
    container.className = 'toast-container';
    document.body.appendChild(container);
  }
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.textContent = message;
  container.appendChild(toast);
  setTimeout(() => toast.remove(), 3000);
}

// Check admin auth
function isAdminLoggedIn() {
  return !!localStorage.getItem('admin_token');
}

function adminLogout() {
  localStorage.removeItem('admin_token');
  window.location.href = '/admin/';
}

function requireAdmin() {
  if (!isAdminLoggedIn()) {
    window.location.href = '/admin/';
    return false;
  }
  return true;
}
