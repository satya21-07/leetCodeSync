import { Injectable, NgZone, Optional } from '@angular/core';
import { BehaviorSubject, Observable, from, throwError } from 'rxjs';
import { switchMap, map, catchError } from 'rxjs/operators';
import { LeetCodeSubmission } from '../models/submission.model';
import { CONSTANTS } from '../utils/constants';
import { StorageService } from './storage.service';

@Injectable({
  providedIn: 'root'
})
export class LeetCodeService {
  private recentSubmissionsSubject = new BehaviorSubject<LeetCodeSubmission[]>([]);
  public recentSubmissions$ = this.recentSubmissionsSubject.asObservable();

  constructor(
    private storageService: StorageService,
    @Optional() private ngZone?: NgZone
  ) {
    this.loadRecentSubmissions();
    this.initMessageListener();
  }

  private loadRecentSubmissions(): void {
    this.storageService.get<LeetCodeSubmission[]>(CONSTANTS.STORAGE_KEYS.RECENT_SUBMISSIONS)
      .subscribe({
        next: (submissions) => {
          if (submissions) {
            this.recentSubmissionsSubject.next(submissions);
          }
        },
        error: (err) => console.error('Error loading recent submissions', err)
      });
  }

  private initMessageListener(): void {
    if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.onMessage) {
      chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
        if (message.type === CONSTANTS.MESSAGES.SUBMISSION_ACCEPTED && message.payload) {
          if (this.ngZone) {
            // Use NgZone to ensure Angular detects the change if this runs outside Angular zone
            this.ngZone.run(() => {
              this.handleNewSubmission(message.payload as LeetCodeSubmission);
            });
          } else {
            this.handleNewSubmission(message.payload as LeetCodeSubmission);
          }
        }
      });
    }
  }

  private handleNewSubmission(submission: LeetCodeSubmission): void {
    const current = this.recentSubmissionsSubject.value;
    
    // Check if we already have this submission (deduplication)
    const exists = current.some(s => s.submissionId === submission.submissionId);
    if (!exists) {
      // Add to beginning of array, keep max 50 recent submissions
      const updated = [submission, ...current].slice(0, 50);
      
      this.recentSubmissionsSubject.next(updated);
      
      // Persist
      this.storageService.set(CONSTANTS.STORAGE_KEYS.RECENT_SUBMISSIONS, updated)
        .subscribe();
    }
  }

  public getRecentSubmissions(): Observable<LeetCodeSubmission[]> {
    return this.recentSubmissions$;
  }

  public fetchLeetCodeStats(): Observable<{ streak: number; heatmap: Record<string, number> }> {
    // 1. Fetch username using globalData query
    const globalDataQuery = {
      query: `
        query globalData {
          userStatus {
            username
            isSignedIn
          }
        }
      `
    };

    return from(
      fetch(`${CONSTANTS.LEETCODE_BASE_URL}/graphql`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
        body: JSON.stringify(globalDataQuery)
      }).then(res => res.json())
    ).pipe(
      switchMap(globalData => {
        const userStatus = globalData?.data?.userStatus;
        if (!userStatus || !userStatus.isSignedIn || !userStatus.username) {
          return throwError(() => new Error('Not logged into LeetCode'));
        }

        const username = userStatus.username;

        // 2. Fetch user profile calendar using the username
        const calendarQuery = {
          query: `
            query userProfileCalendar($username: String!, $year: Int) {
              matchedUser(username: $username) {
                userCalendar(year: $year) {
                  streak
                  submissionCalendar
                }
              }
            }
          `,
          variables: {
            username: username
          }
        };

        return from(
          fetch(`${CONSTANTS.LEETCODE_BASE_URL}/graphql`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Accept': 'application/json',
            },
            body: JSON.stringify(calendarQuery)
          }).then(res => res.json())
        ).pipe(
          map(calendarData => {
            const calendar = calendarData?.data?.matchedUser?.userCalendar;
            if (!calendar) {
              return { streak: 0, heatmap: {} };
            }

            // submissionCalendar is a JSON string: "{\"1672531200\": 2, ...}"
            let heatmap: Record<string, number> = {};
            try {
              if (calendar.submissionCalendar) {
                const parsed = JSON.parse(calendar.submissionCalendar);
                // Convert UNIX timestamps (seconds) to YYYY-MM-DD keys for our heatmap component
                Object.keys(parsed).forEach(timestampStr => {
                  const date = new Date(parseInt(timestampStr, 10) * 1000);
                  const year = date.getFullYear();
                  const month = String(date.getMonth() + 1).padStart(2, '0');
                  const day = String(date.getDate()).padStart(2, '0');
                  const dateKey = `${year}-${month}-${day}`;
                  heatmap[dateKey] = parsed[timestampStr];
                });
              }
            } catch (e) {
              console.error('Error parsing submissionCalendar', e);
            }

            return {
              streak: calendar.streak || 0,
              heatmap: heatmap
            };
          })
        );
      }),
      catchError(err => {
        console.error('Failed to fetch LeetCode true stats', err);
        return throwError(() => err);
      })
    );
  }
}
