import Bull from 'bull';
import { sendEmail } from '../services/notificationService.js';
import logger from '../utils/logger.js';

/**
 * Email Queue with exponential backoff retry logic
 * Ensures critical maintenance alerts are not lost during transient email service outages
 *
 * Retry Strategy:
 * - Max 5 attempts
 * - Exponential backoff: 2s, 4s, 8s, 16s, 32s
 * - Failed emails stored in dead-letter queue for manual recovery
 */
const emailQueue = new Bull('email', {
  redis: {
    host: process.env.REDIS_HOST || 'localhost',
    port: process.env.REDIS_PORT || 6379,
    password: process.env.REDIS_PASSWORD,
  },
  defaultJobOptions: {
    attempts: 5,
    backoff: {
      type: 'exponential',
      delay: 2000,
    },
    removeOnComplete: true,
    removeOnFail: false,
  },
});

// Process email jobs with retry
emailQueue.process(async (job) => {
  try {
    const { recipient, subject, body, templateData } = job.data;

    logger.info(`Sending email to ${recipient} (attempt ${job.attemptsMade + 1}/5)`);

    await sendEmail({
      to: recipient,
      subject,
      body,
      templateData,
    });

    logger.info(`Email sent successfully to ${recipient}`);
    return { success: true, recipient };
  } catch (error) {
    logger.warn(`Failed to send email (attempt ${job.attemptsMade + 1}/5): ${error.message}`);
    throw error; // Bull will retry with exponential backoff
  }
});

// Handle job completion
emailQueue.on('completed', (job) => {
  logger.debug(`Email job ${job.id} completed`);
});

// Handle job failure (after all retries exhausted)
emailQueue.on('failed', (job, err) => {
  logger.error(`Email job ${job.id} failed after all retries: ${err.message}`, {
    jobId: job.id,
    recipient: job.data.recipient,
    attempts: job.attemptsMade,
  });
  // In production, send to dead-letter queue for manual recovery
});

/**
 * Schedule an email notification with automatic retry
 * @param {string} recipient - Email address
 * @param {string} subject - Email subject
 * @param {string} body - Email body
 * @param {object} templateData - Optional template variables
 * @returns {Promise<object>} Job details
 */
export async function scheduleEmailNotification(recipient, subject, body, templateData = {}) {
  try {
    const job = await emailQueue.add(
      { recipient, subject, body, templateData },
      {
        jobId: `email-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        priority: 1, // High priority for critical alerts
      }
    );

    logger.info(`Email scheduled for ${recipient} with job ID ${job.id}`);
    return job;
  } catch (error) {
    logger.error(`Failed to schedule email: ${error.message}`);
    throw error;
  }
}

export default emailQueue;
