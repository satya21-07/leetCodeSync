import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';

import { StorageService } from '../../services/storage.service';
import { CONSTANTS } from '../../utils/constants';

@Component({
  selector: 'app-settings',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule],
  templateUrl: './settings.component.html',
  styleUrls: ['./settings.component.css']})
export class SettingsComponent implements OnInit {
  settings = {
    repoName: 'leetcode-solutions',
    autoSync: true,
    notifications: true,
    darkMode: false
  };

  constructor(private storageService: StorageService) {}

  ngOnInit(): void {
    // Load all settings
    this.storageService.get<string>(CONSTANTS.STORAGE_KEYS.REPO_NAME).subscribe(v => { if (v) this.settings.repoName = v; });
    this.storageService.get<boolean>(CONSTANTS.STORAGE_KEYS.AUTO_SYNC).subscribe(v => { if (v !== null) this.settings.autoSync = v; });
    this.storageService.get<boolean>(CONSTANTS.STORAGE_KEYS.NOTIFICATIONS).subscribe(v => { if (v !== null) this.settings.notifications = v; });
    this.storageService.get<boolean>(CONSTANTS.STORAGE_KEYS.DARK_MODE).subscribe(v => { if (v !== null) this.settings.darkMode = v; });
  }

  toggle(key: 'autoSync' | 'notifications' | 'darkMode'): void {
    this.settings[key] = !this.settings[key];
    this.saveSettings();
  }

  saveSettings(): void {
    this.storageService.set(CONSTANTS.STORAGE_KEYS.REPO_NAME, this.settings.repoName).subscribe();
    this.storageService.set(CONSTANTS.STORAGE_KEYS.AUTO_SYNC, this.settings.autoSync).subscribe();
    this.storageService.set(CONSTANTS.STORAGE_KEYS.NOTIFICATIONS, this.settings.notifications).subscribe();
    this.storageService.set(CONSTANTS.STORAGE_KEYS.DARK_MODE, this.settings.darkMode).subscribe();
  }

  clearData(): void {
    if (confirm('Are you sure you want to clear all stats and connection data? This cannot be undone.')) {
      this.storageService.clear().subscribe(() => {
        // Re-initialize defaults
        this.storageService.set(CONSTANTS.STORAGE_KEYS.AUTO_SYNC, true).subscribe();
        this.storageService.set(CONSTANTS.STORAGE_KEYS.DARK_MODE, false).subscribe();
        alert('Data cleared successfully.');
        window.location.href = 'index.html'; // Reload extension popup
      });
    }
  }
}
