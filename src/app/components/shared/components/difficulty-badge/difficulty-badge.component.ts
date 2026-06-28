import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-difficulty-badge',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './difficulty-badge.component.html',
  styleUrls: ['./difficulty-badge.component.css']})
export class DifficultyBadgeComponent {
  @Input() difficulty: string = 'Easy';

  getBadgeClass(): string {
    const base = 'badge ';
    switch (this.difficulty?.toLowerCase()) {
      case 'easy': return base + 'badge-easy';
      case 'medium': return base + 'badge-medium';
      case 'hard': return base + 'badge-hard';
      default: return base + 'bg-surface-200 text-surface-700';
    }
  }
}
