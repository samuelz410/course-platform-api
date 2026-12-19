import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { Job } from 'bullmq';
import {
  type EnrollmentEmailPayload,
  NOTIFICATIONS_QUEUE,
  SEND_ENROLLMENT_EMAIL_JOB,
  SEND_WELCOME_EMAIL_JOB,
  type WelcomeEmailPayload,
} from './notifications.constants';

@Processor(NOTIFICATIONS_QUEUE)
export class NotificationsProcessor extends WorkerHost {
  private readonly logger = new Logger(NotificationsProcessor.name);

  async process(
    job: Job<WelcomeEmailPayload | EnrollmentEmailPayload>,
  ): Promise<{ processed: boolean; jobName: string }> {
    switch (job.name) {
      case SEND_WELCOME_EMAIL_JOB: {
        const data = job.data as WelcomeEmailPayload;
        this.logger.log(
          `[Worker] Processing welcome email for ${data.name} <${data.email}>`,
        );
        return { processed: true, jobName: job.name };
      }

      case SEND_ENROLLMENT_EMAIL_JOB: {
        const data = job.data as EnrollmentEmailPayload;
        this.logger.log(
          `[Worker] Processing enrollment confirmation for user=${data.userId} course=${data.courseId}`,
        );
        return { processed: true, jobName: job.name };
      }

      default:
        this.logger.warn(`[Worker] Unknown job name: ${job.name}`);
        return { processed: false, jobName: job.name };
    }
  }
}
