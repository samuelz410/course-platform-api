export interface LessonSummary {
  summary: string;
  keyPoints: string[];
  provider: 'openai' | 'fallback';
  generatedAt: string;
}

export interface Lesson {
  id: string;
  courseId: string;
  title: string;
  content: string;
  order: number;
  durationMinutes: number;
  summary?: LessonSummary;
  createdAt: string;
  updatedAt: string;
}
