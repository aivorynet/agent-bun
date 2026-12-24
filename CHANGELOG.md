# Changelog

All notable changes to the AIVory Monitor Bun Agent will be documented in this file.

This project adheres to [Semantic Versioning](https://semver.org/).

## [0.2.0] - 2026-12-23

### Added
- The agent removes passwords, tokens, keys and cookies before data leaves the process
- `flush(timeoutMs)` waits until each captured error is sent

### Fixed
- The agent does not stop to reconnect after 10 attempts. An error during an outage arrives after the outage
- The agent sends an error that ends the process before the process ends
- `shutdown()` removes only the listeners of the agent, not those of your application

## [0.1.1] - 2026-02-27

### Changed
- Updated WebSocket endpoint to `wss://api.aivory.net/monitor/agent`

## [0.1.0] - 2026-02-16

### Added
- Automatic capture of uncaught exceptions and unhandled rejections
- Manual exception capture API
- Native Bun WebSocket transport
- Preload support for zero-code initialization
- Configurable sampling rate and capture depth
- Environment variable configuration
- Bun 1.0+ support
