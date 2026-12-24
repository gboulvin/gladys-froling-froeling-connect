# Changelog

All notable changes to this integration are documented in this file. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project
uses [semantic versioning](https://semver.org/).

Describe each change under `## [Unreleased]` as you make it. The Release
workflow moves that section under the version it ships, and the section becomes
the notes of the version's GitHub Release.

## [Unreleased]

## [1.3.1] - 2026-12-24

### Security

- Runtime dependency `ws` updated to 8.23.4 (GHSA-37g9-w4hg-h9qr: memory exhaustion through unbounded automatic pong replies).

## [1.3.0] - 2026-12-01

## [1.2.0] - 2026-12-01

## [1.1.0] - 2026-12-01

### Added

- First version of the Fröling (froeling-connect) integration: every boiler of a Fröling Connect account becomes a Gladys device (cloud only, read-only), with sensors discovered from the portal (temperatures, hours, power, operating state).
- Scene triggers `boiler_status_changed` and `boiler_notification`, scene action `refresh_data`, dashboard widget `boiler_status`, and a "Test the connection" button.
- Manifest texts and documentation in English, French, German and Spanish; a cover image.

### Changed

- The SDK `@gladysassistant/integration-sdk` is at its latest version, 0.16.1 (no bump needed).

### Removed

- The demo devices, the Open-Meteo weather example and their manifest entries, tests and documentation.

[Unreleased]: https://github.com/gboulvin/gladys-froling-froeling-connect/compare/v1.3.1...HEAD
[1.3.1]: https://github.com/gboulvin/gladys-froling-froeling-connect/compare/v1.3.0...v1.3.1
[1.3.0]: https://github.com/gboulvin/gladys-froling-froeling-connect/compare/v1.2.0...v1.3.0
[1.2.0]: https://github.com/gboulvin/gladys-froling-froeling-connect/compare/v1.1.0...v1.2.0
[1.1.0]: https://github.com/gboulvin/gladys-froling-froeling-connect/releases/tag/v1.1.0
