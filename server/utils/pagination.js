const { AppError } = require('../middleware/errorHandler');

/**
 * Parses and validates pagination query parameters (`page`, `limit`).
 */
const parsePagination = (query, defaultLimit = 10) => {
  const pageNum = Number.parseInt(query.page ?? '1', 10);
  const requestedLimit = Number.parseInt(query.limit ?? String(defaultLimit), 10);

  if (Number.isNaN(pageNum) || pageNum < 1) {
    throw new AppError('Query parameter page must be a positive integer', 400);
  }
  if (Number.isNaN(requestedLimit) || requestedLimit < 1) {
    throw new AppError('Query parameter limit must be a positive integer', 400);
  }

  const limitNum = Math.min(requestedLimit, 100);
  const skip = (pageNum - 1) * limitNum;

  return { pageNum, limitNum, skip };
};

const buildPaginationMeta = (total, pageNum, limitNum) => {
  const totalPages = Math.ceil(total / limitNum) || 0;
  return {
    total,
    page: pageNum,
    limit: limitNum,
    totalPages,
    hasNextPage: pageNum < totalPages,
    hasPrevPage: pageNum > 1 && totalPages > 0,
  };
};

module.exports = {
  parsePagination,
  buildPaginationMeta,
};
