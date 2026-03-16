// suite/src/assets/js/helpers/sync-engine.js
/**
 * Sync Engine Helper Module
 * Orchestrates the full sync flow: save → push → build → refresh
 */

const SyncEngine = (function() {
    'use strict';

    // Configuration
    let config = {
        owner: null,
        repo: null,
        branch: 'main',
        debounceMs: 30000,
        autoSync: true
    };

    // State
    let syncStatus = 'idle'; // idle, pending, syncing, building, success, error
    let debounceTimer = null;
    let lastSyncTime = null;
    let pendingData = null;
    let syncCallbacks = [];

    /**
     * Initialize sync engine with repository configuration
     * @param {object} options - Configuration options
     */
    function init(options) {
        config = {
            owner: options.owner || config.owner,
            repo: options.repo || config.repo,
            branch: options.branch || config.branch,
            debounceMs: options.debounceMs || config.debounceMs,
            autoSync: options.autoSync !== false
        };

        // Initialize dependent modules
        GitDataService.init(config);
        SyncObserver.init(config);

        // Set up event listeners
        setupEventListeners();
    }

    /**
     * Set up event listeners
     */
    function setupEventListeners() {
        // Listen for auth events
        Auth.on('authenticated', () => {
            updateStatus('idle');
        });

        Auth.on('loggedout', () => {
            updateStatus('idle');
            clearPendingData();
        });

        // Listen for data changes
        window.addEventListener('data:changed', handleDataChange);
    }

    /**
     * Handle data change event
     * @param {CustomEvent} event - Data change event
     */
    function handleDataChange(event) {
        if (!config.autoSync) {
            return;
        }

        if (syncStatus === 'syncing' || syncStatus === 'building') {
            return;
        }

        // Set pending data
        pendingData = event.detail;

        // Clear existing debounce timer
        if (debounceTimer) {
            clearTimeout(debounceTimer);
        }

        // Start new debounce timer
        debounceTimer = setTimeout(() => {
            performFullSync();
        }, config.debounceMs);

        // Update status to pending
        updateStatus('pending', {
            remainingTime: config.debounceMs
        });
    }

    /**
     * Perform full sync flow
     */
    async function performFullSync() {
        if (!Auth.isAuthenticated()) {
            updateStatus('error', 'Not authenticated');
            return;
        }

        if (!pendingData || !pendingData.files || pendingData.files.length === 0) {
            updateStatus('idle');
            return;
        }

        try {
            // 1. Push to Git
            updateStatus('syncing');
            const newSha = await GitDataService.pushFiles(
                pendingData.message || 'Auto-sync from web app',
                pendingData.files
            );

            // 2. Watch the build
            updateStatus('building');
            await SyncObserver.poll(newSha);

            // 3. Success
            lastSyncTime = new Date();
            updateStatus('success');
            clearPendingData();

            // 4. Trigger service worker refresh
            notifyServiceWorker();

            // 5. Reset to idle after delay
            setTimeout(() => {
                updateStatus('idle');
            }, 3000);

        } catch (err) {
            console.error('SyncEngine.performFullSync failed:', err);
            updateStatus('error', err.message);
        }
    }

    /**
     * Flush pending data and sync immediately
     */
    function flush() {
        if (debounceTimer) {
            clearTimeout(debounceTimer);
            debounceTimer = null;
        }

        if (pendingData && pendingData.files && pendingData.files.length > 0) {
            performFullSync();
        }
    }

    /**
     * Clear pending data
     */
    function clearPendingData() {
        pendingData = null;
        if (debounceTimer) {
            clearTimeout(debounceTimer);
            debounceTimer = null;
        }
    }

    /**
     * Update sync status
     * @param {string} status - New status
     * @param {object} detail - Additional detail
     */
    function updateStatus(status, detail = {}) {
        const previousStatus = syncStatus;
        syncStatus = status;

        const eventData = {
            status,
            previousStatus,
            timestamp: new Date().toISOString(),
            lastSyncTime,
            ...detail
        };

        // Dispatch custom event
        window.dispatchEvent(new CustomEvent('sync:status', { detail: eventData }));

        // Call registered callbacks
        syncCallbacks.forEach(callback => {
            try {
                callback(eventData);
            } catch (err) {
                console.error('Sync status callback error:', err);
            }
        });
    }

    /**
     * Notify service workers to refresh
     */
    function notifyServiceWorker() {
        if ('serviceWorker' in navigator && 'SyncManager' in window) {
            navigator.serviceWorker.ready.then(registration => {
                registration.workers.forEach(worker => {
                    worker.postMessage({ type: 'SYNC_COMPLETE' });
                });
            });
        }
    }

    /**
     * Get current sync status
     * @returns {object} Current status object
     */
    function getStatus() {
        return {
            status: syncStatus,
            lastSyncTime,
            pending: pendingData !== null,
            config
        };
    }

    /**
     * Register sync status callback
     * @param {Function} callback - Status callback
     */
    function onStatusChange(callback) {
        syncCallbacks.push(callback);
    }

    /**
     * Remove sync status callback
     * @param {Function} callback - Callback to remove
     */
    function offStatusChange(callback) {
        syncCallbacks = syncCallbacks.filter(cb => cb !== callback);
    }

    /**
     * Set repository configuration
     * @param {object} options - Configuration options
     */
    function setConfig(options) {
        config = {
            ...config,
            ...options
        };
        GitDataService.init(config);
        SyncObserver.init(config);
    }

    /**
     * Get current configuration
     * @returns {object} Current configuration
     */
    function getConfig() {
        return { ...config };
    }

    /**
     * Check if currently syncing
     * @returns {boolean}
     */
    function isSyncing() {
        return syncStatus === 'syncing' || syncStatus === 'building';
    }

    /**
     * Get remaining debounce time
     * @returns {number} Milliseconds remaining
     */
    function getRemainingDebounceTime() {
        if (!debounceTimer) {
            return 0;
        }
        return Math.max(0, config.debounceMs - (Date.now() - debounceTimer._startTime));
    }

    // Public API
    return {
        init,
        flush,
        getStatus,
        onStatusChange,
        offStatusChange,
        setConfig,
        getConfig,
        isSyncing,
        getRemainingDebounceTime,
        // Expose for testing
        _performFullSync: performFullSync,
        _updateStatus: updateStatus
    };
})();

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = SyncEngine;
}
