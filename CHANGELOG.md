# Changelog

All notable changes to this integration are documented in this file. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project
uses [semantic versioning](https://semver.org/).

Describe each change under `## [Unreleased]` as you make it. The Release
workflow moves that section under the version it ships, and the section becomes
the notes of the version's GitHub Release.

## [Unreleased]

## [1.1.1] - 2026-12-24

### Security

- Runtime dependency `ws` updated to 8.23.4 (GHSA-37g9-w4hg-h9qr: memory exhaustion through unbounded automatic pong replies).

## [1.1.0] - 2026-12-14

### Added

- First version of the Kegtron integration, created from the Gladys JavaScript template.
- One device per keg port (remaining volume, served volume, keg size, remaining percentage, keg status), created from the readings a local Bluetooth gateway POSTs to the `readings` webhook (relayed by Gladys Plus).
- Scene triggers `keg_poured`, `keg_low` and `keg_empty`, the scene action `get_keg_status` and the `kegs` dashboard widget.
- `low_threshold` setting (percentage under which a keg is low).
- Documentation and manifest texts in English, French, German and Spanish, and a cover image.

### Changed

- The SDK `@gladysassistant/integration-sdk` is already at its latest version (0.16.1).

### Removed

- The template example code (weather station, plug, light, switch, motion sensor, camera and their tests).

[Unreleased]: https://github.com/gboulvin/gladys-kegtron/compare/v1.1.1...HEAD
[1.1.1]: https://github.com/gboulvin/gladys-kegtron/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/gboulvin/gladys-kegtron/releases/tag/v1.1.0
