// Main JavaScript for Suite Apps
document.addEventListener('DOMContentLoaded', function() {
  // Check if we're offline
  if (!navigator.onLine) {
    showOfflineMessage();
  }

  // Handle online/offline events
  window.addEventListener('online', showOnlineMessage);
  window.addEventListener('offline', showOfflineMessage);

  // Initialize app-specific features
  initializeAppFeatures();
});

function showOfflineMessage() {
  const existingMsg = document.querySelector('.offline-message');
  if (existingMsg) return;

  const offlineMsg = document.createElement('div');
  offlineMsg.className = 'offline-message';
  offlineMsg.textContent = 'You are currently offline. Write actions are disabled.';
  offlineMsg.style.cssText = `
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    background: #dc2626;
    color: white;
    padding: 10px;
    text-align: center;
    z-index: 1000;
    font-family: 'Courier Prime Code', monospace;
  `;
  document.body.appendChild(offlineMsg);
}

function showOnlineMessage() {
  const offlineMsg = document.querySelector('.offline-message');
  if (offlineMsg) {
    offlineMsg.remove();
  }
}

function initializeAppFeatures() {
  const currentPage = window.location.pathname.split('/').filter(Boolean)[0];

  switch(currentPage) {
    case 'notes':
      initNotesApp();
      break;
    case 'todo':
      initTodoApp();
      break;
    case 'media':
      initMediaApp();
      break;
    case 'habits':
      initHabitsApp();
      break;
  }
}

function initNotesApp() {
  console.log('Initializing Notes app');
}

function initTodoApp() {
  console.log('Initializing To-Do app');
}

function initMediaApp() {
  console.log('Initializing Media Tracker app');
}

function initHabitsApp() {
  console.log('Initializing Habit Tracker app');
}
