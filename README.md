# Suite - Personal Productivity Apps

A monorepo of four independently installable Progressive Web Apps (PWAs) built with 11ty and hosted on GitHub Pages.

## Apps

1. **Notes** - Freeform Markdown note-taking
2. **To-Do** - Task management with natural language date parsing
3. **Media Tracker** - Track movies, TV shows and other media
4. **Habit Tracker** - Monitor daily habits and routines

## Features

- ✅ GitHub Pages deployment
- ✅ Authentication via GitHub Personal Access Token (PAT)
- ✅ Data persistence using Markdown and JSON files in repository
- ✅ CMS-style frontend with floating action button for creating new entries
- ✅ Specialist functionality for each application type
- ✅ Independent PWAs with unique manifests, service workers, and branding
- ✅ Offline support with progressive enhancement
- ✅ Consistent typography using Courier Prime Code

## Architecture

Each application follows the same base structure:
- Built with 11ty and Nunjucks templating
- Vanilla CSS using custom properties
- Data stored as Markdown and JSON files
- Repository updates triggered on save via GitHub Contents API
- Authentication handled through PAT in sessionStorage
- Create/edit workflow via floating action button
- Self-contained PWA with unique manifest and service worker

## Design System

### Typography
- **Font**: Courier Prime Code (monospace) with fallback to monospace

### Color Palette
- **Notes**: #2563eb (blue)
- **To-Do**: #16a34a (green)
- **Media**: #dc2626 (red)
- **Habits**: #d97706 (amber)

## Development

```bash
npm install
npm run serve
```

This starts a local development server at http://localhost:8080

## Building

```bash
npm run build
```

This generates the static site in the `_site` directory.

## Deployment

Deploy to GitHub Pages by pushing to the `gh-pages` branch or enabling GitHub Pages in repository settings.

## Project Structure

```
suite/
├── src/
│   ├── _data/
│   │   └── config.json
│   ├── _includes/
│   │   ├── layouts/
│   │   │   └── base.njk
│   │   └── components/
│   │       └── fab.njk
│   ├── assets/
│   │   ├── css/
│   │   │   └── global.css
│   │   └── js/
│   │       └── main.js
│   ├── notes/
│   │   ├── index.njk
│   │   ├── create.njk
│   │   └── edit.njk
│   ├── todo/
│   │   ├── index.njk
│   │   ├── create.njk
│   │   └── edit.njk
│   ├── media/
│   │   ├── index.njk
│   │   ├── create.njk
│   │   └── edit.njk
│   ├── habits/
│   │   ├── index.njk
│   │   ├── create.njk
│   │   └── edit.njk
│   └── index.njk
├── .eleventy.js
├── package.json
└── README.md
```

## Next Steps

- [ ] Implement authentication with GitHub PAT
- [ ] Set up GitHub Contents API integration for data persistence
- [ ] Create service workers for each app
- [ ] Implement app-specific functionality
  - [ ] Notes: Markdown editor
  - [ ] To-Do: Natural language date parsing
  - [ ] Media Tracker: API integration for film/TV metadata
  - [ ] Habits: Streak tracking and analytics
- [ ] Add PWA manifest files for each app
- [ ] Implement offline caching strategy