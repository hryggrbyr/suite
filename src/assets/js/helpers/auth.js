// suite/src/assets/js/helpers/auth.js
/**
 * Authentication Helper Module
 * Handles GitHub PAT authentication with sessionStorage
 */

const Auth = (function() {
    'use strict';

    // Configuration
    const STORAGE_KEY = 'gh_pat';
    const GITHUB_API_BASE = 'https://api.github.com';
    const GITHUB_USER_URL = `${GITHUB_API_BASE}/user`;

    // State
    let currentUser = null;
    let isAuthenticating = false;

    /**
     * Get stored token
     */
    function getToken() {
        return sessionStorage.getItem(STORAGE_KEY);
    }

    /**
     * Store token in sessionStorage
     */
    function setToken(token) {
        sessionStorage.setItem(STORAGE_KEY, token);
    }

    /**
     * Remove token from sessionStorage
     */
    function clearToken() {
        sessionStorage.removeItem(STORAGE_KEY);
    }

    /**
     * Validate token with GitHub API
     * @param {string} token - GitHub PAT
     * @returns {Promise<object|null>} User data if valid, null otherwise
     */
    async function validateToken(token) {
        try {
            const response = await fetch(GITHUB_USER_URL, {
                method: 'GET',
                headers: {
                    'Authorization': `token ${token}`,
                    'Accept': 'application/vnd.github+json',
                    'X-GitHub-Api-Version': '2022-11-28'
                }
            });

            if (response.ok) {
                return await response.json();
            }
            return null;
        } catch (error) {
            console.error('Token validation failed:', error);
            return null;
        }
    }

    /**
     * Initialize authentication
     * Checks for existing token and validates it
     * @returns {Promise<boolean>} True if authenticated, false otherwise
     */
    async function init() {
        const token = getToken();

        if (token) {
            const user = await validateToken(token);
            if (user) {
                currentUser = user;
                dispatchAuthEvent('authenticated', user);
                return true;
            }
            // Token invalid, clear it
            clearToken();
        }

        dispatchAuthEvent('unauthenticated');
        return false;
    }

    /**
     * Authenticate with token
     * @param {string} token - GitHub PAT
     * @returns {Promise<object|null>} User data if successful, null otherwise
     */
    async function authenticate(token) {
        if (isAuthenticating) {
            return null;
        }

        isAuthenticating = true;

        try {
            const user = await validateToken(token);

            if (user) {
                setToken(token);
                currentUser = user;
                dispatchAuthEvent('authenticated', user);
                return user;
            }

            dispatchAuthEvent('error', 'Invalid token. Please ensure it has "repo" or "user" scopes.');
            return null;
        } finally {
            isAuthenticating = false;
        }
    }

    /**
     * Logout - clear token and state
     */
    function logout() {
        clearToken();
        currentUser = null;
        dispatchAuthEvent('loggedout');
    }

    /**
     * Get current user
     * @returns {object|null} Current user data or null
     */
    function getCurrentUser() {
        return currentUser;
    }

    /**
     * Check if user is authenticated
     * @returns {boolean}
     */
    function isAuthenticated() {
        return currentUser !== null;
    }

    /**
     * Dispatch custom auth event
     * @param {string} event - Event name
     * @param {any} detail - Event detail
     */
    function dispatchAuthEvent(event, detail = null) {
        window.dispatchEvent(new CustomEvent(`auth:${event}`, { detail }));
    }

    /**
     * Listen for auth events
     * @param {string} event - Event name
     * @param {Function} callback - Event handler
     */
    function on(event, callback) {
        window.addEventListener(`auth:${event}`, callback);
    }

    /**
     * Remove auth event listener
     * @param {string} event - Event name
     * @param {Function} callback - Event handler
     */
    function off(event, callback) {
        window.removeEventListener(`auth:${event}`, callback);
    }

    // Public API
    return {
        init,
        authenticate,
        logout,
        getCurrentUser,
        isAuthenticated,
        on,
        off,
        getToken,
        clearToken
    };
})();

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = Auth;
}
```
