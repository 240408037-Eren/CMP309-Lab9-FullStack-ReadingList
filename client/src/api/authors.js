import { request } from './request.js';

export function fetchAuthors(signal) {
  return request('/api/authors', { signal });
}

export function createAuthor(authorData) {
  return request('/api/authors', { method: 'POST', body: authorData });
}

export function patchAuthor(id, partialData) {
  return request(`/api/authors/${id}`, { method: 'PATCH', body: partialData });
}

export function deleteAuthor(id) {
  return request(`/api/authors/${id}`, { method: 'DELETE' });
}
