// suite/src/assets/js/helpers/sync-observer.js
/**
 * Sync Observer Helper Module
 * Handles polling for GitHub Actions workflow completion
 */

const SyncObserver = (function() {
    'use strict';

    // Configuration
    let config = {
        owner: null,
        repo: null,
        branch: 'main',
        initialInterval: 5000,
        maxInterval: 30000,
        maxAttempts: 120
    };

    // State
    let interval = null;
    let attempts = 0;
    let currentCommitSha = null;
    let resolvePromise = null;
    let rejectPromise = null;

    /**
     * Initialize sync observer with repository configuration
     * @param {object} options - Configuration options
     */
    function init(options) {
        config = {
            owner: options.owner || config.owner,
            repo: options.repo || config.repo,
            branch: options.branch || config.branch,
            initialInterval: options.initialInterval || config.initialInterval,
            maxInterval: options.maxInterval || config.maxInterval,
            maxAttempts: options.maxAttempts || config.maxAttempts
        };
    }

    /**
     * Start polling for workflow run
     * @param {string} commitSha - Commit SHA to watch
     * @returns {Promise<object>} Workflow run data
     */
    async function poll(commitSha) {
        currentCommitSha = commitSha;
        attempts = 0;

        return new Promise((resolve, reject) => {
            resolvePromise = resolve;
            rejectPromise = reject;

            // Dispatch initial state
            dispatchProgressEvent('polling', { commitSha, attempts });

            // Start polling
            interval = setInterval(() => {
                attempts++;
                const currentInterval = calculateInterval();

                try {
                    const data = GitHubAPI.githubRequest(
                        `/repos/${config.owner}/${config.repo}/actions/runs?head_sha=${commitSha}`
                    );

                    if (!data) {
                        if (attempts > 10) {
                            stop();
                            reject(new Error('Timeout: Action run didn\'t start in time.'));
                        }
                        return;
                    }

                    const run = data.workflow_runs[0];

                    if (!run) {
                        if (attempts > 10) {
                            stop();
                            reject(new Error('Timeout: Action run didn\'t start in time.'));
                        }
                        return;
                    }

                    dispatchProgressEvent('status', {
                        status: run.status,
                        conclusion: run.conclusion,
                        attempts
                    });

                    if (run.status === 'completed') {
                        stop();
                        if (run.conclusion === 'success') {
                            resolve(run);
                        } else {
                            reject(new Error(`Action failed with conclusion: ${run.conclusion}`));
                        }
                        return;
                    }

                    // Safety: Stop polling after max attempts
                    if (attempts > config.maxAttempts) {
                        stop();
                        reject(new Error('Action taking too long. Check GitHub dashboard.'));
                    }

                } catch (err) {
                    stop();
                    reject(err);
                }
            }, config.initialInterval);
        });
    }

    /**
     * Calculate polling interval based on attempts
     * @returns {number} Interval in milliseconds
     */
    function calculateInterval() {
        // 0-60s: Poll every 5s (standard build time)
        if (attempts < 12) {
            return 5000;
        }

        // 60s-3m: Poll every 15s
        if (attempts < 36) {
            return 15000;
        }

        // 3m+: Poll every 30s
        return 30000;
    }

    /**
     * Stop polling
     */
    function stop() {
        if (interval) {
            clearInterval(interval);
            interval = null;
        }
        resolvePromise = null;
        rejectPromise = null;
        currentCommitSha = null;
    }

    /**
     * Check if currently polling
     * @returns {boolean}
     */
    function isPolling() {
        return interval !== null;
    }

    /**
     * Get current polling attempts
     * @returns {number}
     */
    function getAttempts() {
        return attempts;
    }

    /**
     * Dispatch progress event
     * @param {string} event - Event name
     * @param {object} detail - Event detail
     */
    function dispatchProgressEvent(event, detail = {}) {
        window.dispatchEvent(new CustomEvent('sync:progress', {
            detail: {
                event,
                commitSha: currentCommitSha,
                attempts,
                ...detail
            }
        }));
    }

    /**
     * Listen for sync progress events
     * @param {string} event - Event name
     * @param {Function} callback - Event handler
     */
    function on(event, callback) {
        window.addEventListener('sync:progress', callback);
    }

    /**
     * Remove sync progress event listener
     * @param {string} event - Event name
     * @param {Function} callback - Event handler
     */
    function off(event, callback) {
        window.removeEventListener('sync:progress', callback);
    }

    // Public API
    return {
        init,
        poll,
        stop,
        isPolling,
        getAttempts,
        on,
        off
    };
})();

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = SyncObserver;
}
