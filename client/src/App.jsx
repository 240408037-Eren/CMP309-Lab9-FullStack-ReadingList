import { useState, useEffect, useCallback } from 'react';
import {
  fetchBooks,
  fetchStats,
  createBook,
  replaceBook,
  patchBook,
  deleteBook,
} from './api/books.js';
import { fetchAuthors, createAuthor, deleteAuthor } from './api/authors.js';
import AuthorSection from './components/AuthorSection.jsx';
import BookControls from './components/BookControls.jsx';
import BookForm from './components/BookForm.jsx';
import BookList from './components/BookList.jsx';
import StatsPanel from './components/StatsPanel.jsx';

const PAGE_LIMIT = 5;

const INITIAL_FILTERS = {
  q: '',
  author: '',
  genre: '',
  tag: '',
  read: '',
  sort: 'createdAt',
  order: 'asc',
  limit: PAGE_LIMIT,
  page: 1,
};

export default function App() {
  const [books, setBooks] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [authors, setAuthors] = useState([]);
  const [stats, setStats] = useState(null);
  const [filters, setFilters] = useState(INITIAL_FILTERS);

  const [loading, setLoading] = useState(true);
  const [listError, setListError] = useState(null);
  const [statsError, setStatsError] = useState(null);

  const [formError, setFormError] = useState(null);
  const [actionError, setActionError] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [editingBook, setEditingBook] = useState(null);

  const loadBooks = useCallback(async (currentFilters, signal) => {
    setLoading(true);
    setListError(null);
    try {
      const { books: list, totalCount: total } = await fetchBooks(currentFilters, signal);
      setBooks(list);
      setTotalCount(total);
    } catch (err) {
      if (err.name === 'AbortError') return;
      setListError(err.message);
    } finally {
      if (!signal || !signal.aborted) {
        setLoading(false);
      }
    }
  }, []);

  const loadAuthors = useCallback(async (signal) => {
    try {
      const data = await fetchAuthors(signal);
      setAuthors(data);
    } catch (err) {
      if (err.name === 'AbortError') return;
      setActionError({ message: err.message, details: err.details || [] });
    }
  }, []);

  const loadStats = useCallback(async (signal) => {
    setStatsError(null);
    try {
      const data = await fetchStats(signal);
      setStats(data);
    } catch (err) {
      if (err.name === 'AbortError') return;
      setStatsError(err.message);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    loadBooks(filters, controller.signal);
    return () => controller.abort();
  }, [filters, loadBooks]);

  useEffect(() => {
    const controller = new AbortController();
    loadAuthors(controller.signal);
    loadStats(controller.signal);
    return () => controller.abort();
  }, [loadAuthors, loadStats]);

  const refreshAll = async (targetFilters = filters) => {
    await Promise.all([loadBooks(targetFilters), loadStats()]);
  };

  const handleAddAuthor = async (authorData) => {
    await createAuthor(authorData);
    await loadAuthors();
  };

  const handleDeleteAuthor = async (id) => {
    await deleteAuthor(id);
    if (filters.author === id) {
      setFilters((prev) => ({ ...prev, author: '', page: 1 }));
    }
    await loadAuthors();
  };

  const handleFormSubmit = async (payload, editId) => {
    setSubmitting(true);
    setFormError(null);
    setActionError(null);
    try {
      if (editId !== null) {
        await replaceBook(editId, payload);
        setEditingBook(null);
      } else {
        await createBook(payload);
      }
      await refreshAll();
      return true;
    } catch (err) {
      setFormError({ message: err.message, details: err.details || [] });
      return false;
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleRead = async (book) => {
    setBusyId(book.id);
    setActionError(null);
    try {
      const nextRead = !book.read;
      const patch = nextRead ? { read: true } : { read: false, rating: null };
      await patchBook(book.id, patch);
      await refreshAll();
    } catch (err) {
      setActionError({ message: err.message, details: err.details || [] });
    } finally {
      setBusyId(null);
    }
  };

  const handleRate = async (id, rating) => {
    setBusyId(id);
    setActionError(null);
    try {
      await patchBook(id, { rating });
      await refreshAll();
    } catch (err) {
      setActionError({ message: err.message, details: err.details || [] });
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (id) => {
    setBusyId(id);
    setActionError(null);
    try {
      await deleteBook(id);
      if (editingBook && editingBook.id === id) {
        setEditingBook(null);
      }
      if (books.length === 1 && filters.page > 1) {
        setFilters((prev) => ({ ...prev, page: prev.page - 1 }));
        await loadStats();
      } else {
        await refreshAll();
      }
    } catch (err) {
      setActionError({ message: err.message, details: err.details || [] });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="app-container">
      <header className="app-header">
        <h1>Reading List</h1>
        <p className="subtitle">CMP309 Full-Stack Book Tracker (Express 5 + MongoDB + React)</p>
      </header>

      <StatsPanel stats={stats} error={statsError} />

      <AuthorSection
        authors={authors}
        onAddAuthor={handleAddAuthor}
        onDeleteAuthor={handleDeleteAuthor}
      />

      <BookForm
        authors={authors}
        editingBook={editingBook}
        onSubmit={handleFormSubmit}
        onCancelEdit={() => {
          setEditingBook(null);
          setFormError(null);
        }}
        submitting={submitting}
        serverError={formError}
      />

      <BookControls filters={filters} authors={authors} onFilterChange={setFilters} />

      {actionError && (
        <div className="alert-error" role="alert">
          <strong>{actionError.message}</strong>
          {actionError.details?.length > 0 && (
            <ul className="error-details">
              {actionError.details.map((d, idx) => (
                <li key={idx}>{d}</li>
              ))}
            </ul>
          )}
        </div>
      )}

      <BookList
        books={books}
        totalCount={totalCount}
        page={filters.page}
        limit={filters.limit}
        loading={loading}
        error={listError}
        busyId={busyId}
        onToggleRead={handleToggleRead}
        onRate={handleRate}
        onEdit={(book) => {
          setEditingBook(book);
          setFormError(null);
        }}
        onDelete={handleDelete}
        onPageChange={(nextPage) => setFilters((prev) => ({ ...prev, page: nextPage }))}
      />
    </div>
  );
}
