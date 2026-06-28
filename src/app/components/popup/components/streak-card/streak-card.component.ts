import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-streak-card',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './streak-card.component.html',
  styleUrls: ['./streak-card.component.css']})
export class StreakCardComponent {
  @Input() streak: number = 0;
  @Input() totalSynced: number = 0;
}
