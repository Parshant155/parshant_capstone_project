export const escapeRegex = (s = '') => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export const getPage = (req, defLimit = 9) => {
  const page = Math.max(parseInt(req.query.page) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit) || defLimit, 1), 100);
  return { page, limit, skip: (page - 1) * limit };
};

export const paginated = (data, total, { page, limit }) => ({
  data,
  pagination: { page, limit, total, pages: Math.max(Math.ceil(total / limit), 1) },
});

export const isDateStr = (d) => /^\d{4}-\d{2}-\d{2}$/.test(d || '') && !isNaN(new Date(`${d}T00:00:00Z`));
export const isTimeStr = (t) => /^([01]\d|2[0-3]):[0-5]\d$/.test(t || '');
