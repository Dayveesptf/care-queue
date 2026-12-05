export function notFound(req, res, _next) {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.path}` });
}

export function errorHandler(err, _req, res, _next) {
  // Keep detailed diagnostics on the server; never expose stack traces or database internals to clients.
  console.error(err);
  if (err?.code === 11000) {
    return res.status(409).json({ message: "A record with this information already exists" });
  }
  if (err?.name === "ValidationError" || err?.name === "CastError" || err?.name === "SyntaxError") {
    return res.status(400).json({ message: "The submitted data is invalid" });
  }
  if (err?.message === "Not allowed by CORS") {
    return res.status(403).json({ message: "This origin is not allowed" });
  }
  const status = Number.isInteger(err?.statusCode) && err.statusCode >= 400 && err.statusCode < 600 ? err.statusCode : 500;
  res.status(status).json({ message: status >= 500 ? "Internal server error" : (err.message || "Request failed") });
}
