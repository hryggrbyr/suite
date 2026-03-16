# Suite Apps - Helper Modules Documentation

This directory contains reusable helper modules for the Suite Apps project. These modules provide authentication, data persistence, and sync functionality that can be used across all four apps (Notes, To-Do, Media Tracker, Habit Tracker).

## Table of Contents

- [Modules](#modules)
- [Architecture](#architecture)
- [Usage](#usage)
- [API Reference](#api-reference)
- [Examples](#examples)
- [Best Practices](#best-practices)

## Modules

### 1. Auth Module (`auth.js`)

Handles GitHub Personal Access Token (PAT) authentication.

**Features:**
- Token validation with GitHub API
- Session storage for token persistence
- Event-driven authentication state
- Logout functionality

**Key Functions:**
- `init()` - Initialize authentication, check for existing token
- `authenticate(token)` - Authenticate with a new token
- `logout()` - Clear token and state
- `isAuthenticated()` - Check if user is authenticated
- `getCurrentUser()` - Get current user data
- `on(event, callback)` - Listen for auth events

### 2. GitHubAPI Module (`github-api.js`)

Low-level GitHub API interactions.

**Features:**
- Generic request handler with auth
- Git operations (blobs, trees, commits)
- File operations (get, delete)
- Repository information

**Key Functions:**
- `githubRequest(endpoint, method, body)` - Generic API request
- `getBranchRef(owner, repo, branch)` - Get branch reference
- `createBlob(owner, repo, content)` - Create a blob
- `createTree(owner, repo, baseTreeSha, treeItems)` - Create a tree
- `createCommit(owner, repo, message, treeSha, parentCommitSha)` - Create a commit
- `updateRef(owner, repo, branch, sha)` - Update branch reference
- `getFile(owner, repo, path, branch)` - Get file content
- `fileExists(owner, repo, path, branch)` - Check if file exists

### 3. GitDataService Module (`data-service.js`)

High-level data persistence operations.

**Features:**
- Push multiple files atomically
- JSON and Markdown file support
- File operations with Git history
- Repository listing

**Key Functions:**
- `init(options)` - Initialize with repository config
- `pushFiles(message, files)` - Push multiple files
- `pushFile(path, content, message)` - Push single file
- `updateJsonFile(path, data, message)` - Update JSON file
- `updateMarkdownFile(path, content, frontmatter, message)` - Update Markdown file
- `deleteFile(path, message)` - Delete a file
- `getFile(path, branch)` - Get file content
- `getJsonFile(path, branch)` - Get and parse JSON file
- `getMarkdownFile(path, branch)` - Get Markdown with frontmatter
- `fileExists(path, branch)` - Check if file exists
- `listDirectory(path, branch)` - List files in directory

### 4. SyncObserver Module (`sync-observer.js`)

Polls for GitHub Actions workflow completion.

**Features:**
- Adaptive polling intervals
- Commit SHA tracking
- Timeout handling
- Progress events

**Key Functions:**
- `init(options)` - Initialize with repository config
- `poll(commitSha)` - Start polling for workflow
- `stop()` - Stop polling
- `isPolling()` - Check if currently polling
- `getAttempts()` - Get current attempt count
- `on(event, callback)` - Listen for progress events

### 5. SyncEngine Module (`sync-engine.js`)

Orchestrates the full sync flow.

**Features:**
- Debounced auto-sync
- Status management
- Service worker notifications
- Event-driven architecture

**Key Functions:**
- `init(options)` - Initialize with config
- `flush()` - Flush pending data and sync immediately
- `getStatus()` - Get current sync status
- `onStatusChange(callback)` - Listen for status changes
- `isSyncing()` - Check if currently syncing
- `getRemainingDebounceTime()` - Get remaining debounce time

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                         User Interaction                      │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                    App-Specific Code                         │
│  (Notes, To-Do, Media, Habits)                              │
│  - Dispatches data:changed events                           │
│  - Handles app-specific UI                                  │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                    SyncEngine                                │
│  - Manages debounce timers                                  │
│  - Orchestrates sync flow                                   │
│  - Updates status UI                                        │
└─────────────────────────────────────────────────────────────┘
         │                                    │
         ▼                                    ▼
┌────────────────────────────────┐  ┌─────────────────────────────┐
│       GitDataService           │  │      SyncObserver           │
│  - Pushes files to Git         │  │  - Polls for workflow       │
│  - Handles file operations     │  │  - Tracks build status      │
└────────────────────────────────┘  └─────────────────────────────┘
         │                                    │
         ▼                                    ▼
┌────────────────────────────────┐  ┌─────────────────────────────┐
│       GitHubAPI                │  │       Auth                  │
│  - Low-level API calls         │  │  - Token management         │
│  - Git operations              │  │  - User validation          │
└────────────────────────────────┘  └─────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                    GitHub API                                │
│              api.github.com                                  │
└─────────────────────────────────────────────────────────────┘
```

## Usage

### Basic Setup

```javascript
// In your main.js or app-specific JS

// 1. Initialize authentication
const isAuthenticated = await Auth.init();

if (!isAuthenticated) {
    // Show login form
    showLoginForm();
}

// 2. Initialize sync engine
SyncEngine.init({
    owner: 'your-username',
    repo: 'your-repo',
    branch: 'main',
    debounceMs: 30000,
    autoSync: true
});
```

### Saving Data

```javascript
// For JSON files (To-Do, Media, Habits)
window.addEventListener('todo:changed', (event) => {
    window.SuiteApps.dispatchDataChange({
        files: [{
            path: 'data/todos.json',
            content: JSON.stringify(event.detail.data, null, 2)
        }],
        message: 'Update tasks'
    });
});

// For Markdown files (Notes)
window.addEventListener('notes:changed', (event) => {
    window.SuiteApps.dispatchDataChange({
        files: [{
            path: `notes/${event.detail.id}.md`,
            content: event.detail.content
        }],
        message: `Update note: ${event.detail.title}`
    });
});
```

### Manual Sync

```javascript
// User clicks save button
document.getElementById('save-btn').addEventListener('click', () => {
    SyncEngine.flush(); // Immediately sync pending changes
});
```

### Listening to Sync Status

```javascript
// Update UI based on sync status
SyncEngine.onStatusChange((status) => {
    const { status: syncStatus, lastSyncTime } = status;

    switch (syncStatus) {
        case 'idle':
            showSavedIndicator();
            break;
        case 'pending':
            showUnsavedIndicator();
            break;
        case 'syncing':
            showSyncingIndicator();
            break;
        case 'building':
            showBuildingIndicator();
            break;
        case 'success':
            showSuccessIndicator();
            break;
        case 'error':
            showErrorIndicator();
            break;
    }
});
```

## API Reference

### Auth Module

| Method | Returns | Description |
|--------|---------|-------------|
| `init()` | `Promise<boolean>` | Initialize, returns true if authenticated |
| `authenticate(token)` | `Promise<object|null>` | Authenticate, returns user data or null |
| `logout()` | `void` | Clear token and state |
| `isAuthenticated()` | `boolean` | Check if authenticated |
| `getCurrentUser()` | `object|null` | Get current user data |
| `getToken()` | `string|null` | Get stored token |
| `clearToken()` | `void` | Clear stored token |
| `on(event, callback)` | `void` | Listen for auth events |
| `off(event, callback)` | `void` | Remove event listener |

**Auth Events:**
- `auth:authenticated` - User authenticated (detail: user object)
- `auth:unauthenticated` - User not authenticated
- `auth:loggedout` - User logged out
- `auth:error` - Error occurred (detail: error message)

### GitHubAPI Module

| Method | Returns | Description |
|--------|---------|-------------|
| `githubRequest(endpoint, method, body)` | `Promise<any>` | Generic API request |
| `getBranchRef(owner, repo, branch)` | `Promise<object>` | Get branch reference |
| `getCommit(owner, repo, commitSha)` | `Promise<object>` | Get commit object |
| `createBlob(owner, repo, content)` | `Promise<object>` | Create blob |
| `createTree(owner, repo, baseTreeSha, treeItems)` | `Promise<object>` | Create tree |
| `createCommit(owner, repo, message, treeSha, parentCommitSha)` | `Promise<object>` | Create commit |
| `updateRef(owner, repo, branch, sha)` | `Promise<object>` | Update branch reference |
| `getFile(owner, repo, path, branch)` | `Promise<object|null>` | Get file content |
| `fileExists(owner, repo, path, branch)` | `Promise<boolean>` | Check if file exists |

### GitDataService Module

| Method | Returns | Description |
|--------|---------|-------------|
| `init(options)` | `void` | Initialize with config |
| `pushFiles(message, files)` | `Promise<string>` | Push multiple files, returns commit SHA |
| `pushFile(path, content, message)` | `Promise<string>` | Push single file |
| `updateJsonFile(path, data, message)` | `Promise<string>` | Update JSON file |
| `updateMarkdownFile(path, content, frontmatter, message)` | `Promise<string>` | Update Markdown file |
| `deleteFile(path, message)` | `Promise<string>` | Delete file |
| `getFile(path, branch)` | `Promise<object|null>` | Get file |
| `getJsonFile(path, branch)` | `Promise<object|null>` | Get and parse JSON |
| `getMarkdownFile(path, branch)` | `Promise<object|null>` | Get Markdown with frontmatter |
| `fileExists(path, branch)` | `Promise<boolean>` | Check if file exists |
| `listDirectory(path, branch)` | `Promise<array>` | List directory files |

### SyncObserver Module

| Method | Returns | Description |
|--------|---------|-------------|
| `init(options)` | `void` | Initialize with config |
| `poll(commitSha)` | `Promise<object>` | Start polling, returns workflow run |
| `stop()` | `void` | Stop polling |
| `isPolling()` | `boolean` | Check if polling |
| `getAttempts()` | `number` | Get current attempt count |
| `on(event, callback)` | `void` | Listen for progress events |
| `off(event, callback)` | `void` | Remove event listener |

**Progress Events:**
- `sync:progress` - Progress update (detail: { event, commitSha, attempts, status, conclusion })

### SyncEngine Module

| Method | Returns | Description |
|--------|---------|-------------|
| `init(options)` | `void` | Initialize with config |
| `flush()` | `void` | Flush pending data and sync |
| `getStatus()` | `object` | Get current status |
| `onStatusChange(callback)` | `void` | Listen for status changes |
| `offStatusChange(callback)` | `void` | Remove status listener |
| `isSyncing()` | `boolean` | Check if syncing |
| `getRemainingDebounceTime()` | `number` | Get remaining debounce time |

**Status Values:**
- `idle` - No pending changes
- `pending` - Changes waiting for auto-sync
- `syncing` - Pushing to GitHub
- `building` - GitHub Actions building
- `success` - Sync completed successfully
- `error` - Sync failed

## Examples

### Example 1: Complete Save Flow

```javascript
// In your app's save function
async function saveNote(note) {
    // 1. Save locally first
    const localNotes = getLocalNotes();
    localNotes[note.id] = note;
    localStorage.setItem('notes', JSON.stringify(localNotes));

    // 2. Dispatch data change for auto-sync
    window.SuiteApps.dispatchDataChange({
        files: [{
            path: `notes/${note.id}.md`,
            content: generateMarkdown(note)
        }],
        message: `Update note: ${note.title}`
    });

    // 3. Show pending state
    SyncEngine.onStatusChange((status) => {
        if (status.status === 'success') {
            showSuccessMessage('Note saved!');
        }
    });
}
```

### Example 2: Load Data from Repository

```javascript
async function loadTodos() {
    try {
        // Check authentication first
        if (!Auth.isAuthenticated()) {
            throw new Error('Not authenticated');
        }

        // Get data from repository
        const todos = await GitDataService.getJsonFile('data/todos.json');

        // Update UI
        renderTodos(todos || []);

    } catch (error) {
        console.error('Failed to load todos:', error);
        showError('Failed to load tasks');
    }
}
```

### Example 3: Manual Save Button

```javascript
// Add to your HTML
<button id="manual-save" class="btn btn-primary">
    Save Now
</button>

// In your JS
document.getElementById('manual-save').addEventListener('click', () => {
    // Flush any pending changes
    SyncEngine.flush();

    // Show immediate feedback
    SyncEngine.onStatusChange((status) => {
        if (status.status === 'success') {
            showSuccessMessage('Changes saved!');
        }
    });
});
```

### Example 4: Handle Offline Mode

```javascript
// Check online status
window.addEventListener('online', () => {
    // Try to sync pending changes
    if (SyncEngine.getStatus().pending) {
        SyncEngine.flush();
    }
});

window.addEventListener('offline', () => {
    // Disable write operations
    disableWriteOperations();
    showOfflineMessage();
});
```

## Best Practices

### 1. Use Session Storage for Tokens

Tokens are stored in `sessionStorage` which means they're cleared when the browser is closed. This is more secure than `localStorage` for sensitive data.

```javascript
// Good - uses sessionStorage
Auth.authenticate(token);

// Bad - don't use localStorage for tokens
localStorage.setItem('gh_pat', token);
```

### 2. Handle Errors Gracefully

Always wrap API calls in try-catch blocks and provide user feedback.

```javascript
try {
    await GitDataService.pushFiles(message, files);
    showSuccess('Saved!');
} catch (error) {
    showError(`Failed to save: ${error.message}`);
}
```

### 3. Debounce User Input

Let the SyncEngine handle debouncing. Don't trigger sync on every keystroke.

```javascript
// Good - let SyncEngine handle it
window.dispatchEvent(new CustomEvent('data:changed', { detail: data }));

// Bad - trigger sync on every change
saveToRepository(path, content);
```

### 4. Use Proper File Paths

Organize your files consistently in the repository:

```
data/
  ├── todos.json
  ├── media.json
  └── habits.json
notes/
  ├── note-1.md
  └── note-2.md
```

### 5. Respect API Rate Limits

The SyncObserver uses adaptive polling to respect GitHub's API rate limits. Don't reduce the polling interval below 5 seconds.

### 6. Validate Before Saving

Always check authentication before attempting to save.

```javascript
if (!Auth.isAuthenticated()) {
    showLoginForm();
    return;
}
```

### 7. Clean Up Event Listeners

Remove event listeners when components are destroyed to prevent memory leaks.

```javascript
// In cleanup code
SyncEngine.offStatusChange(statusCallback);
Auth.off('authenticated', authCallback);
```

## Troubleshooting

### Token Validation Fails

- Ensure your PAT has `repo` and `user` scopes
- Check that the token hasn't expired
- Verify the token is being stored correctly in sessionStorage

### Sync Not Working

- Check that repository configuration is correct
- Verify the PAT has write permissions to the repository
- Check browser console for API errors
- Ensure GitHub Actions workflow is enabled

### Offline Mode Issues

- Service workers may need to be re-registered after updates
- Check that the service worker scope matches your app path
- Verify offline caching strategy in `sw.js`

## Contributing

When adding new helper functions:

1. Follow the existing IIFE pattern
2. Document all public methods
3. Add JSDoc comments
4. Export via the public API object
5. Update this README

## License

MIT License - see main project LICENSE file