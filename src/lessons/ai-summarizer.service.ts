import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { LessonSummary } from './entities/lesson.entity';

@Injectable()
export class AiSummarizerService {
  private readonly logger = new Logger(AiSummarizerService.name);

  constructor(private readonly configService: ConfigService) {}

  async summarizeLesson(title: string, content: string): Promise<LessonSummary> {
    const apiKey = this.configService.get<string>('OPENAI_API_KEY')?.trim();
    const timeoutMs = Number(
      this.configService.get<string>('AI_SUMMARY_TIMEOUT_MS') ?? 5000,
    );

    if (apiKey) {
      const remote = await this.tryOpenAiSummary(apiKey, title, content, timeoutMs);
      if (remote) {
        return remote;
      }
    }

    return this.buildFallbackSummary(title, content);
  }

  private async tryOpenAiSummary(
    apiKey: string,
    title: string,
    content: string,
    timeoutMs: number,
  ): Promise<LessonSummary | null> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const model =
        this.configService.get<string>('OPENAI_SUMMARY_MODEL') ?? 'gpt-4o-mini';

      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        signal: controller.signal,
        body: JSON.stringify({
          model,
          temperature: 0.2,
          messages: [
            {
              role: 'system',
              content:
                'Summarize the course lesson concisely and return JSON with keys "summary" (string) and "keyPoints" (string[]).',
            },
            {
              role: 'user',
              content: `Title: ${title}\n\nContent:\n${content}`,
            },
          ],
        }),
      });

      if (!response.ok) {
        this.logger.warn(`AI summarizer returned HTTP ${response.status}; using fallback.`);
        return null;
      }

      const data = (await response.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
      };
      const rawText = data.choices?.[0]?.message?.content?.trim();
      if (!rawText) {
        return null;
      }

      const parsed = this.parseSummaryJson(rawText, title, content);
      return {
        ...parsed,
        provider: 'openai',
        generatedAt: new Date().toISOString(),
      };
    } catch (error) {
      const reason = error instanceof Error ? error.message : 'unknown error';
      this.logger.warn(`AI summarizer timed out or failed (${reason}); using fallback.`);
      return null;
    } finally {
      clearTimeout(timer);
    }
  }

  private parseSummaryJson(
    raw: string,
    title: string,
    content: string,
  ): Omit<LessonSummary, 'provider' | 'generatedAt'> {
    const cleaned = raw.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
    try {
      const parsed = JSON.parse(cleaned) as {
        summary?: string;
        keyPoints?: string[];
      };
      if (parsed.summary && Array.isArray(parsed.keyPoints)) {
        return {
          summary: parsed.summary,
          keyPoints: parsed.keyPoints.slice(0, 5),
        };
      }
    } catch {
      // Fall through to deterministic extraction below
    }

    const fallback = this.buildFallbackSummary(title, content);
    return {
      summary: cleaned.slice(0, 400) || fallback.summary,
      keyPoints: fallback.keyPoints,
    };
  }

  private buildFallbackSummary(title: string, content: string): LessonSummary {
    const normalized = content.replace(/\s+/g, ' ').trim();
    const sentences = normalized
      .split(/(?<=[.!?])\s+/)
      .map((s) => s.trim())
      .filter(Boolean);

    const summary =
      sentences.slice(0, 2).join(' ').slice(0, 350) ||
      `Overview of ${title}.`;

    const keyPoints =
      sentences.length > 0
        ? sentences.slice(0, 3).map((s) => s.slice(0, 140))
        : [`Core concepts covered in ${title}`];

    return {
      summary,
      keyPoints,
      provider: 'fallback',
      generatedAt: new Date().toISOString(),
    };
  }
}
