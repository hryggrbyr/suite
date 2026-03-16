// suite/src/assets/js/helpers/data-service.js
/**
 * Data Service Helper Module
 * Handles Git operations for data persistence via GitHub API
 */

const GitDataService = (function() {
    'use strict';

    // Configuration
    let config = {
        owner: null,
        repo: null,
        branch: 'main'
    };

    /**
     * Initialize data service with repository configuration
     * @param {object} options - Configuration options
     */
    function init(options) {
        config = {
            owner: options.owner || config.owner,
            repo: options.repo || config.repo,
            branch: options.branch || config.branch
        };
    }

    /**
     * Push multiple files to repository
     * @param {string} message - Commit message
     * @param {array} files - Array of {path, content} objects
     * @returns {Promise<string>} New commit SHA
     */
    async function pushFiles(message, files) {
        const { owner, repo, branch } = config;

        if (!owner || !repo) {
            throw new Error('Repository configuration not set. Call GitDataService.init() first.');
        }

        if (!files || !Array.isArray(files) || files.length === 0) {
            throw new Error('No files provided to push.');
        }

        try {
            // 1. Get current branch HEAD ref
            const ref = await GitHubAPI.getBranchRef(owner, repo, branch);
            const lastCommitSha = ref.object.sha;

            // 2. Get the tree SHA from that commit
            const lastCommit = await GitHubAPI.getCommit(owner, repo, lastCommitSha);
            const baseTreeSha = lastCommit.tree.sha;

            // 3. Create blobs for each file in parallel
            const treeItems = await Promise.all(files.map(async (file) => {
                const blob = await GitHubAPI.createBlob(owner, repo, file.content);
                return {
                    path: file.path,
                    mode: '100644',
                    type: 'blob',
                    sha: blob.sha
                };
            }));

            // 4. Create the new tree
            const newTree = await GitHubAPI.createTree(owner, repo, baseTreeSha, treeItems);

            // 5. Create the commit
            const newCommit = await GitHubAPI.createCommit(owner, repo, message, newTree.sha, lastCommitSha);

            // 6. Update the ref (the "push")
            await GitHubAPI.updateRef(owner, repo, branch, newCommit.sha);

            return newCommit.sha;
        } catch (err) {
            console.error('GitDataService.pushFiles failed:', err);
            throw err;
        }
    }

    /**
     * Push a single file
     * @param {string} path - File path
     * @param {string} content - File content
     * @param {string} message - Commit message
     * @returns {Promise<string>} New commit SHA
     */
    async function pushFile(path, content, message = 'Update file') {
        return pushFiles(message, [{ path, content }]);
    }

    /**
     * Update or create a JSON file
     * @param {string} path - File path
     * @param {object} data - Data to save
     * @param {string} message - Commit message
     * @returns {Promise<string>} New commit SHA
     */
    async function updateJsonFile(path, data, message = 'Update data') {
        const content = JSON.stringify(data, null, 2);
        return pushFile(path, content, message);
    }

    /**
     * Update or create a Markdown file
     * @param {string} path - File path
     * @param {string} content - Markdown content
     * @param {object} frontmatter - Frontmatter object (optional)
     * @param {string} message - Commit message
     * @returns {Promise<string>} New commit SHA
     */
    async function updateMarkdownFile(path, content, frontmatter = null, message = 'Update note') {
        let fullContent = content;

        if (frontmatter) {
            const fm = ['---'];
            for (const [key, value] of Object.entries(frontmatter)) {
                fm.push(`${key}: ${value}`);
            }
            fm.push('---');
            fm.push('');
            fullContent = fm.join('\n') + content;
        }

        return pushFile(path, fullContent, message);
    }

    /**
     * Delete a file from repository
     * @param {string} path - File path to delete
     * @param {string} message - Commit message
     * @returns {Promise<string>} New commit SHA
     */
    async function deleteFile(path, message = 'Delete file') {
        const { owner, repo, branch } = config;

        if (!owner || !repo) {
            throw new Error('Repository configuration not set. Call GitDataService.init() first.');
        }

        try {
            // 1. Get current branch HEAD ref
            const ref = await GitHubAPI.getBranchRef(owner, repo, branch);
            const lastCommitSha = ref.object.sha;

            // 2. Get the tree SHA from that commit
            const lastCommit = await GitHubAPI.getCommit(owner, repo, lastCommitSha);
            const baseTreeSha = lastCommit.tree.sha;

            // 3. Get the current tree
            const currentTree = await GitHubAPI.githubRequest(`/repos/${owner}/${repo}/git/trees/${baseTreeSha}?recursive=1`);

            // 4. Filter out the file to delete
            const treeItems = currentTree.tree
                .filter(item => item.path !== path)
                .map(item => ({
                    path: item.path,
                    mode: item.mode,
                    type: item.type,
                    sha: item.sha
                }));

            // 5. Create the new tree
            const newTree = await GitHubAPI.createTree(owner, repo, baseTreeSha, treeItems);

            // 6. Create the commit
            const newCommit = await GitHubAPI.createCommit(owner, repo, message, newTree.sha, lastCommitSha);

            // 7. Update the ref
            await GitHubAPI.updateRef(owner, repo, branch, newCommit.sha);

            return newCommit.sha;
        } catch (err) {
            console.error('GitDataService.deleteFile failed:', err);
            throw err;
        }
    }

    /**
     * Get file content from repository
     * @param {string} path - File path
     * @param {string} branch - Branch name
     * @returns {Promise<object|null>} File data or null if not found
     */
    async function getFile(path, branch = null) {
        const { owner, repo } = config;
        const targetBranch = branch || config.branch;

        return GitHubAPI.getFile(owner, repo, path, targetBranch);
    }

    /**
     * Get JSON file content
     * @param {string} path - File path
     * @param {string} branch - Branch name
     * @returns {Promise<object|null>} Parsed JSON or null
     */
    async function getJsonFile(path, branch = null) {
        const file = await getFile(path, branch);

        if (!file || !file.content) {
            return null;
        }

        try {
            return JSON.parse(file.content);
        } catch (error) {
            console.error(`Failed to parse JSON file ${path}:`, error);
            return null;
        }
    }

    /**
     * Get Markdown file content
     * @param {string} path - File path
     * @param {string} branch - Branch name
     * @returns {Promise<object|null>} File data with content and frontmatter
     */
    async function getMarkdownFile(path, branch = null) {
        const file = await getFile(path, branch);

        if (!file || !file.content) {
            return null;
        }

        let content = file.content;
        let frontmatter = null;

        // Parse frontmatter if present
        const fmMatch = content.match(/^---\n([\s\S]*?)\n---\n?/);
        if (fmMatch) {
            const fmContent = fmMatch[1];
            content = content.substring(fmMatch[0].length);

            frontmatter = {};
            fmContent.split('\n').forEach(line => {
                const [key, ...valueParts] = line.split(': ');
                if (key && valueParts.length > 0) {
                    const value = valueParts.join(': ').trim();
                    // Try to parse as JSON/number/boolean
                    try {
                        frontmatter[key.trim()] = JSON.parse(value);
                    } catch {
                        frontmatter[key.trim()] = value;
                    }
                }
            });
        }

        return {
            path: file.path,
            sha: file.sha,
            content,
            frontmatter
        };
    }

    /**
     * Check if file exists
     * @param {string} path - File path
     * @param {string} branch - Branch name
     * @returns {Promise<boolean>}
     */
    async function fileExists(path, branch = null) {
        const targetBranch = branch || config.branch;
        return GitHubAPI.fileExists(config.owner, config.repo, path, targetBranch);
    }

    /**
     * List files in a directory
     * @param {string} path - Directory path
     * @param {string} branch - Branch name
     * @returns {Promise<array>} Array of file objects
     */
    async function listDirectory(path, branch = null) {
        const { owner, repo } = config;
        const targetBranch = branch || config.branch;

        try {
            const response = await GitHubAPI.githubRequest(
                `/repos/${owner}/${repo}/contents/${path}?ref=${targetBranch}`
            );

            if (!Array.isArray(response)) {
                return [];
            }

            return response.filter(item => item.type === 'file');
        } catch (error) {
            console.error(`Failed to list directory ${path}:`, error);
            return [];
        }
    }

    /**
     * Get repository info
     * @returns {Promise<object>} Repository data
     */
    async function getRepoInfo() {
        const { owner, repo } = config;

        if (!owner || !repo) {
            throw new Error('Repository configuration not set. Call GitDataService.init() first.');
        }

        return GitHubAPI.githubRequest(`/repos/${owner}/${repo}`);
    }

    /**
     * Get current user's repositories
     * @returns {Promise<array>} Array of repository objects
     */
    async function getUserRepos() {
        const response = await GitHubAPI.githubRequest('/user/repos?sort=updated&per_page=100');
        return Array.isArray(response) ? response : [];
    }

    // Public API
    return {
        init,
        pushFiles,
        pushFile,
        updateJsonFile,
        updateMarkdownFile,
        deleteFile,
        getFile,
        getJsonFile,
        getMarkdownFile,
        fileExists,
        listDirectory,
        getRepoInfo,
        getUserRepos
    };
})();

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = GitDataService;
}
