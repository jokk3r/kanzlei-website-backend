export function validate(schema, source = 'body') {
  return (req, res, next) => {
    try {
      const input = source === 'body' ? req.body : source === 'query' ? req.query : req.params;
      const result = schema.parse(input);
      if (source === 'body') {
        req.body = result;
      } else if (source === 'query') {
        req.query = result;
      } else {
        req.params = result;
      }
      next();
    } catch (e) {
      const details =
        e && typeof e === 'object' && 'errors' in e ? e.errors : [{ message: 'Validation error' }];
      res.status(400).json({
        ok: false,
        error: 'Validation failed',
        details: details,
      });
    }
  };
}
