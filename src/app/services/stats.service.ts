import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import { SyncStats } from '../models/stats.model';
import { LeetCodeSubmission } from '../models/submission.model';
import { CONSTANTS } from '../utils/constants';
import { StorageService } from './storage.service';
import { DateUtils } from '../utils/date.util';
import { LeetCodeService } from './leetcode.service';

const DEFAULT_STATS: SyncStats = {
  totalSynced: 0,
  streak: 0,
  languageBreakdown: {},
  difficultyBreakdown: {
    Easy: 0,
    Medium: 0,
    Hard: 0
  },
  dailyActivity: {}
};

@Injectable({
  providedIn: 'root'
})
export class StatsService {
  private statsSubject = new BehaviorSubject<SyncStats>(DEFAULT_STATS);
  public stats$ = this.statsSubject.asObservable();

  constructor(
    private storageService: StorageService,
    private leetCodeService: LeetCodeService
  ) {
    this.loadStats();
    this.syncTrueStats();
  }

  private loadStats(): void {
    this.storageService.get<SyncStats>(CONSTANTS.STORAGE_KEYS.STATS)
      .subscribe({
        next: (stats) => {
          if (stats) {
            // Recalculate streak based on current date
            const currentStreak = DateUtils.calculateStreak(stats.dailyActivity || {});
            stats.streak = currentStreak;
            this.statsSubject.next(stats);
          } else {
            this.statsSubject.next({ ...DEFAULT_STATS });
          }
        },
        error: (err) => console.error('Error loading stats', err)
      });
  }

  private syncTrueStats(): void {
    // Fetch true stats from LeetCode GraphQL and merge them
    this.leetCodeService.fetchLeetCodeStats().subscribe({
      next: (trueStats) => {
        const currentStats = { ...this.statsSubject.value };
        
        // We override streak and dailyActivity (heatmap) with LeetCode's actual data
        currentStats.streak = trueStats.streak;
        currentStats.dailyActivity = trueStats.heatmap;
        
        this.statsSubject.next(currentStats);
        this.storageService.set(CONSTANTS.STORAGE_KEYS.STATS, currentStats).subscribe();
      },
      error: (err) => {
        console.error('Could not sync true stats from LeetCode, using local stats.', err);
      }
    });
  }

  public recordSync(submission: LeetCodeSubmission): Observable<void> {
    return new Observable(observer => {
      const currentStats = { ...this.statsSubject.value };
      
      // Update totals
      currentStats.totalSynced += 1;
      
      // Update difficulty
      if (submission.difficulty === 'Easy' || submission.difficulty === 'Medium' || submission.difficulty === 'Hard') {
        currentStats.difficultyBreakdown[submission.difficulty] += 1;
      }
      
      // Update language
      const lang = submission.language;
      currentStats.languageBreakdown[lang] = (currentStats.languageBreakdown[lang] || 0) + 1;
      
      // Update daily activity locally just in case LeetCode true stats aren't fetched yet
      const dateKey = DateUtils.getDateKey(new Date(submission.timestamp));
      currentStats.dailyActivity[dateKey] = (currentStats.dailyActivity[dateKey] || 0) + 1;
      
      // Update streak locally
      currentStats.streak = DateUtils.calculateStreak(currentStats.dailyActivity);
      
      // Then re-fetch true stats in the background
      this.syncTrueStats();
      
      // Update subject and persist
      this.statsSubject.next(currentStats);
      this.storageService.set(CONSTANTS.STORAGE_KEYS.STATS, currentStats)
        .subscribe({
          next: () => {
            observer.next();
            observer.complete();
          },
          error: (err) => observer.error(err)
        });
    });
  }

  public getStats(): Observable<SyncStats> {
    return this.stats$;
  }

  public getHeatmapData(): Observable<Record<string, number>> {
    return new Observable(observer => {
      this.stats$.subscribe(stats => {
        observer.next(stats.dailyActivity);
      });
    });
  }
}
