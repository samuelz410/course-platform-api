import { InjectQueue } from '@nestjs/bullmq';
import { Injectable, Logger } from '@nestjs/common';
import { Queue } from 'bullmq';
import {
  type EnrollmentEmailPayload,
  NOTIFICATIONS_QUEUE,
  SEND_ENROLLMENT_EMAIL_JOB,
  SEND_WELCOME_EMAIL_JOB,
  type WelcomeEmailPayload,
} from './notifications.constants';

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);

  constructor(
    @InjectQueue(NOTIFICATIONS_QUEUE)
    private readonly notificationsQueue: Queue,
  ) {}

  async queueWelcomeEmail(payload: WelcomeEmailPayload): Promise<{ jobId?: string }> {
    const job = await this.notificationsQueue.add(
      SEND_WELCOME_EMAIL_JOB,
      payload,
      {
        attempts: 3,
        backoff: { type: 'exponential', delay: 1000 },
        removeOnComplete: 50,
        removeOnFail: 20,
      },
    );

    this.logger.log(`Queued welcome email job ${job.id} for ${payload.email}`);
    return { jobId: job.id };
  }

  async queueEnrollmentEmail(
    payload: EnrollmentEmailPayload,
  ): Promise<{ jobId?: string }> {
    const job = await this.notificationsQueue.add(
      SEND_ENROLLMENT_EMAIL_JOB,
      payload,
      {
        attempts: 3,
        backoff: { type: 'exponential', delay: 1000 },
        removeOnComplete: 50,
        removeOnFail: 20,
      },
    );

    this.logger.log(
      `Queued enrollment email job ${job.id} for course ${payload.courseId}`,
    );
    return { jobId: job.id };
  }
}
