export const CONSTANTS = {
  GITHUB_OAUTH_CLIENT_ID: 'Ov23li4xZ3W3T3IFXusQ', // TODO: User needs to update this
  GITHUB_API_BASE_URL: 'https://api.github.com',
  LEETCODE_BASE_URL: 'https://leetcode.com',

  // Storage Keys
  STORAGE_KEYS: {
    AUTO_SYNC: 'autoSync',
    DARK_MODE: 'darkMode',
    NOTIFICATIONS: 'notifications',
    REPO_NAME: 'repoName',
    GITHUB_TOKEN: 'githubToken',
    GITHUB_USER: 'githubUser',
    STATS: 'syncStats',
    RECENT_SUBMISSIONS: 'recentSubmissions',
  },

  // Message Types
  MESSAGES: {
    SUBMISSION_ACCEPTED: 'SUBMISSION_ACCEPTED',
    GET_STATUS: 'GET_STATUS',
    TOGGLE_AUTO_SYNC: 'TOGGLE_AUTO_SYNC',
    MANUAL_SYNC: 'MANUAL_SYNC',
    GET_STATS: 'GET_STATS',
    SETTINGS_UPDATED: 'SETTINGS_UPDATED',
  },
};
