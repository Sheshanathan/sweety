const prisma = require('../config/prisma');
const AppError = require('../utils/errors');
const { parseDateToUTC, formatDateFromUTC } = require('../utils/date');
const { getSlotLabel, getDuplicateSlotMessage, getSlotOrder } = require('../utils/slots');
const { invalidateUserReports } = require('./cacheService');

const MAX_READINGS_PER_DAY = 4;

function serializeReading(reading) {
  return {
    id: reading.id,
    userId: reading.userId,
    date: formatDateFromUTC(reading.date),
    slot: reading.slot,
    slotLabel: getSlotLabel(reading.slot),
    value: reading.value,
    createdAt: reading.createdAt,
    updatedAt: reading.updatedAt,
  };
}

function sortReadingsByDateAndSlot(readings, dateDirection = 'desc') {
  return [...readings].sort((a, b) => {
    const dateA = formatDateFromUTC(a.date);
    const dateB = formatDateFromUTC(b.date);
    if (dateA !== dateB) {
      return dateDirection === 'asc'
        ? dateA.localeCompare(dateB)
        : dateB.localeCompare(dateA);
    }
    return getSlotOrder(a.slot) - getSlotOrder(b.slot);
  });
}

async function lockUserRow(tx, userId) {
  await tx.$queryRaw`SELECT id FROM "users" WHERE id = ${userId}::uuid FOR UPDATE`;
}

async function createReading(userId, { date, slot, value }) {
  const dateObj = parseDateToUTC(date);

  try {
    const reading = await prisma.$transaction(async (tx) => {
      await lockUserRow(tx, userId);

      const dayReadings = await tx.reading.findMany({
        where: {
          userId,
          date: dateObj,
        },
        select: {
          id: true,
          slot: true,
        },
      });

      if (dayReadings.length >= MAX_READINGS_PER_DAY) {
        throw new AppError('You can add only 4 readings per day.', 409);
      }

      const duplicate = dayReadings.find((item) => item.slot === slot);
      if (duplicate) {
        throw new AppError(getDuplicateSlotMessage(slot), 409);
      }

      return tx.reading.create({
        data: {
          userId,
          date: dateObj,
          slot,
          value,
        },
      });
    });

    await invalidateUserReports(userId);
    return serializeReading(reading);
  } catch (err) {
    if (err instanceof AppError) {
      throw err;
    }
    if (err && err.code === 'P2002') {
      throw new AppError(getDuplicateSlotMessage(slot), 409);
    }
    throw err;
  }
}

async function listReadings(userId, filters = {}) {
  const where = { userId };

  if (filters.date) {
    where.date = parseDateToUTC(filters.date);
  } else if (filters.startDate || filters.endDate) {
    where.date = {};
    if (filters.startDate) {
      where.date.gte = parseDateToUTC(filters.startDate);
    }
    if (filters.endDate) {
      where.date.lte = parseDateToUTC(filters.endDate);
    }
  }

  if (filters.slot) {
    where.slot = filters.slot;
  }

  const orderDir = filters.sort === 'asc' ? 'asc' : 'desc';
  const hasPagination = filters.page !== undefined || filters.limit !== undefined;
  const page = hasPagination ? Math.max(1, filters.page || 1) : 1;
  const limit = hasPagination ? Math.min(100, Math.max(1, filters.limit || 20)) : undefined;

  const total = await prisma.reading.count({ where });

  const queryOptions = {
    where,
    orderBy: [{ date: orderDir }, { slot: 'asc' }],
  };

  if (hasPagination) {
    queryOptions.skip = (page - 1) * limit;
    queryOptions.take = limit;
  }

  const readings = await prisma.reading.findMany(queryOptions);
  const sorted = sortReadingsByDateAndSlot(readings, orderDir).map(serializeReading);

  const meta = {
    total,
    page,
    limit: hasPagination ? limit : total,
    totalPages: hasPagination ? Math.max(1, Math.ceil(total / limit)) : 1,
  };

  return { readings: sorted, meta };
}

async function getReadingById(userId, readingId) {
  const reading = await prisma.reading.findFirst({
    where: {
      id: readingId,
      userId,
    },
  });

  if (!reading) {
    throw new AppError('Reading not found.', 404);
  }

  return serializeReading(reading);
}

async function updateReading(userId, readingId, updates) {
  let resolvedSlot = updates.slot || null;
  try {
    const updated = await prisma.$transaction(async (tx) => {
      await lockUserRow(tx, userId);

      const existing = await tx.reading.findFirst({
        where: {
          id: readingId,
          userId,
        },
      });

      if (!existing) {
        throw new AppError('Reading not found.', 404);
      }

      const targetDateStr = updates.date !== undefined ? updates.date : formatDateFromUTC(existing.date);
      const targetDateObj = parseDateToUTC(targetDateStr);
      const targetSlot = updates.slot !== undefined ? updates.slot : existing.slot;
      const targetValue = updates.value !== undefined ? updates.value : existing.value;
      resolvedSlot = targetSlot;

      const dayReadings = await tx.reading.findMany({
        where: {
          userId,
          date: targetDateObj,
          NOT: {
            id: readingId,
          },
        },
        select: {
          id: true,
          slot: true,
        },
      });

      if (dayReadings.length >= MAX_READINGS_PER_DAY) {
        throw new AppError('You can add only 4 readings per day.', 409);
      }

      const duplicate = dayReadings.find((item) => item.slot === targetSlot);
      if (duplicate) {
        throw new AppError(getDuplicateSlotMessage(targetSlot), 409);
      }

      return tx.reading.update({
        where: { id: readingId },
        data: {
          date: targetDateObj,
          slot: targetSlot,
          value: targetValue,
        },
      });
    });

    await invalidateUserReports(userId);
    return serializeReading(updated);
  } catch (err) {
    if (err instanceof AppError) {
      throw err;
    }
    if (err && err.code === 'P2002') {
      const slot = resolvedSlot || 'MORNING';
      throw new AppError(getDuplicateSlotMessage(slot), 409);
    }
    throw err;
  }
}

async function deleteReading(userId, readingId) {
  const existing = await prisma.reading.findFirst({
    where: {
      id: readingId,
      userId,
    },
    select: { id: true },
  });

  if (!existing) {
    throw new AppError('Reading not found.', 404);
  }

  await prisma.reading.delete({
    where: { id: readingId },
  });

  await invalidateUserReports(userId);
  return { id: readingId };
}

module.exports = {
  createReading,
  listReadings,
  getReadingById,
  updateReading,
  deleteReading,
  serializeReading,
  sortReadingsByDateAndSlot,
  MAX_READINGS_PER_DAY,
};
