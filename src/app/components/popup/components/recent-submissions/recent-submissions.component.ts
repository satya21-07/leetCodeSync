import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LeetCodeSubmission } from '../../../../models/submission.model';
import { DifficultyBadgeComponent } from '../../../shared/components/difficulty-badge/difficulty-badge.component';
import { DateUtils } from '../../../../utils/date.util';

@Component({
  selector: 'app-recent-submissions',
  standalone: true,
  imports: [CommonModule, DifficultyBadgeComponent],
  templateUrl: './recent-submissions.component.html',
  styleUrls: ['./recent-submissions.component.css']})
export class RecentSubmissionsComponent {
  @Input() submissions: LeetCodeSubmission[] = [];

  formatDate(timestamp: number): string {
    const diff = Date.now() - timestamp;
    const hours = Math.floor(diff / (1000 * 60 * 60));
    
    if (hours < 1) return 'Just now';
    if (hours < 24) return `${hours}h ago`;
    
    const days = Math.floor(hours / 24);
    if (days === 1) return 'Yesterday';
    if (days < 7) return `${days}d ago`;
    
    return DateUtils.formatDate(timestamp);
  }
}
