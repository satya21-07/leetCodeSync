/**
 * LeetCode Sync — Content Script
 */

interface SubmissionPayload {
  problemTitle: string;
  problemSlug: string;
  difficulty: string;
  language: string;
  runtime: string;
  memory: string;
  code: string;
  timestamp: number;
  url: string;
  submissionId: string;
}

// ============================================================================
// Injection
// ============================================================================

function injectScript(): void {
  try {
    const script = document.createElement('script');
    script.src = chrome.runtime.getURL('inject.js');
    script.onload = function() {
      (this as HTMLScriptElement).remove();
    };
    (document.head || document.documentElement).appendChild(script);
    console.log('[LeetCode Sync] Injected interceptor script.');
  } catch (e) {
    console.error('[LeetCode Sync] Failed to inject script:', e);
  }
}

// ============================================================================
// DOM Scraping Utilities
// ============================================================================

function getProblemSlug(): string {
  const match = window.location.pathname.match(/\/problems\/([^/]+)/);
  return match ? match[1] : '';
}

function getProblemTitle(): string {
  // Title is usually in an h1 or div with text-title-dark
  const titleEl = document.querySelector('a[href^="/problems/"]')?.textContent;
  if (titleEl && titleEl.includes('.')) {
    return titleEl.split('.').slice(1).join('.').trim();
  }
  
  const h1 = document.querySelector('h1');
  if (h1 && h1.textContent) return h1.textContent;

  const urlSlug = getProblemSlug();
  return urlSlug.split('-').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');
}

function getDifficulty(): string {
  // Difficulty is typically in a colored badge
  const bgClasses = ['bg-olive', 'bg-yellow', 'bg-pink', 'text-difficulty-easy', 'text-difficulty-medium', 'text-difficulty-hard'];
  
  for (const cls of bgClasses) {
    const el = document.querySelector(`.${cls}, [class*="${cls}"]`);
    if (el && el.textContent) {
      const text = el.textContent.trim();
      if (['Easy', 'Medium', 'Hard'].includes(text)) {
        return text;
      }
    }
  }
  
  return 'Medium'; // Default fallback if DOM extraction fails
}

// ============================================================================
// Event Listeners & Polling
// ============================================================================

window.addEventListener('message', (event) => {
  // We only accept messages from ourselves
  if (event.source !== window || !event.data) return;

  if (event.data.type === 'LEETCODE_SUBMISSION_INTERCEPTED') {
    const data = event.data.data;
    
    // Combine intercepted API data with DOM scraped metadata
    const submission: SubmissionPayload = {
      problemTitle: getProblemTitle(),
      problemSlug: getProblemSlug(),
      difficulty: getDifficulty(),
      language: data.language,
      runtime: data.runtime,
      memory: data.memory,
      code: data.code,
      timestamp: data.timestamp || Date.now(),
      url: window.location.href,
      submissionId: data.submissionId
    };

    console.log('[LeetCode Sync] Interceptor captured submission:', submission.submissionId);
    notifyBackground(submission);
  }
});

let isPolling = false;
const syncedSubmissionIds = new Set<string>();

async function startPolling() {
  if (isPolling) return;
  
  const problemSlug = getProblemSlug();
  if (!problemSlug) return;
  
  isPolling = true;
  let attempts = 0;
  const maxAttempts = 15; // 30 seconds

  console.log('[LeetCode Sync] Started polling for submission results...');
  try {
    chrome.runtime.sendMessage({ type: 'SHOW_NOTIFICATION', payload: { title: 'LeetCode Sync', message: 'Started polling for submission result...' } });
  } catch (e) {}

  const interval = setInterval(async () => {
    attempts++;
    if (attempts > maxAttempts) {
      clearInterval(interval);
      isPolling = false;
      return;
    }

    try {
      const listRes = await fetch('https://leetcode.com/graphql/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: `query submissionList($offset: Int!, $limit: Int!, $questionSlug: String!) {
            submissionList(offset: $offset, limit: $limit, questionSlug: $questionSlug) {
              submissions {
                id
                statusDisplay
                lang
                runtime
                memory
                timestamp
              }
            }
          }`,
          variables: { offset: 0, limit: 1, questionSlug: problemSlug }
        })
      });
      
      const listData = await listRes.json();
      const submissions = listData?.data?.submissionList?.submissions;
      
      if (submissions && submissions.length > 0) {
        const latest = submissions[0];
        
        // Check if it's accepted, recent (within 2 mins), and not synced
        const isAccepted = latest.statusDisplay === 'Accepted';
        const isRecent = (Date.now() / 1000) - parseInt(latest.timestamp) < 120;
        
        if (isAccepted && isRecent && !syncedSubmissionIds.has(latest.id)) {
          clearInterval(interval);
          isPolling = false;
          syncedSubmissionIds.add(latest.id);
          
          // Fetch details to get code
          const detailsRes = await fetch('https://leetcode.com/graphql/', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              query: `query submissionDetails($submissionId: Int!) {
                submissionDetails(submissionId: $submissionId) {
                  code
                  runtimeDisplay
                  memoryDisplay
                }
              }`,
              variables: { submissionId: parseInt(latest.id) }
            })
          });
          const detailsData = await detailsRes.json();
          const details = detailsData?.data?.submissionDetails;

          // Fetch exact difficulty via GraphQL to avoid DOM parsing errors
          let difficulty = getDifficulty();
          try {
            const diffRes = await fetch('https://leetcode.com/graphql/', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                query: `query questionTitle($titleSlug: String!) {
                  question(titleSlug: $titleSlug) {
                    difficulty
                  }
                }`,
                variables: { titleSlug: problemSlug }
              })
            });
            const diffData = await diffRes.json();
            if (diffData?.data?.question?.difficulty) {
              difficulty = diffData.data.question.difficulty;
            }
          } catch (e) {
            console.error('[LeetCode Sync] Error fetching difficulty', e);
          }
          
          if (details && details.code) {
            const submissionPayload: SubmissionPayload = {
              problemTitle: getProblemTitle(),
              problemSlug: problemSlug,
              difficulty: difficulty,
              language: latest.lang,
              runtime: details.runtimeDisplay || latest.runtime,
              memory: details.memoryDisplay || latest.memory,
              code: details.code,
              timestamp: parseInt(latest.timestamp) * 1000,
              url: window.location.href,
              submissionId: latest.id
            };
            
            console.log('[LeetCode Sync] Poller captured submission:', submissionPayload.submissionId);
            notifyBackground(submissionPayload);
          }
        } else if (latest.statusDisplay && ['Wrong Answer', 'Compile Error', 'Time Limit Exceeded', 'Runtime Error', 'Memory Limit Exceeded', 'Output Limit Exceeded'].includes(latest.statusDisplay)) {
          // Finished judging but not Accepted, stop polling if it's recent
          if (isRecent) {
             clearInterval(interval);
             isPolling = false;
             try {
               chrome.runtime.sendMessage({ type: 'SHOW_NOTIFICATION', payload: { title: 'LeetCode Sync', message: `Polling stopped: ${latest.statusDisplay}` } });
             } catch (e) {}
          }
        }
      }
    } catch (e) {
      console.error('[LeetCode Sync] Polling error:', e);
    }
  }, 2000);
}

// Detect submit via click
document.addEventListener('click', (e) => {
  const target = e.target as HTMLElement;
  if (target.closest('[data-e2e-locator="console-submit-button"]') || 
      target.closest('[data-cy="submit-code-btn"]') ||
      (target.innerText && target.innerText.toLowerCase().includes('submit'))) {
    startPolling();
  }
}, true); // Use capturing phase to ensure LeetCode doesn't stopPropagation

// Detect submit via keyboard shortcut
document.addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
    startPolling();
  }
}, true); // Use capturing phase

function notifyBackground(submission: SubmissionPayload): void {
  chrome.runtime.sendMessage(
    {
      type: 'SUBMISSION_ACCEPTED',
      payload: submission,
    },
    (response) => {
      if (chrome.runtime.lastError) {
        console.error('[LeetCode Sync] Error sending message to background:', chrome.runtime.lastError.message);
      } else {
        console.log('[LeetCode Sync] Background acknowledged submission');
      }
    }
  );
}

// Initialize
injectScript();
