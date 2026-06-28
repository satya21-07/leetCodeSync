import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, RouterOutlet],
  templateUrl: './app.component.html',
  styles: [
    `
      .app-container {
        width: 100%;
        min-height: 200px;
        max-height: 600px;
        overflow-y: auto;
      }
    `,
  ],
})
export class AppComponent implements OnInit {
  isDarkMode = false;

  ngOnInit(): void {
    this.loadDarkModePreference();
  }

  private loadDarkModePreference(): void {
    if (typeof chrome !== 'undefined' && chrome.storage?.local) {
      chrome.storage.local.get(['darkMode'], (result) => {
        this.isDarkMode = !!result['darkMode'];
        this.applyDarkMode();
      });

      // Listen for dark mode changes from other parts of the extension
      chrome.storage.onChanged.addListener((changes) => {
        if (changes['darkMode']) {
          this.isDarkMode = !!changes['darkMode'].newValue;
          this.applyDarkMode();
        }
      });
    }
  }

  private applyDarkMode(): void {
    if (this.isDarkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }
}
