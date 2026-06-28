import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { Subject, takeUntil } from 'rxjs';

import { HeatmapComponent } from './components/heatmap/heatmap.component';
import { DifficultyChartComponent } from './components/difficulty-chart/difficulty-chart.component';
import { LanguageChartComponent } from './components/language-chart/language-chart.component';

import { StatsService } from '../../services/stats.service';
import { SyncStats } from '../../models/stats.model';

@Component({
  selector: 'app-stats',
  standalone: true,
  imports: [
    CommonModule, 
    RouterModule, 
    HeatmapComponent, 
    DifficultyChartComponent, 
    LanguageChartComponent
  ],
  templateUrl: './stats.component.html',
  styleUrls: ['./stats.component.css']
})
export class StatsComponent implements OnInit, OnDestroy {
  /** The synchronized statistics data fetched from the service */
  stats: SyncStats | null = null;
  /** Subject to manage unsubscriptions and prevent memory leaks */
  private destroy$ = new Subject<void>();

  constructor(private statsService: StatsService) {}

  ngOnInit(): void {
    // Subscribe to stats updates and automatically unsubscribe on component destruction
    this.statsService.stats$
      .pipe(takeUntil(this.destroy$))
      .subscribe(stats => this.stats = stats);
  }

  ngOnDestroy(): void {
    // Emit notification to clear all active subscriptions
    this.destroy$.next();
    this.destroy$.complete();
  }
}
