export const notFound = (req, res, next) => {
  res.status(404).json({ message: `Route not found: ${req.originalUrl}` });
};

export const errorHandler = (err, req, res, next) => {
  let status = err.status || 500;
  let message = err.message || "Something went wrong";

  if (err.name === "MulterError") {
    status = 400;
    message =
      err.code === "LIMIT_FILE_SIZE" ? "That image is too large (photos up to 10MB, product images up to 5MB)"
      : err.code === "LIMIT_FILE_COUNT" || err.code === "LIMIT_UNEXPECTED_FILE" ? "Too many images (max 6 at a time)"
      : err.message;
  } else if (err.code === "23505") {
    status = 409;
    message = "That value already exists (duplicate)";
  } else if (err.code === "23503") {
    status = 400;
    message = "A referenced record does not exist";
  } else if (err.code === "22P02") {
    status = 400;
    message = "Invalid input format";
  } else if (err.type === "entity.parse.failed") {
    status = 400;
    message = "Invalid JSON in request body";
  }

  if (status >= 500) console.error(err);

  res.status(status).json({
    message: status >= 500 && process.env.NODE_ENV !== "development" ? "Something went wrong" : message,
    ...(process.env.NODE_ENV === "development" && status >= 500 && { stack: err.stack }),
  });
};