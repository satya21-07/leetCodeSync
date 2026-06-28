import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

export type SyncStatus = 'idle' | 'syncing' | 'error';

@Component({
  selector: 'app-status-badge',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './status-badge.component.html',
  styleUrls: ['./status-badge.component.css']})
export class StatusBadgeComponent {
  @Input() status: SyncStatus = 'idle';
  @Input() errorMessage: string = '';
}
