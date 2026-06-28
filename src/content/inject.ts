/**
 * LeetCode Sync — Injected Script
 *
 * This script is injected directly into the LeetCode page's context.
 * It intercepts XMLHttpRequest and fetch to monitor GraphQL responses
 * and capture successful submission details since content scripts
 * cannot read response bodies of page requests.
 */

(function () {
  const pendingSubmissions = new Map<string, { code: string; language: string }>();

  // ============================================================================
  // Intercept Fetch (Newer UI)
  // ============================================================================
  const originalFetch = window.fetch;
  window.fetch = async function (...args) {
    const url = typeof args[0] === 'string' ? args[0] : (args[0] as any)?.url || '';
    
    // 1. Capture code from REST submit
    if (url.includes('/submit/')) {
      try {
        const options = args[1];
        if (options && options.body && typeof options.body === 'string') {
          const body = JSON.parse(options.body);
          if (body.typed_code) {
            const response = await originalFetch.apply(this, args);
            const clonedRes = response.clone();
            clonedRes.json().then(resData => {
              if (resData.submission_id) {
                pendingSubmissions.set(resData.submission_id.toString(), {
                  code: body.typed_code,
                  language: body.lang
                });
              }
            }).catch(() => {});
            return response;
          }
        }
      } catch (e) {}
    }

    // 2. Intercept GraphQL (submissionDetails and submitCode)
    if (url.includes('/graphql')) {
      const options = args[1];
      
      // Capture code from submitCode mutation
      if (options && options.body && typeof options.body === 'string') {
        try {
          const reqBody = JSON.parse(options.body);
          if (reqBody.operationName === 'submitCode' && reqBody.variables?.typedCode) {
            const response = await originalFetch.apply(this, args);
            const clonedRes = response.clone();
            clonedRes.json().then(resData => {
              if (resData?.data?.submitCode?.submissionId) {
                pendingSubmissions.set(resData.data.submitCode.submissionId.toString(), {
                  code: reqBody.variables.typedCode,
                  language: reqBody.variables.lang
                });
              }
            }).catch(() => {});
            return response;
          }
        } catch(e) {}
      }

      // Capture result from submissionDetails query
      const response = await originalFetch.apply(this, args);
      try {
        const clonedRes = response.clone();
        clonedRes.json().then(body => {
          if (body?.data?.submissionDetails) {
            const details = body.data.submissionDetails;
            const isAccepted = details.statusDisplay === 'Accepted' || details.statusCode === 10;
            if (isAccepted) {
              const subId = details.id?.toString();
              const pending = subId ? pendingSubmissions.get(subId) : null;
              
              postSubmission({
                submissionId: subId || Date.now().toString(),
                runtime: details.runtimeDisplay || 'N/A',
                memory: details.memoryDisplay || 'N/A',
                code: details.code || pending?.code || '',
                language: details.lang?.name || details.lang || pending?.language || 'Unknown',
              });
              
              if (subId) pendingSubmissions.delete(subId);
            }
          }
        }).catch(() => {});
      } catch (e) {}
      return response;
    }

    // 3. Intercept fetch to /check/ (Polling for result)
    const checkMatch = url.match(/submissions\/detail\/(\d+)\/check/);
    if (checkMatch) {
      const response = await originalFetch.apply(this, args);
      try {
        const clonedRes = response.clone();
        clonedRes.json().then(resJson => {
          if (resJson.state === 'SUCCESS' && (resJson.status_msg === 'Accepted' || resJson.status_code === 10)) {
            const subId = checkMatch[1];
            const pending = pendingSubmissions.get(subId);
            if (pending) {
              postSubmission({
                submissionId: subId,
                runtime: resJson.status_runtime || 'N/A',
                memory: resJson.memory ? resJson.memory + ' MB' : 'N/A',
                code: pending.code,
                language: pending.language
              });
              pendingSubmissions.delete(subId); // cleanup
            }
          }
        }).catch(() => {});
      } catch(e) {}
      return response;
    }

    return originalFetch.apply(this, args);
  };

  // ============================================================================
  // Intercept XHR (Classic UI & Polling)
  // ============================================================================
  const originalXHR = window.XMLHttpRequest;
  window.XMLHttpRequest = function () {
    const xhr = new originalXHR();
    let requestUrl = '';
    let requestBody = '';

    const originalOpen = xhr.open;
    xhr.open = function (...args: any[]) {
      requestUrl = args[1] || '';
      return originalOpen.apply(this, args as any);
    };

    const originalSend = xhr.send;
    xhr.send = function (body) {
      if (body && typeof body === 'string') {
        requestBody = body;
      }
      return originalSend.apply(this, arguments as any);
    };

    xhr.addEventListener('load', function () {
      try {
        // 1. Intercept POST to /submit/
        if (requestUrl.includes('/submit/') && xhr.responseText) {
          const bodyJson = JSON.parse(requestBody);
          const resJson = JSON.parse(xhr.responseText);
          if (bodyJson.typed_code && resJson.submission_id) {
            pendingSubmissions.set(resJson.submission_id.toString(), {
              code: bodyJson.typed_code,
              language: bodyJson.lang
            });
          }
        }

        // 2. Intercept GET to /check/ (Polling for result)
        const checkMatch = requestUrl.match(/submissions\/detail\/(\d+)\/check/);
        if (checkMatch && xhr.responseText) {
          const subId = checkMatch[1];
          const resJson = JSON.parse(xhr.responseText);
          
          if (resJson.state === 'SUCCESS' && (resJson.status_msg === 'Accepted' || resJson.status_code === 10)) {
            const pending = pendingSubmissions.get(subId);
            if (pending) {
              postSubmission({
                submissionId: subId,
                runtime: resJson.status_runtime || 'N/A',
                memory: resJson.memory ? resJson.memory + ' MB' : 'N/A',
                code: pending.code,
                language: pending.language
              });
              pendingSubmissions.delete(subId); // cleanup
            }
          }
        }
      } catch (e) {}
    });

    return xhr;
  } as any;

  // ============================================================================
  // Helper
  // ============================================================================
  function postSubmission(data: any) {
    window.postMessage({
      type: 'LEETCODE_SUBMISSION_INTERCEPTED',
      data: {
        ...data,
        timestamp: Date.now()
      }
    }, '*');
  }

  console.log('[LeetCode Sync] Full XHR/Fetch Interceptor active.');
})();
