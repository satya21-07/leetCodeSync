import { Component, OnInit, OnDestroy, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { GitHubAuthService, DeviceCodeResponse } from '../../services/github-auth.service';
import { GitHubUser } from '../../models/github-user.model';
import { StorageService } from '../../services/storage.service';
import { CONSTANTS } from '../../utils/constants';
import { Subscription } from 'rxjs';

@Component({
  selector: 'app-github-auth',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './github-auth.component.html',
  styleUrls: ['./github-auth.component.css']
})
export class GitHubAuthComponent implements OnInit, OnDestroy {
  user: GitHubUser | null = null;
  repoName: string = '';
  
  isLoading = false;
  isPolling = false;
  deviceCodeInfo: DeviceCodeResponse | null = null;
  error: string | null = null;

  private userSub!: Subscription;

  constructor(
    private authService: GitHubAuthService,
    private storageService: StorageService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.userSub = this.authService.currentUser$.subscribe(user => {
      this.user = user;
      if (user) {
        this.deviceCodeInfo = null;
        this.isPolling = false;
        this.error = null;
      }
      this.cdr.detectChanges();
    });

    this.storageService.watch<string>(CONSTANTS.STORAGE_KEYS.REPO_NAME).subscribe(name => {
      if (name) this.repoName = name;
    });
    this.storageService.get<string>(CONSTANTS.STORAGE_KEYS.REPO_NAME).subscribe(name => {
      if (name) this.repoName = name;
    });

    // Check for pending device flow
    this.storageService.get<DeviceCodeResponse & { timestamp: number }>('githubDeviceFlow').subscribe(info => {
      if (info && !this.user) {
        const expiresAt = info.timestamp + (info.expires_in * 1000);
        if (Date.now() < expiresAt) {
          this.deviceCodeInfo = info;
          this.cdr.detectChanges();
          this.startPolling(info);
        } else {
          this.storageService.remove('githubDeviceFlow').subscribe();
        }
      }
    });
  }

  ngOnDestroy(): void {
    if (this.userSub) {
      this.userSub.unsubscribe();
    }
  }

  startDeviceFlow(): void {
    this.isLoading = true;
    this.error = null;
    
    this.authService.requestDeviceCode().subscribe({
      next: (res) => {
        this.deviceCodeInfo = res;
        this.isLoading = false;
        
        // Save state to resume if popup closes
        this.storageService.set('githubDeviceFlow', { ...res, timestamp: Date.now() }).subscribe();
        
        this.cdr.detectChanges();
        this.startPolling(res);
      },
      error: (err) => {
        this.error = 'Failed to start authentication: ' + err.message;
        this.isLoading = false;
        this.cdr.detectChanges();
      }
    });
  }

  private startPolling(res: DeviceCodeResponse): void {
    this.isPolling = true;
    this.authService.pollForAccessToken(res.device_code, res.interval, res.expires_in).subscribe({
      next: () => {
        this.isPolling = false;
        this.deviceCodeInfo = null;
        this.storageService.remove('githubDeviceFlow').subscribe();
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.error = err.message;
        this.isPolling = false;
        this.deviceCodeInfo = null;
        this.cdr.detectChanges();
      }
    });
  }

  openGitHub(): void {
    if (this.deviceCodeInfo) {
      // Open GitHub in a new tab
      window.open(this.deviceCodeInfo.verification_uri, '_blank');
    }
  }

  cancelAuth(): void {
    this.authService.cancelPolling();
    this.deviceCodeInfo = null;
    this.isPolling = false;
    this.error = null;
    this.storageService.remove('githubDeviceFlow').subscribe();
  }

  disconnect(): void {
    this.authService.logout().subscribe();
  }
}
