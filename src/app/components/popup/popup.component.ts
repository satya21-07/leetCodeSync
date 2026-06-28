import { Component, OnInit, OnDestroy, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { Subject, takeUntil } from 'rxjs';

import { GitHubAuthComponent } from '../github-auth/github-auth.component';
import { StreakCardComponent } from './components/streak-card/streak-card.component';
import { RecentSubmissionsComponent } from './components/recent-submissions/recent-submissions.component';
import { StatusBadgeComponent, SyncStatus } from '../shared/components/status-badge/status-badge.component';

import { GitHubAuthService } from '../../services/github-auth.service';
import { SyncService } from '../../services/sync.service';
import { StatsService } from '../../services/stats.service';
import { LeetCodeService } from '../../services/leetcode.service';
import { StorageService } from '../../services/storage.service';
import { CONSTANTS } from '../../utils/constants';

import { GitHubUser } from '../../models/github-user.model';
import { SyncStats } from '../../models/stats.model';
import { LeetCodeSubmission } from '../../models/submission.model';

@Component({
  selector: 'app-popup',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    GitHubAuthComponent,
    StreakCardComponent,
    RecentSubmissionsComponent,
    StatusBadgeComponent
  ],
  templateUrl: './popup.component.html',
  styleUrl: './popup.component.scss',
})
export class PopupComponent implements OnInit, OnDestroy {
  title = 'LeetCode Sync';
  
  user: GitHubUser | null = null;
  repoName: string = 'leetcode-solutions';
  autoSyncEnabled = true;
  syncStatus: SyncStatus = 'idle';
  
  stats: SyncStats | null = null;
  recentSubmissions: LeetCodeSubmission[] = [];
  
  private destroy$ = new Subject<void>();

  constructor(
    private authService: GitHubAuthService,
    private syncService: SyncService,
    private statsService: StatsService,
    private leetCodeService: LeetCodeService,
    private storageService: StorageService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    // Check authentication
    this.authService.currentUser$
      .pipe(takeUntil(this.destroy$))
      .subscribe(user => {
        this.user = user;
        this.cdr.detectChanges();
      });

    this.storageService.get<string>(CONSTANTS.STORAGE_KEYS.REPO_NAME)
      .pipe(takeUntil(this.destroy$))
      .subscribe(repo => {
        if (repo) this.repoName = repo;
      });

    // Auto-sync status
    this.syncService.autoSync$
      .pipe(takeUntil(this.destroy$))
      .subscribe(enabled => this.autoSyncEnabled = enabled);

    this.syncService.syncStatus$
      .pipe(takeUntil(this.destroy$))
      .subscribe(status => this.syncStatus = status);

    // Stats
    this.statsService.stats$
      .pipe(takeUntil(this.destroy$))
      .subscribe(stats => this.stats = stats);

    // Recent Submissions
    this.leetCodeService.recentSubmissions$
      .pipe(takeUntil(this.destroy$))
      .subscribe(subs => this.recentSubmissions = subs);
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }



  toggleAutoSync(): void {
    this.syncService.setAutoSync(!this.autoSyncEnabled);
  }
}
