import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable, catchError, switchMap, from, map, of, tap, throwError } from 'rxjs';
import { LeetCodeSubmission } from '../models/submission.model';
import { GitHubService } from './github.service';
import { GitHubAuthService } from './github-auth.service';
import { ReadmeService } from './readme.service';
import { StorageService } from './storage.service';
import { StatsService } from './stats.service';
import { NotificationService } from './notification.service';
import { CONSTANTS } from '../utils/constants';
import { ParserUtils } from '../utils/parser.util';

export type SyncStatus = 'idle' | 'syncing' | 'error';

@Injectable({
  providedIn: 'root'
})
export class SyncService {
  private syncStatusSubject = new BehaviorSubject<SyncStatus>('idle');
  public syncStatus$ = this.syncStatusSubject.asObservable();

  private autoSyncSubject = new BehaviorSubject<boolean>(true);
  public autoSync$ = this.autoSyncSubject.asObservable();

  constructor(
    private githubService: GitHubService,
    private authService: GitHubAuthService,
    private readmeService: ReadmeService,
    private storageService: StorageService,
    private statsService: StatsService,
    private notificationService: NotificationService
  ) {
    this.initSettings();
  }

  private initSettings(): void {
    this.storageService.get<boolean>(CONSTANTS.STORAGE_KEYS.AUTO_SYNC).subscribe(val => {
      if (val !== null) this.autoSyncSubject.next(val);
    });
  }

  public setAutoSync(enabled: boolean): void {
    this.storageService.set(CONSTANTS.STORAGE_KEYS.AUTO_SYNC, enabled).subscribe(() => {
      this.autoSyncSubject.next(enabled);
    });
  }

  public syncSubmission(submission: LeetCodeSubmission): Observable<boolean> {
    this.syncStatusSubject.next('syncing');

    return this.storageService.get<string>(CONSTANTS.STORAGE_KEYS.REPO_NAME).pipe(
      switchMap(repoName => {
        const targetRepo = repoName || 'leetcode-solutions';
        return this.authService.getToken().pipe(
          switchMap(token => {
            if (!token) return throwError(() => new Error('Not authenticated with GitHub'));
            return this.storageService.get<any>(CONSTANTS.STORAGE_KEYS.GITHUB_USER).pipe(
              map(user => {
                if (!user || !user.login) throw new Error('GitHub User metadata missing. Reconnect in the popup.');
                return { token, user, repoName: targetRepo };
              })
            );
          })
        );
      }),
      switchMap(({ user, repoName }) => {
        // 1. Ensure Repo exists
        return this.githubService.getOrCreateRepo(repoName).pipe(
          switchMap(() => {
            // 2. Format file content and path
            const filePath = ParserUtils.generateFilePath(submission);
            const fileHeader = ParserUtils.generateFileHeader(submission);
            const fullContent = fileHeader + submission.code;
            const commitMessage = `Sync ${submission.problemTitle} (${submission.language})`;

            // 3. Check if file already exists (to get SHA for update)
            return this.githubService.getFileContent(user.login, repoName, filePath).pipe(
              switchMap(existingFile => {
                // Duplicate prevention: compare existing content with new content
                // If the exact same code was already pushed, we can skip it.
                // Or simply override it to update stats. Let's just override for now to update timestamp.
                
                // 4. Push code
                return this.githubService.createOrUpdateFile(
                  user.login, 
                  repoName, 
                  filePath, 
                  fullContent, 
                  commitMessage, 
                  existingFile?.sha
                );
              }),
              switchMap(() => {
                // 5. Update Readme
                return this.updateReadme(user.login, repoName);
              }),
              tap(() => {
                // 6. Update Stats & Notify
                this.statsService.recordSync(submission).subscribe();
                this.notificationService.showSyncComplete(submission.problemTitle, submission.difficulty);
                this.syncStatusSubject.next('idle');
              }),
              map(() => true)
            );
          })
        );
      }),
      catchError(err => {
        console.error('Error during sync:', err);
        this.notificationService.showError('Sync Failed', err.message || 'Unknown error');
        this.syncStatusSubject.next('error');
        return throwError(() => err);
      })
    );
  }

  private updateReadme(owner: string, repo: string): Observable<void> {
    return this.storageService.get<LeetCodeSubmission[]>(CONSTANTS.STORAGE_KEYS.RECENT_SUBMISSIONS).pipe(
      switchMap(submissions => {
        return this.storageService.get<any>(CONSTANTS.STORAGE_KEYS.GITHUB_USER).pipe(
          switchMap(user => {
            if (!submissions || !submissions.length) return of(void 0);
            
            const readmeContent = this.readmeService.generateReadme(submissions, user, repo);
            
            return this.githubService.getFileContent(owner, repo, 'README.md').pipe(
              switchMap(existingFile => {
                return this.githubService.createOrUpdateFile(
                  owner,
                  repo,
                  'README.md',
                  readmeContent,
                  'Update README.md stats',
                  existingFile?.sha
                );
              })
            );
          })
        );
      })
    );
  }
}
