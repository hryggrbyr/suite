# Suite Apps - Quick Reference

## Quick Setup

```javascript
// 1. Initialize (in main.js)
await Auth.init();
SyncEngine.init({
    owner: 'your-username',
    repo: 'your-repo',
    branch: 'main',
    debounceMs: 30000
});
```

## Save Data Pattern

```javascript
// Dispatch data change (triggers auto-sync after 30s)
window.SuiteApps.dispatchDataChange({
    files: [{
        path: 'data/todos.json',
        content: JSON.stringify(data, null, 2)
    }],
    message: 'Update tasks'
});

// Or save immediately
SyncEngine.flush();
```

## Load Data Pattern

```javascript
// Check auth first
if (!Auth.isAuthenticated()) {
    showLoginForm();
    return;
}

// Get data from repo
const data = await GitDataService.getJsonFile('data/todos.json');
```

## Common File Paths

| App | Path | Format |
|-----|------|--------|
| To-Do | `data/todos.json` | JSON array |
| Media | `data/media.json` | JSON array |
| Habits | `data/habits.json` | JSON array |
| Notes | `notes/{id}.md` | Markdown |

## Sync Status Values

| Status | Meaning |
|--------|---------|
| `idle` | No pending changes |
| `pending` | Waiting for auto-sync (30s) |
| `syncing` | Pushing to GitHub |
| `building` | GitHub Actions building |
| `success` | Saved successfully |
| `error` | Sync failed |

## Event Names

```javascript
// Auth events
Auth.on('authenticated', handler);
Auth.on('loggedout', handler);
Auth.on('error', handler);

// Sync events
SyncEngine.onStatusChange(handler);
window.addEventListener('data:changed', handler);

// App-specific events
window.addEventListener('notes:changed', handler);
window.addEventListener('todo:changed', handler);
window.addEventListener('media:changed', handler);
window.addEventListener('habits:changed', handler);
```

## Helper Methods

```javascript
// Auth
Auth.isAuthenticated();
Auth.getCurrentUser();
Auth.logout();

// Sync
SyncEngine.isSyncing();
SyncEngine.getStatus();
SyncEngine.flush();

// Data
GitDataService.pushFile(path, content, message);
GitDataService.getJsonFile(path);
GitDataService.getMarkdownFile(path);
```

## Manual Save Button

```html
<button id="save-now" class="btn btn-primary">Save Now</button>
```

```javascript
document.getElementById('save-now').addEventListener('click', () => {
    SyncEngine.flush();
});
```

## Offline Handling

```javascript
window.addEventListener('online', () => {
    if (SyncEngine.getStatus().pending) {
        SyncEngine.flush();
    }
});

window.addEventListener('offline', () => {
    disableWriteOperations();
});
```

## Global API

```javascript
// Access all helpers
window.SuiteApps.Auth;
window.SuiteApps.GitHubAPI;
window.SuiteApps.GitDataService;
window.SuiteApps.SyncObserver;
window.SuiteApps.SyncEngine;

// Get current state
window.SuiteApps.getState();
```

## Tips

- ✅ Use `sessionStorage` (handled by Auth)
- ✅ Let SyncEngine handle debouncing
- ✅ Always check `Auth.isAuthenticated()` before saving
- ✅ Use `SyncEngine.flush()` for manual save
- ✅ Handle `sync:status` events for UI updates