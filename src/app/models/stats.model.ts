export interface SyncStats {
  totalSynced: number;
  streak: number;
  languageBreakdown: Record<string, number>;
  difficultyBreakdown: {
    Easy: number;
    Medium: number;
    Hard: number;
  };
  dailyActivity: Record<string, number>;
}
