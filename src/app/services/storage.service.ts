import { Injectable } from '@angular/core';
import { Observable, Observer, Subject, filter, map } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class StorageService {
  private storageChanges$ = new Subject<{ [key: string]: chrome.storage.StorageChange }>();

  constructor() {
    this.initStorageListener();
  }
// Initializes a listener for chrome.storage.onChanged events
// and emits them through the storageChanges$ Subject.
  private initStorageListener(): void {
    if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.onChanged) {
      chrome.storage.onChanged.addListener((changes, areaName) => {
        if (areaName === 'local') {
          this.storageChanges$.next(changes);
        }
      });
    }
  }
  // Retrieves a value from chrome.storage.local by key.
  get<T>(key: string): Observable<T | null> {
    return new Observable((observer: Observer<T | null>) => {
      if (typeof chrome === 'undefined' || !chrome.storage) {
        observer.error(new Error('Chrome storage API not available'));
        return;
      }

      chrome.storage.local.get([key], (result) => {
        if (chrome.runtime.lastError) {
          observer.error(new Error(chrome.runtime.lastError.message));
        } else {
          observer.next(result[key] !== undefined ? (result[key] as T) : null);
          observer.complete();
        }
      });
    });
  }
  // Stores a key-value pair in chrome.storage.local.
  set<T>(key: string, value: T): Observable<void> {
    return new Observable((observer: Observer<void>) => {
      if (typeof chrome === 'undefined' || !chrome.storage) {
        observer.error(new Error('Chrome storage API not available'));
        return;
      }

      chrome.storage.local.set({ [key]: value }, () => {
        if (chrome.runtime.lastError) {
          observer.error(new Error(chrome.runtime.lastError.message));
        } else {
          observer.next();
          observer.complete();
        }
      });
    });
  }
  // Removes a specific key from chrome.storage.local.
  remove(key: string): Observable<void> {
    return new Observable((observer: Observer<void>) => {
      if (typeof chrome === 'undefined' || !chrome.storage) {
        observer.error(new Error('Chrome storage API not available'));
        return;
      }

      chrome.storage.local.remove(key, () => {
        if (chrome.runtime.lastError) {
          observer.error(new Error(chrome.runtime.lastError.message));
        } else {
          observer.next();
          observer.complete();
        }
      });
    });
  }
// Clears all key-value pairs from chrome.storage.local.
  clear(): Observable<void> {
    return new Observable((observer: Observer<void>) => {
      if (typeof chrome === 'undefined' || !chrome.storage) {
        observer.error(new Error('Chrome storage API not available'));
        return;
      }

      chrome.storage.local.clear(() => {
        if (chrome.runtime.lastError) {
          observer.error(new Error(chrome.runtime.lastError.message));
        } else {
          observer.next();
          observer.complete();
        }
      });
    });
  }
// Returns an Observable that emits the latest value
// whenever the specified storage key changes.
  watch<T>(key: string): Observable<T> {
    return this.storageChanges$.pipe(
      filter(changes => Object.prototype.hasOwnProperty.call(changes, key)),
      map(changes => changes[key].newValue as T)
    );
  }
}
