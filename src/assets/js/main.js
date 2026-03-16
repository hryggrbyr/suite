// suite/src/assets/js/main.js
/**
 * Suite Apps - Main JavaScript
 * Initializes all helper modules and app-specific functionality
 */

// Import helper modules (they're defined as IIFE globals)
// Order matters: Auth → GitHubAPI → DataService → SyncObserver → SyncEngine

(function () {
  "use strict";

  // Configuration
  const CONFIG = {
    github: {
      owner: "your-username", // TODO: Replace with your GitHub username
      repo: "your-repo", // TODO: Replace with your repository name
      branch: "main",
    },
    sync: {
      debounceMs: 30000, // 30 second debounce before auto-sync
      autoSync: true,
    },
  };

  // State
  let isInitialized = false;
  let currentApp = null;

  /**
   * Initialize the application
   */
  async function init() {
    if (isInitialized) {
      return;
    }

    console.log("Suite Apps initializing...");

    try {
      // 1. Initialize authentication
      const isAuthenticated = await Auth.init();

      if (!isAuthenticated) {
        // Show auth overlay
        showAuthOverlay();
      }

      // 2. Initialize sync engine with repository config
      SyncEngine.init({
        owner: CONFIG.github.owner,
        repo: CONFIG.github.repo,
        branch: CONFIG.github.branch,
        debounceMs: CONFIG.sync.debounceMs,
        autoSync: CONFIG.sync.autoSync,
      });

      // 3. Register service worker
      registerServiceWorker();

      // 4. Initialize app-specific features
      initializeAppFeatures();

      // 5. Set up global event handlers
      setupGlobalEventHandlers();

      isInitialized = true;
      console.log("Suite Apps initialized successfully");
    } catch (error) {
      console.error("Failed to initialize Suite Apps:", error);
      showError("Failed to initialize application. Please refresh the page.");
    }
  }

  /**
   * Show authentication overlay
   */
  function showAuthOverlay() {
    const authOverlay = document.getElementById("auth-overlay");
    const appContent = document.getElementById("app-content");

    if (authOverlay) {
      authOverlay.classList.remove("hidden");
      authOverlay.style.display = "flex";
    }

    if (appContent) {
      appContent.classList.add("hidden");
    }
  }

  /**
   * Register service worker
   */
  function registerServiceWorker() {
    if ("serviceWorker" in navigator) {
      const currentPage = window.location.pathname
        .split("/")
        .filter(Boolean)[0];

      if (currentPage) {
        navigator.serviceWorker
          .register(`/${currentPage}/sw.js`)
          .then((registration) => {
            console.log("Service Worker registered:", registration.scope);

            // Listen for updates
            registration.addEventListener("updatefound", () => {
              const newWorker = registration.installing;
              newWorker.addEventListener("statechange", () => {
                if (
                  newWorker.state === "installed" &&
                  navigator.serviceWorker.controller
                ) {
                  // New content available
                  console.log("New content available, please refresh.");
                }
              });
            });
          })
          .catch((error) => {
            console.error("Service Worker registration failed:", error);
          });
      }
    }
  }

  /**
   * Initialize app-specific features
   */
  function initializeAppFeatures() {
    const currentPage = window.location.pathname.split("/").filter(Boolean)[0];
    currentApp = currentPage || "home";

    switch (currentApp) {
      case "notes":
        initNotesApp();
        break;
      case "todo":
        initTodoApp();
        break;
      case "media":
        initMediaApp();
        break;
      case "habits":
        initHabitsApp();
        break;
      default:
        console.log("Initializing home page");
    }
  }

  /**
   * Initialize Notes app
   */
  function initNotesApp() {
    console.log("Initializing Notes app");

    // Set up data change listener for auto-sync
    window.addEventListener("notes:changed", (event) => {
      dispatchDataChange({
        files: [
          {
            path: "notes/" + event.detail.id + ".md",
            content: event.detail.content,
          },
        ],
        message: "Update note: " + event.detail.title,
      });
    });
  }

  /**
   * Initialize To-Do app
   */
  function initTodoApp() {
    console.log("Initializing To-Do app");

    // Set up data change listener for auto-sync
    window.addEventListener("todo:changed", (event) => {
      dispatchDataChange({
        files: [
          {
            path: "data/todos.json",
            content: JSON.stringify(event.detail.data, null, 2),
          },
        ],
        message: "Update tasks",
      });
    });
  }

  /**
   * Initialize Media Tracker app
   */
  function initMediaApp() {
    console.log("Initializing Media Tracker app");

    // Set up data change listener for auto-sync
    window.addEventListener("media:changed", (event) => {
      dispatchDataChange({
        files: [
          {
            path: "data/media.json",
            content: JSON.stringify(event.detail.data, null, 2),
          },
        ],
        message: "Update media",
      });
    });
  }

  /**
   * Initialize Habit Tracker app
   */
  function initHabitsApp() {
    console.log("Initializing Habit Tracker app");

    // Set up data change listener for auto-sync
    window.addEventListener("habits:changed", (event) => {
      dispatchDataChange({
        files: [
          {
            path: "data/habits.json",
            content: JSON.stringify(event.detail.data, null, 2),
          },
        ],
        message: "Update habits",
      });
    });
  }

  /**
   * Set up global event handlers
   */
  function setupGlobalEventHandlers() {
    // Handle online/offline events
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    // Listen for auth events
    Auth.on("authenticated", handleAuthenticated);
    Auth.on("loggedout", handleLoggedOut);
    Auth.on("error", handleError);

    // Listen for sync status changes
    SyncEngine.onStatusChange(handleSyncStatusChange);

    // Listen for data changes
    window.addEventListener("data:changed", handleDataChanged);
  }

  /**
   * Handle online event
   */
  function handleOnline() {
    console.log("Back online");
    hideOfflineMessage();

    // Refresh sync status
    SyncEngine.flush();
  }

  /**
   * Handle offline event
   */
  function handleOffline() {
    console.log("Going offline");
    showOfflineMessage();
  }

  /**
   * Handle authenticated event
   * @param {CustomEvent} event - Auth event
   */
  function handleAuthenticated(event) {
    console.log("Authenticated as:", event.detail.login);

    // Hide auth overlay, show app content
    const authOverlay = document.getElementById("auth-overlay");
    const appContent = document.getElementById("app-content");

    if (authOverlay) {
      authOverlay.classList.add("hidden");
      authOverlay.style.display = "none";
    }

    if (appContent) {
      appContent.classList.remove("hidden");

      if (event.detail.login) {
        document.getElementById("user-name").textContent = event.detail.login;
      }

      if (event.detail.avatar_url) {
        const avatar = document.getElementById("user-avatar");
        if (avatar) {
          avatar.src = event.detail.avatar_url;
        }
      }
    }

    // Reload to initialize app with clean state
    setTimeout(() => {
      location.reload();
    }, 500);
  }

  /**
   * Handle logged out event
   */
  function handleLoggedOut() {
    console.log("Logged out");
    location.reload();
  }

  /**
   * Handle auth error
   * @param {CustomEvent} event - Auth event
   */
  function handleError(event) {
    console.error("Auth error:", event.detail);
    showError(event.detail);
  }

  /**
   * Handle sync status change
   * @param {CustomEvent} event - Sync status event
   */
  function handleSyncStatusChange(event) {
    const { status, previousStatus } = event.detail;
    console.log("Sync status changed:", status);

    // Update UI based on status
    updateSyncUI(status);
  }

  /**
   * Update sync UI based on status
   * @param {string} status - Current sync status
   */
  function updateSyncUI(status) {
    const syncStatusEl = document.getElementById("sync-status");

    if (!syncStatusEl) {
      return;
    }

    syncStatusEl.setAttribute("data-status", status);

    // Show success message briefly
    if (status === "success") {
      setTimeout(() => {
        syncStatusEl.setAttribute("data-status", "idle");
      }, 3000);
    }
  }

  /**
   * Handle data changed event
   * @param {CustomEvent} event - Data changed event
   */
  function handleDataChanged(event) {
    console.log("Data changed, triggering auto-sync");

    // SyncEngine will handle the debounce and sync
  }

  /**
   * Dispatch data change event for auto-sync
   * @param {object} data - Data to sync
   */
  function dispatchDataChange(data) {
    window.dispatchEvent(new CustomEvent("data:changed", { detail: data }));
  }

  /**
   * Show offline message
   */
  function showOfflineMessage() {
    const existingMsg = document.querySelector(".offline-message");
    if (existingMsg) {
      return;
    }

    const offlineMsg = document.createElement("div");
    offlineMsg.className = "offline-message";
    offlineMsg.textContent =
      "You are currently offline. Changes will sync when you reconnect.";
    offlineMsg.style.cssText = `
            position: fixed;
            top: 0;
            left: 0;
            right: 0;
            background: #d97706;
            color: white;
            padding: 10px;
            text-align: center;
            z-index: 10000;
            font-family: 'Courier Prime Code', monospace;
            font-size: 0.875rem;
        `;

    document.body.appendChild(offlineMsg);
  }

  /**
   * Hide offline message
   */
  function hideOfflineMessage() {
    const offlineMsg = document.querySelector(".offline-message");
    if (offlineMsg) {
      offlineMsg.remove();
    }
  }

  /**
   * Show error message
   * @param {string} message - Error message
   */
  function showError(message) {
    const existingMsg = document.querySelector(".error-message");
    if (existingMsg) {
      existingMsg.textContent = message;
      return;
    }

    const errorEl = document.createElement("div");
    errorEl.className = "error-message";
    errorEl.textContent = message;
    errorEl.style.cssText = `
            position: fixed;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            background: #dc2626;
            color: white;
            padding: 20px;
            border-radius: 8px;
            box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
            z-index: 10001;
            font-family: 'Courier Prime Code', monospace;
            max-width: 400px;
            text-align: center;
        `;

    document.body.appendChild(errorEl);

    setTimeout(() => {
      errorEl.remove();
    }, 5000);
  }

  /**
   * Save data to repository
   * @param {string} path - File path
   * @param {string} content - File content
   * @param {string} message - Commit message
   * @returns {Promise<string>} Commit SHA
   */
  async function saveToRepository(path, content, message = "Update file") {
    if (!Auth.isAuthenticated()) {
      throw new Error("Not authenticated");
    }

    return SyncEngine._performFullSync();
  }

  /**
   * Get data from repository
   * @param {string} path - File path
   * @returns {Promise<any>} File data
   */
  async function getFromRepository(path) {
    if (!Auth.isAuthenticated()) {
      throw new Error("Not authenticated");
    }

    return GitDataService.getJsonFile(path);
  }

  // Expose global API
  window.SuiteApps = {
    // Core functionality
    init,
    saveToRepository,
    getFromRepository,

    // Helper modules
    Auth,
    GitHubAPI,
    GitDataService,
    SyncObserver,
    SyncEngine,

    // State
    getState: () => ({
      isAuthenticated: Auth.isAuthenticated(),
      currentUser: Auth.getCurrentUser(),
      syncStatus: SyncEngine.getStatus(),
      currentApp,
    }),

    // Utilities
    dispatchDataChange,
  };

  // Initialize on DOM ready
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
