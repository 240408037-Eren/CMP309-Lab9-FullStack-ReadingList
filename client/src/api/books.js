import { request } from './request.js';

export async function fetchBooks(filters = {}, signal) {
  const params = new URLSearchParams();
  if (filters.q) params.set('q', filters.q);
  if (filters.genre) params.set('genre', filters.genre);
  if (filters.read !== undefined && filters.read !== '') params.set('read', filters.read);
  if (filters.author) params.set('author', filters.author);
  if (filters.tag) params.set('tag', filters.tag);
  if (filters.sort) params.set('sort', filters.sort);
  if (filters.order) params.set('order', filters.order);
  if (filters.limit) params.set('limit', String(filters.limit));
  if (filters.page) params.set('page', String(filters.page));

  const qs = params.toString();
  const path = qs ? `/api/books?${qs}` : '/api/books';
  const { data, totalCount } = await request(path, { signal, withMeta: true });
  return { books: data, totalCount };
}

export function fetchStats(signal) {
  return request('/api/stats', { signal });
}

export function createBook(bookData) {
  return request('/api/books', { method: 'POST', body: bookData });
}

export function replaceBook(id, bookData) {
  return request(`/api/books/${id}`, { method: 'PUT', body: bookData });
}

export function patchBook(id, partialData) {
  return request(`/api/books/${id}`, { method: 'PATCH', body: partialData });
}

export function deleteBook(id) {
  return request(`/api/books/${id}`, { method: 'DELETE' });
}
