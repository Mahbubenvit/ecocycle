export const validate = (schema, source = 'body') => (req, res, next) => {
  try {
    const parsed = schema.parse(req[source]);
    if (source === 'body') req.body = parsed;
    else req.validated = { ...(req.validated || {}), [source]: parsed };
    next();
  } catch (e) {
    next(e);
  }
};
