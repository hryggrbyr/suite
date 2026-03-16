// suite/src/assets/js/helpers/github-api.js
/**
 * GitHub API Helper Module
 * Handles all GitHub API interactions for data persistence
 */

const GitHubAPI = (function() {
    'use strict';

    // Configuration
    const GITHUB_API_BASE = 'https://api.github.com';

    /**
     * Make a request to the GitHub API
     * @param {string} endpoint - API endpoint
     * @param {string} method - HTTP method
     * @param {object|null} body - Request body (will be stringified)
     * @param {string} token - GitHub PAT (optional, uses stored token if not provided)
     * @returns {Promise<any>} Response data
     */
    async function githubRequest(endpoint, method = 'GET', body = null, token = null) {
        const PAT = token || Auth.getToken();

        if (!PAT) {
            throw new Error('Authentication required. Please login with a GitHub PAT.');
        }

        const options = {
            method,
            headers: {
                'Authorization': `token ${PAT}`,
                'Accept': 'application/vnd.github+json',
                'X-GitHub-Api-Version': '2022-11-28',
                'Content-Type': 'application/json',
            }
        };

        if (body) {
            options.body = JSON.stringify(body);
        }

        const response = await fetch(`${GITHUB_API_BASE}${endpoint}`, options);

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            throw new Error(`GitHub API Error: ${response.status} - ${errorData.message || response.statusText}`);
        }

        // Handle empty responses (204 No Content)
        return response.status === 204 ? null : response.json();
    }

    /**
     * Get the current repository's HEAD ref
     * @param {string} owner - Repository owner
     * @param {string} repo - Repository name
     * @param {string} branch - Branch name
     * @returns {Promise<object>} Reference object
     */
    async function getBranchRef(owner, repo, branch) {
        return githubRequest(`/repos/${owner}/${repo}/git/refs/heads/${branch}`);
    }

    /**
     * Get the commit object
     * @param {string} owner - Repository owner
     * @param {string} repo - Repository name
     * @param {string} commitSha - Commit SHA
     * @returns {Promise<object>} Commit object
     */
    async function getCommit(owner, repo, commitSha) {
        return githubRequest(`/repos/${owner}/${repo}/git/commits/${commitSha}`);
    }

    /**
     * Create a blob
     * @param {string} owner - Repository owner
     * @param {string} repo - Repository name
     * @param {string} content - File content
     * @param {string} encoding - Encoding type ('utf-8' or 'base64')
     * @returns {Promise<object>} Blob object with SHA
     */
    async function createBlob(owner, repo, content, encoding = 'utf-8') {
        return githubRequest(`/repos/${owner}/${repo}/git/blobs`, 'POST', {
            content,
            encoding
        });
    }

    /**
     * Create a tree
     * @param {string} owner - Repository owner
     * @param {string} repo - Repository name
     * @param {string} baseTreeSha - Base tree SHA
     * @param {array} treeItems - Array of tree items
     * @returns {Promise<object>} Tree object with SHA
     */
    async function createTree(owner, repo, baseTreeSha, treeItems) {
        return githubRequest(`/repos/${owner}/${repo}/git/trees`, 'POST', {
            base_tree: baseTreeSha,
            tree: treeItems
        });
    }

    /**
     * Create a commit
     * @param {string} owner - Repository owner
     * @param {string} repo - Repository name
     * @param {string} message - Commit message
     * @param {string} treeSha - Tree SHA
     * @param {string} parentCommitSha - Parent commit SHA
     * @returns {Promise<object>} Commit object
     */
    async function createCommit(owner, repo, message, treeSha, parentCommitSha) {
        return githubRequest(`/repos/${owner}/${repo}/git/commits`, 'POST', {
            message,
            tree: treeSha,
            parents: [parentCommitSha]
        });
    }

    /**
     * Update a branch reference
     * @param {string} owner - Repository owner
     * @param {string} repo - Repository name
     * @param {string} branch - Branch name
     * @param {string} sha - Commit SHA
     * @param {boolean} force - Force update
     * @returns {Promise<object>} Reference object
     */
    async function updateRef(owner, repo, branch, sha, force = false) {
        return githubRequest(`/repos/${owner}/${repo}/git/refs/heads/${branch}`, 'PATCH', {
            sha,
            force
        });
    }

    /**
     * Get file content from repository
     * @param {string} owner - Repository owner
     * @param {string} repo - Repository name
     * @param {string} path - File path
     * @param {string} branch - Branch name
     * @returns {Promise<object>} File content (decoded)
     */
    async function getFile(owner, repo, path, branch = 'main') {
        const response = await fetch(
            `${GITHUB_API_BASE}/repos/${owner}/${repo}/contents/${path}?ref=${branch}`,
            {
                headers: {
                    'Authorization': `token ${Auth.getToken()}`,
                    'Accept': 'application/vnd.github+json',
                    'X-GitHub-Api-Version': '2022-11-28'
                }
            }
        );

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            if (response.status === 404) {
                return null;
            }
            throw new Error(`GitHub API Error: ${response.status} - ${errorData.message || response.statusText}`);
        }

        const data = await response.json();

        // Decode base64 content
        if (data.content) {
            data.content = atob(data.content);
        }

        return data;
    }

    /**
     * Get multiple files from repository
     * @param {string} owner - Repository owner
     * @param {string} repo - Repository name
     * @param {array} paths - Array of file paths
     * @param {string} branch - Branch name
     * @returns {Promise<object>} Map of path to file content
     */
    async function getFiles(owner, repo, paths, branch = 'main') {
        const results = {};

        for (const path of paths) {
            try {
                results[path] = await getFile(owner, repo, path, branch);
            } catch (error) {
                console.error(`Failed to get file ${path}:`, error);
                results[path] = null;
            }
        }

        return results;
    }

    /**
     * Check if a file exists
     * @param {string} owner - Repository owner
     * @param {string} repo - Repository name
     * @param {string} path - File path
     * @param {string} branch - Branch name
     * @returns {Promise<boolean>} True if file exists
     */
    async function fileExists(owner, repo, path, branch = 'main') {
        try {
            await getFile(owner, repo, path, branch);
            return true;
        } catch (error) {
            return false;
        }
    }

    // Public API
    return {
        githubRequest,
        getBranchRef,
        getCommit,
        createBlob,
        createTree,
        createCommit,
        updateRef,
        getFile,
        getFiles,
        fileExists
    };
})();

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = GitHubAPI;
}
