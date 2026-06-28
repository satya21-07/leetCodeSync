import { Injectable } from '@angular/core';

@Injectable({
  providedIn: 'root'
})
export class NotificationService {
  
  showSuccess(title: string, message: string): void {
    this.createNotification('success_notification', title, message, 'assets/icons/icon-128.png');
  }

  showError(title: string, message: string): void {
    this.createNotification('error_notification', title, message, 'assets/icons/icon-128.png');
  }

  showSyncComplete(problemTitle: string, difficulty: string): void {
    const title = 'Sync Successful! 🎉';
    const message = `Successfully pushed ${difficulty} problem "${problemTitle}" to GitHub.`;
    this.createNotification(`sync_complete_${Date.now()}`, title, message, 'assets/icons/icon-128.png');
  }

  private createNotification(id: string, title: string, message: string, iconUrl: string): void {
    // Check if we are in the background service worker or have access to notifications API
    if (typeof chrome !== 'undefined' && chrome.notifications) {
      chrome.storage.local.get(['notifications'], (result) => {
        // Default to true if not set
        const notificationsEnabled = result['notifications'] ?? true;
        
        if (notificationsEnabled) {
          chrome.notifications.create(id, {
            type: 'basic',
            iconUrl: iconUrl,
            title: title,
            message: message,
            priority: 1
          });
          
          // Auto-clear notification after 5 seconds
          setTimeout(() => {
            chrome.notifications.clear(id);
          }, 5000);
        }
      });
    } else {
      console.log(`[Notification] ${title}: ${message}`);
    }
  }
}
