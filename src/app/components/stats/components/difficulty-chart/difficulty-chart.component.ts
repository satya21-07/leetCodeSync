import { Component, Input, OnChanges } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-difficulty-chart',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './difficulty-chart.component.html',
  styleUrls: ['./difficulty-chart.component.css']
})
export class DifficultyChartComponent implements OnChanges {
  /** Number of easy problems solved */
  @Input() easy: number = 0;
  /** Number of medium problems solved */
  @Input() medium: number = 0;
  /** Number of hard problems solved */
  @Input() hard: number = 0;
  
  /** Total number of problems solved */
  total: number = 0;
  /** Percentage of easy problems */
  easyPct: number = 0;
  /** Percentage of medium problems */
  mediumPct: number = 0;
  /** Percentage of hard problems */
  hardPct: number = 0;

  ngOnChanges(): void {
    // Recalculate totals and percentages whenever input properties change
    this.total = this.easy + this.medium + this.hard;
    if (this.total > 0) {
      this.easyPct = (this.easy / this.total) * 100;
      this.mediumPct = (this.medium / this.total) * 100;
      this.hardPct = (this.hard / this.total) * 100;
    }
  }

  /**
   * Helper to format SVG dash array based on percentage
   * @param percent The percentage value to represent
   * @returns A string in the format "percent remaining"
   */
  getDashArray(percent: number): string {
    return `${percent} ${100 - percent}`;
  }

  /**
   * Calculates the SVG offset for donut chart segments
   * @param previousPercentSum Sum of percentages of preceding segments
   * @returns A negative offset to position the stroke correctly
   */
  getOffset(previousPercentSum: number): number {
    return -previousPercentSum;
  }
}
