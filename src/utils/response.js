const ok = (res, data = null, message = 'Success') =>
  res.status(200).json({ status: 'success', message, data });

const created = (res, data = null, message = 'Created successfully') =>
  res.status(201).json({ status: 'success', message, data });

const noContent = (res) => res.status(204).send();

const badRequest = (res, message = 'Bad request', errors = null) => {
  const body = { status: 'error', message };
  if (errors) body.errors = errors;
  return res.status(400).json(body);
};

const unauthorized = (res, message = 'Unauthorized') =>
  res.status(401).json({ status: 'error', message });

const forbidden = (res, message = 'Forbidden') =>
  res.status(403).json({ status: 'error', message });

const notFound = (res, message = 'Not found') =>
  res.status(404).json({ status: 'error', message });

const conflict = (res, message = 'Conflict') =>
  res.status(409).json({ status: 'error', message });

const serverError = (res, err) => {
  console.error(err);
  return res.status(500).json({ status: 'error', message: err?.message || 'Internal server error' });
};

const validationError = (res, err) => {
  const errors = err.errors?.map((e) => ({ field: e.path, message: e.message }));
  return res.status(400).json({ status: 'error', message: 'Validation failed', errors });
};

const paginated = (res, { rows, count }, page, limit) =>
  res.status(200).json({
    status: 'success',
    data: rows,
    meta: {
      total: count,
      page,
      limit,
      totalPages: Math.ceil(count / limit),
    },
  });

module.exports = { ok, created, noContent, badRequest, unauthorized, forbidden, notFound, conflict, serverError, validationError, paginated };
