import { Component, Input, OnChanges } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-language-chart',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './language-chart.component.html',
  styleUrls: ['./language-chart.component.css']
})
export class LanguageChartComponent implements OnChanges {
  /** Dictionary representing language names and their usage counts */
  @Input() data: Record<string, number> = {};
  
  /** Array of the top 5 languages used */
  topLanguages: { language: string; count: number; percentage: number }[] = [];

  ngOnChanges(): void {
    // Calculate total count across all languages
    const total = Object.values(this.data).reduce((sum, count) => sum + count, 0);
    
    if (total > 0) {
      // Convert data object to array, calculate percentages, sort descending, and slice top 5
      this.topLanguages = Object.entries(this.data)
        .map(([language, count]) => ({
          language,
          count,
          percentage: (count / total) * 100
        }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 5); // Show top 5
    } else {
      this.topLanguages = [];
    }
  }
}
