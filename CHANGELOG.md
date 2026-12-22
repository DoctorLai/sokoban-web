# Changelog

All notable changes to this project are documented in this file.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions use the release date because the site is deployed continuously rather than published as a package.

## [Unreleased]

### Added

- Google Analytics, through the shared `doctorlai.github.io/ga.js` script, and Google AdSense in production builds, each switchable in `site.config.json`
- A Simplified Chinese game page and language switcher, with localized search metadata and canonical URLs for both English and Chinese
- Tutorial pages in English and Chinese, linked from the game, and a `sitemap.xml` that lists every page
- A privacy policy link on every page, and how to opt out of ad cookies and Google Analytics in `PRIVACY.md`

### Fixed

- Restored `npm run gen:levels`, which failed to compile
- Kept the controls and board reachable on narrow screens in both languages
- Stopped browser shortcuts such as Ctrl+R from resetting the game or moving the player
- Stopped solution playback from moving boxes after another level or a saved game is loaded
- Made the "Solving" message appear while the solver runs

## [2026-07-16]

### Added

- Unified formatting, type checking, testing, coverage, and build scripts
- Pull request coverage reports with an 80% minimum for every metric
- Repository contribution, security, support, privacy, and dependency-update policies
- Date and commit version information in the deployed interface

### Changed

- Updated development dependencies to versions without known npm audit findings
- Standardized CI and GitHub Pages deployment on Node.js 22
- Pinned workflow actions to immutable commits
- Kept fork pull request coverage checks read-only and removed duplicate type checking

### Fixed

- Made solution playback start from the board state that was actually solved

[Unreleased]: https://github.com/doctorlai/sokoban-web/compare/11a889d...HEAD
[2026-07-16]: https://github.com/doctorlai/sokoban-web/commits/11a889d
