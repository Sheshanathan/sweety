const { Queue, Worker } = require('bullmq');
const Redis = require('ioredis');
const env = require('../config/env');
const { logDailyReminders } = require('./reminderService');
const logger = require('../utils/logger');

const QUEUE_NAME = 'sweety-daily-reminders';

let queue = null;
let worker = null;
let queueConnection = null;
let workerConnection = null;

function createBullConnection() {
  return new Redis(env.redisUrl, {
    maxRetriesPerRequest: null,
  });
}

async function startReminderScheduler() {
  if (!env.redisUrl || !env.enableReminderWorker || env.nodeEnv === 'test') {
    return null;
  }

  queueConnection = createBullConnection();
  workerConnection = createBullConnection();

  queue = new Queue(QUEUE_NAME, { connection: queueConnection });
  worker = new Worker(
    QUEUE_NAME,
    async (job) => {
      const dateStr = job.data?.date;
      const reminded = await logDailyReminders(dateStr);
      return { date: dateStr || 'today', remindedCount: reminded.length };
    },
    { connection: workerConnection }
  );

  worker.on('failed', (job, err) => {
    logger.error('BullMQ reminder job failed.', { jobId: job?.id, error: err.message });
  });

  await queue.upsertJobScheduler(
    'daily-glucose-reminder',
    { pattern: env.reminderCron },
    {
      name: 'send-daily-reminders',
      data: {},
    }
  );

  logger.info('BullMQ daily reminder worker started.', { cron: env.reminderCron });
  return { queue, worker };
}

async function stopReminderScheduler() {
  await worker?.close();
  await queue?.close();
  await workerConnection?.quit().catch(() => workerConnection?.disconnect());
  await queueConnection?.quit().catch(() => queueConnection?.disconnect());
  worker = null;
  queue = null;
  workerConnection = null;
  queueConnection = null;
}

module.exports = {
  QUEUE_NAME,
  startReminderScheduler,
  stopReminderScheduler,
};
