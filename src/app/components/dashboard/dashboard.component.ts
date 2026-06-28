import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { Subject, takeUntil } from 'rxjs';

import { DifficultyBadgeComponent } from '../shared/components/difficulty-badge/difficulty-badge.component';
import { LeetCodeService } from '../../services/leetcode.service';
import { LeetCodeSubmission } from '../../models/submission.model';
import { DateUtils } from '../../utils/date.util';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterModule, DifficultyBadgeComponent],
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.css']})
export class DashboardComponent implements OnInit, OnDestroy {
  submissions: LeetCodeSubmission[] = [];
  private destroy$ = new Subject<void>();

  constructor(private leetCodeService: LeetCodeService) {}

  ngOnInit(): void {
    this.leetCodeService.recentSubmissions$
      .pipe(takeUntil(this.destroy$))
      .subscribe(subs => this.submissions = subs);
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  formatDate(timestamp: number): string {
    return DateUtils.formatDate(timestamp);
  }
}
