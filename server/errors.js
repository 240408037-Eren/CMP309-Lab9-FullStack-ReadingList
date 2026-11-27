export function handleDbError(err, res) {
  if (err.name === 'ValidationError') {
    const details = Object.values(err.errors).map((e) => e.message);
    res.status(400).json({ error: 'Validation failed', details });
    return true;
  }

  if (err.name === 'CastError') {
    res.status(400).json({ error: `Invalid ${err.path || 'id'} format` });
    return true;
  }

  if (err.code === 11000) {
    const keys = Object.keys(err.keyPattern || {});
    const message =
      keys.length === 1 && keys[0] === 'name'
        ? 'An author with this name already exists'
        : 'A book with this title and author already exists';
    res.status(409).json({ error: message });
    return true;
  }

  return false;
}
