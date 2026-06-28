export interface LeetCodeSubmission {
  id: string;
  problemTitle: string;
  problemSlug: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  language: string;
  runtime: string;
  memory: string;
  code: string;
  timestamp: number;
  url: string;
  submissionId: string;
  tags?: string[];
  notes?: string;
  isFavorite?: boolean;
  isDailyChallenge?: boolean;
}
