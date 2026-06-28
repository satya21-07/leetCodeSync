import { CONSTANTS } from '../app/utils/constants';
import { StorageService } from '../app/services/storage.service';
import { GitHubAuthService } from '../app/services/github-auth.service';
import { GitHubService } from '../app/services/github.service';
import { ReadmeService } from '../app/services/readme.service';
import { StatsService } from '../app/services/stats.service';
import { NotificationService } from '../app/services/notification.service';
import { SyncService } from '../app/services/sync.service';
import { LeetCodeService } from '../app/services/leetcode.service';

/**
 * LeetCode Sync — Background Service Worker
 */

// ============================================================================
// Service Instantiation (Manual DI for Service Worker context)
// ============================================================================

const storageService = new StorageService();
const authService = new GitHubAuthService(storageService);
const githubService = new GitHubService(authService);
const readmeService = new ReadmeService();
const notificationService = new NotificationService();
const leetCodeService = new LeetCodeService(storageService, undefined);
const statsService = new StatsService(storageService, leetCodeService);
const syncService = new SyncService(
  githubService,
  authService,
  readmeService,
  storageService,
  statsService,
  notificationService
);

// ============================================================================
// Message Routing
// ============================================================================

console.log('[LeetCode Sync] Background service worker initialized');

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  console.log('[LeetCode Sync] Background received message:', message.type);

  switch (message.type) {
    case CONSTANTS.MESSAGES.SUBMISSION_ACCEPTED:
      // DEBUG NOTIFICATION
      chrome.notifications.create({
        type: 'basic',
        iconUrl: 'assets/icons/icon-48.png',
        title: 'Step 3: Background Reached',
        message: 'Background worker received submission. Checking Auto-Sync...',
        priority: 2
      });

      // A new submission was detected by the content script
      handleSubmissionAccepted(message.payload);
      sendResponse({ status: 'received' });
      break;


    case CONSTANTS.MESSAGES.GET_STATUS:
      sendResponse({ status: 'active', version: '1.0.0' });
      break;

    case 'SHOW_NOTIFICATION':
      chrome.notifications.create({
        type: 'basic',
        iconUrl: 'assets/icons/icon-48.png',
        title: message.payload.title,
        message: message.payload.message,
        priority: 2
      });
      sendResponse({ status: 'ok' });
      break;

    default:
      sendResponse({ status: 'unknown_message_type' });
  }

  return true;
});

// ============================================================================
// Handlers
// ============================================================================

function handleSubmissionAccepted(submission: any): void {
  // First, check if auto-sync is enabled
  storageService.get<boolean>(CONSTANTS.STORAGE_KEYS.AUTO_SYNC).subscribe(isAutoSync => {
    // Default to true if not explicitly disabled
    if (isAutoSync === false) {
      console.log('[LeetCode Sync] Auto-sync disabled. Skipping push.');
      return;
    }
    
    // DEBUG NOTIFICATION
    chrome.notifications.create({
      type: 'basic',
      iconUrl: 'assets/icons/icon-48.png',
      title: 'Step 4: Sync Pipeline Started',
      message: 'Calling GitHub API for: ' + submission.problemTitle,
      priority: 2
    });

    console.log('[LeetCode Sync] Pushing submission to GitHub...', submission.problemTitle);
    
    // Use SyncService to handle the full pipeline (push code, update readme, update stats)
    syncService.syncSubmission(submission).subscribe({
      next: () => console.log('[LeetCode Sync] Submission synced successfully'),
      error: (err) => console.error('[LeetCode Sync] Sync failed:', err)
    });
  });
}


// ============================================================================
// Lifecycle
// ============================================================================

chrome.runtime.onInstalled.addListener((details) => {
  if (details.reason === 'install') {
    chrome.storage.local.set({
      [CONSTANTS.STORAGE_KEYS.AUTO_SYNC]: true,
      [CONSTANTS.STORAGE_KEYS.DARK_MODE]: false,
      [CONSTANTS.STORAGE_KEYS.NOTIFICATIONS]: true,
      [CONSTANTS.STORAGE_KEYS.REPO_NAME]: 'leetcode-solutions',
    });
  }
});
