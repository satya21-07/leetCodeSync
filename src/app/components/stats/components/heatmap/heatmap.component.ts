import { Component, Input, OnChanges } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-heatmap',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './heatmap.component.html',
  styleUrls: ['./heatmap.component.css']
})
export class HeatmapComponent implements OnChanges {
  /** Map of date strings (YYYY-MM-DD) to their respective activity counts */
  @Input() data: Record<string, number> = {};
  
  /** Grid data representing the activity heatmap organized by month */
  monthBlocks: { name: string; grid: { date: string; count: number; empty: boolean }[][] }[] = [];

  ngOnChanges(): void {
    // Regenerate the heatmap grid whenever input data changes
    this.generateGrid();
  }

  /**
   * Generates a one-year calendar grid segmented by months and weeks
   */
  private generateGrid(): void {
    this.monthBlocks = [];
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const startDate = new Date(today);
    startDate.setDate(startDate.getDate() - 365); // Go back 1 year

    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    
    const startYear = startDate.getFullYear();
    const startMonth = startDate.getMonth();
    const endYear = today.getFullYear();
    const endMonth = today.getMonth();

    for (let y = startYear; y <= endYear; y++) {
      const mStart = (y === startYear) ? startMonth : 0;
      const mEnd = (y === endYear) ? endMonth : 11;

      for (let m = mStart; m <= mEnd; m++) {
        const blockName = monthNames[m];
        const grid: { date: string; count: number; empty: boolean }[][] = [];
        
        const daysInMonth = new Date(y, m + 1, 0).getDate();
        let currentWeek: { date: string; count: number; empty: boolean }[] = [];
        
        const firstDayOfMonth = new Date(y, m, 1).getDay();
        for (let i = 0; i < firstDayOfMonth; i++) {
           currentWeek.push({ date: '', count: 0, empty: true });
        }
        
        for (let d = 1; d <= daysInMonth; d++) {
           const dateObj = new Date(y, m, d);
           const isOutOfRange = dateObj < startDate || dateObj > today;
           
           const yearStr = dateObj.getFullYear();
           const monthStr = String(dateObj.getMonth() + 1).padStart(2, '0');
           const dayStr = String(dateObj.getDate()).padStart(2, '0');
           const dateKey = `${yearStr}-${monthStr}-${dayStr}`;
           
           currentWeek.push({
             empty: isOutOfRange,
             date: dateKey,
             count: isOutOfRange ? -1 : (this.data[dateKey] || 0)
           });
           
           if (currentWeek.length === 7) {
             grid.push(currentWeek);
             currentWeek = [];
           }
        }
        
        if (currentWeek.length > 0) {
           while (currentWeek.length < 7) {
             currentWeek.push({ date: '', count: 0, empty: true });
           }
           grid.push(currentWeek);
        }
        
        this.monthBlocks.push({
          name: blockName,
          grid: grid
        });
      }
    }
  }

  /**
   * Determines the CSS color class based on the activity count
   * @param count Number of activities on a given day
   * @returns Tailwind CSS classes mapping to the heatmap color intensity
   */
  getColorClass(count: number): string {
    if (count < 0) return 'opacity-0 pointer-events-none'; // future dates
    if (count === 0) return 'bg-surface-200 dark:bg-surface-700';
    if (count <= 1) return 'bg-success-200 dark:bg-success-900/50';
    if (count <= 3) return 'bg-success-400 dark:bg-success-700';
    if (count <= 5) return 'bg-success-600';
    return 'bg-success-800';
  }
}
