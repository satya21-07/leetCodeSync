import { Injectable } from '@angular/core';
import { Observable, from, switchMap, map, throwError, of } from 'rxjs';
import { GitHubRepo } from '../models/repo.model';
import { GitHubAuthService } from './github-auth.service';
import { CONSTANTS } from '../utils/constants';

@Injectable({
  providedIn: 'root'
})
export class GitHubService {

  constructor(private authService: GitHubAuthService) {}

  private getHeaders(token: string): HeadersInit {
    return {
      'Authorization': `token ${token}`,
      'Accept': 'application/vnd.github.v3+json',
      'Content-Type': 'application/json'
    };
  }

  public listRepos(): Observable<GitHubRepo[]> {
    return this.authService.getToken().pipe(
      switchMap(token => {
        if (!token) return throwError(() => new Error('Not authenticated'));
        return from(
          fetch(`${CONSTANTS.GITHUB_API_BASE_URL}/user/repos?per_page=100&sort=updated`, {
            headers: this.getHeaders(token)
          }).then(res => res.json())
        );
      })
    );
  }

  public createRepo(name: string, description: string = 'LeetCode solutions auto-synced by LeetCode Sync extension', isPrivate: boolean = true): Observable<GitHubRepo> {
    return this.authService.getToken().pipe(
      switchMap(token => {
        if (!token) return throwError(() => new Error('Not authenticated'));
        return from(
          fetch(`${CONSTANTS.GITHUB_API_BASE_URL}/user/repos`, {
            method: 'POST',
            headers: this.getHeaders(token),
            body: JSON.stringify({
              name,
              description,
              private: isPrivate,
              auto_init: true
            })
          }).then(res => {
            if (!res.ok) throw new Error(`Failed to create repo: ${res.statusText}`);
            return res.json();
          })
        );
      })
    );
  }

  public getOrCreateRepo(name: string): Observable<GitHubRepo> {
    return this.authService.getToken().pipe(
      switchMap(token => {
        if (!token) return throwError(() => new Error('Not authenticated'));
        
        // First get the user to get login name
        return from(fetch(`${CONSTANTS.GITHUB_API_BASE_URL}/user`, { headers: this.getHeaders(token) }).then(res => res.json())).pipe(
          switchMap(user => {
            const owner = user.login;
            return from(fetch(`${CONSTANTS.GITHUB_API_BASE_URL}/repos/${owner}/${name}`, { headers: this.getHeaders(token) })).pipe(
              switchMap(res => {
                if (res.ok) return from(res.json()); // Repo exists
                if (res.status === 404) {
                  // Repo doesn't exist, create it
                  return this.createRepo(name);
                }
                return throwError(() => new Error(`Error checking repo: ${res.statusText}`));
              })
            );
          })
        );
      })
    );
  }

  public getFileContent(owner: string, repo: string, path: string): Observable<{sha: string, content: string} | null> {
    return this.authService.getToken().pipe(
      switchMap(token => {
        if (!token) return throwError(() => new Error('Not authenticated'));
        
        return from(
          fetch(`${CONSTANTS.GITHUB_API_BASE_URL}/repos/${owner}/${repo}/contents/${path}`, {
            headers: this.getHeaders(token)
          })
        ).pipe(
          switchMap(res => {
            if (res.status === 404) return of(null);
            if (!res.ok) return throwError(() => new Error(`Error fetching file: ${res.statusText}`));
            return from(res.json()).pipe(
              map(data => ({
                sha: data.sha,
                content: decodeURIComponent(escape(atob(data.content)))
              }))
            );
          })
        );
      })
    );
  }

  public createOrUpdateFile(owner: string, repo: string, path: string, content: string, message: string, sha?: string): Observable<void> {
    return this.authService.getToken().pipe(
      switchMap(token => {
        if (!token) return throwError(() => new Error('Not authenticated'));
        
        // Robust base64 encoding that works with emojis and UTF-8 characters
        const bytes = new TextEncoder().encode(content);
        let binary = '';
        for (let i = 0; i < bytes.byteLength; i++) {
            binary += String.fromCharCode(bytes[i]);
        }
        const encodedContent = btoa(binary);

        const body: any = { message, content: encodedContent };
        if (sha) body.sha = sha;

        return from(
          fetch(`${CONSTANTS.GITHUB_API_BASE_URL}/repos/${owner}/${repo}/contents/${path}`, {
            method: 'PUT',
            headers: this.getHeaders(token),
            body: JSON.stringify(body)
          }).then(async res => {
            if (!res.ok) {
              const errBody = await res.text();
              throw new Error(`Failed to commit file: ${res.statusText} - ${errBody}`);
            }
          })
        );
      })
    );
  }
}
