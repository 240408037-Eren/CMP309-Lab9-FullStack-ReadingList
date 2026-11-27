import { useState } from 'react';

export default function AuthorSection({ authors, onAddAuthor, onDeleteAuthor }) {
  const [name, setName] = useState('');
  const [born, setBorn] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [error, setError] = useState(null);

  async function handleSubmit(e) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const payload = { name: name.trim() };
      if (born.trim() !== '') {
        payload.born = Number(born);
      }
      await onAddAuthor(payload);
      setName('');
      setBorn('');
    } catch (err) {
      setError({ message: err.message, details: err.details || [] });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(id) {
    setError(null);
    setDeletingId(id);
    try {
      await onDeleteAuthor(id);
    } catch (err) {
      setError({ message: err.message, details: err.details || [] });
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <section className="author-section">
      <h2>Authors</h2>
      <form className="author-form" onSubmit={handleSubmit}>
        <input
          type="text"
          placeholder="Author name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
        />
        <input
          type="number"
          placeholder="Born year (optional)"
          value={born}
          onChange={(e) => setBorn(e.target.value)}
        />
        <button type="submit" disabled={submitting}>
          {submitting ? 'Adding...' : 'Add Author'}
        </button>
      </form>

      {error && (
        <div className="error-banner" role="alert">
          <strong>{error.message}</strong>
          {error.details.length > 0 && (
            <ul className="error-details">
              {error.details.map((d, idx) => (
                <li key={idx}>{d}</li>
              ))}
            </ul>
          )}
        </div>
      )}

      <ul className="author-list">
        {authors.map((author) => (
          <li key={author.id} className="author-item">
            <span>
              {author.name}
              {author.born ? ` (${author.born})` : ''}
            </span>
            <button
              type="button"
              className="btn-delete"
              disabled={deletingId === author.id}
              onClick={() => handleDelete(author.id)}
            >
              {deletingId === author.id ? 'Deleting...' : 'Delete'}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
