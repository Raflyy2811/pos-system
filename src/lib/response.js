export const success = (
  res,
  data = null,
  message = "Success",
  statusCode = 200,
) => {
  return res.status(statusCode).json({
    success: true,
    message,
    data,
  });
};

export const created = (res, data = null, message = "Created successfully") => {
  return success(res, data, message, 201);
};

export const error = (
  res,
  message = "Internal server error",
  statusCode = 500,
  errors = null,
) => {
  return res.status(statusCode).json({
    success: false,
    message,
    ...(errors && { errors }),
  });
};

export const paginate = (res, data, meta, message = "Success") => {
  return res.status(200).json({
    success: true,
    message,
    data,
    meta: {
      total: meta.total,
      page: meta.page,
      limit: meta.limit,
      totalPages: Math.ceil(meta.total / meta.limit),
    },
  });
};
