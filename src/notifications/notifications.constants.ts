export const NOTIFICATIONS_QUEUE = 'notifications';
export const SEND_WELCOME_EMAIL_JOB = 'send-welcome-email';
export const SEND_ENROLLMENT_EMAIL_JOB = 'send-enrollment-email';

export interface WelcomeEmailPayload {
  userId: string;
  email: string;
  name: string;
}

export interface EnrollmentEmailPayload {
  enrollmentId: string;
  userId: string;
  courseId: string;
}
