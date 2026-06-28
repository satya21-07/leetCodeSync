import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable, from, map, switchMap, tap, catchError, of, throwError, timer, takeWhile, Subscription, filter } from 'rxjs';
import { StorageService } from './storage.service';
import { CONSTANTS } from '../utils/constants';
import { GitHubUser } from '../models/github-user.model';

export interface DeviceCodeResponse {
  device_code: string;
  user_code: string;
  verification_uri: string;
  expires_in: number;
  interval: number;
}

@Injectable({
  providedIn: 'root'
})
export class GitHubAuthService {
  private isAuthenticatedSubject = new BehaviorSubject<boolean>(false);
  public isAuthenticated$ = this.isAuthenticatedSubject.asObservable();

  private currentUserSubject = new BehaviorSubject<GitHubUser | null>(null);
  public currentUser$ = this.currentUserSubject.asObservable();

  private accessTokenSubject = new BehaviorSubject<string | null>(null);
  public accessToken$ = this.accessTokenSubject.asObservable();

  private pollingSubscription: Subscription | null = null;

  constructor(private storageService: StorageService) {
    this.checkInitialState();
  }

  private checkInitialState(): void {
    this.storageService.get<string>(CONSTANTS.STORAGE_KEYS.GITHUB_TOKEN).subscribe(token => {
      if (token) {
        this.accessTokenSubject.next(token);
        this.isAuthenticatedSubject.next(true);
        this.storageService.get<GitHubUser>(CONSTANTS.STORAGE_KEYS.GITHUB_USER).subscribe(user => {
          if (user) {
            this.currentUserSubject.next(user);
          } else {
            // Fetch user if not in storage
            this.fetchGitHubUser(token).subscribe();
          }
        });
      }
    });
  }

  public requestDeviceCode(): Observable<DeviceCodeResponse> {
    const clientId = CONSTANTS.GITHUB_OAUTH_CLIENT_ID;
    
    return from(
      fetch('https://github.com/login/device/code', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify({
          client_id: clientId,
          scope: 'repo'
        })
      }).then(res => res.json())
    ).pipe(
      map(data => {
        if (data.error) {
          throw new Error(data.error_description || data.error);
        }
        return data as DeviceCodeResponse;
      })
    );
  }

  public pollForAccessToken(deviceCode: string, intervalSeconds: number, expiresInSeconds: number): Observable<string> {
    const clientId = CONSTANTS.GITHUB_OAUTH_CLIENT_ID;
    const expiresAt = Date.now() + (expiresInSeconds * 1000);

    return new Observable<string>(observer => {
      this.pollingSubscription = timer(0, intervalSeconds * 1000).pipe(
        takeWhile(() => Date.now() < expiresAt)
      ).subscribe(async () => {
        try {
          const res = await fetch('https://github.com/login/oauth/access_token', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Accept': 'application/json'
            },
            body: JSON.stringify({
              client_id: clientId,
              device_code: deviceCode,
              grant_type: 'urn:ietf:params:oauth:grant-type:device_code'
            })
          });
          const data = await res.json();

          if (data.access_token) {
            observer.next(data.access_token);
            observer.complete();
            if (this.pollingSubscription) {
              this.pollingSubscription.unsubscribe();
            }
          } else if (data.error === 'authorization_pending') {
            // Still waiting, do nothing
          } else if (data.error === 'slow_down') {
            // Should theoretically slow down, but simple interval is usually fine for short flows
          } else if (data.error === 'expired_token') {
            observer.error(new Error('Device code expired. Please try again.'));
            if (this.pollingSubscription) this.pollingSubscription.unsubscribe();
          } else if (data.error === 'access_denied') {
            observer.error(new Error('Access denied by user.'));
            if (this.pollingSubscription) this.pollingSubscription.unsubscribe();
          } else {
            observer.error(new Error(data.error_description || 'Unknown error'));
            if (this.pollingSubscription) this.pollingSubscription.unsubscribe();
          }
        } catch (err) {
          observer.error(err);
          if (this.pollingSubscription) this.pollingSubscription.unsubscribe();
        }
      });

      return () => {
        if (this.pollingSubscription) {
          this.pollingSubscription.unsubscribe();
        }
      };
    }).pipe(
      switchMap(token => {
        return this.storageService.set(CONSTANTS.STORAGE_KEYS.GITHUB_TOKEN, token).pipe(
          tap(() => {
            this.accessTokenSubject.next(token);
            this.isAuthenticatedSubject.next(true);
          }),
          map(() => token)
        );
      }),
      switchMap(token => this.fetchGitHubUser(token).pipe(map(() => token)))
    );
  }

  public cancelPolling(): void {
    if (this.pollingSubscription) {
      this.pollingSubscription.unsubscribe();
      this.pollingSubscription = null;
    }
  }

  private fetchGitHubUser(token: string): Observable<GitHubUser> {
    return from(
      fetch(`${CONSTANTS.GITHUB_API_BASE_URL}/user`, {
        headers: {
          'Authorization': `token ${token}`,
          'Accept': 'application/vnd.github.v3+json'
        }
      }).then(res => {
        if (!res.ok) throw new Error(`GitHub API error: ${res.statusText}`);
        return res.json();
      })
    ).pipe(
      tap((user: GitHubUser) => {
        this.currentUserSubject.next(user);
        this.storageService.set(CONSTANTS.STORAGE_KEYS.GITHUB_USER, user).subscribe();
      })
    );
  }

  public logout(): Observable<void> {
    this.cancelPolling();
    return this.storageService.remove(CONSTANTS.STORAGE_KEYS.GITHUB_TOKEN).pipe(
      switchMap(() => this.storageService.remove(CONSTANTS.STORAGE_KEYS.GITHUB_USER)),
      tap(() => {
        this.accessTokenSubject.next(null);
        this.currentUserSubject.next(null);
        this.isAuthenticatedSubject.next(false);
      })
    );
  }

  public getToken(): Observable<string | null> {
    return this.accessTokenSubject.pipe(
      // Ensure we always have the latest value, but wait for it to be initialized if need be
      // Or just return from storage directly for reliability in short-lived processes (like background script)
      switchMap(token => {
        if (token) return of(token);
        return this.storageService.get<string>(CONSTANTS.STORAGE_KEYS.GITHUB_TOKEN);
      })
    );
  }
}
