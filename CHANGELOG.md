# Changelog

All changes to the project will be documented in this file.

- The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
  and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).
- The date format is YYYY-MM-DD.
- The upcoming release version is named `vNext` and links to the changes between latest version tag and git HEAD.

## [vNext] - unreleased

- "It was a bright day in April, and the clocks were striking thirteen." - 1984

## [1.8.4] - 2026-12-29

### Fixed

- Fix action hanging after completion by draining unused HTTP response bodies
  with response.message.resume() to release keep-alive sockets.
  [#619](https://github.com/jakoch/install-vulkan-sdk-action/issues/619)

## [1.8.3] - 2026-12-28

### Added

- `optional_components` now also accepts `com.lunarg.vulkan.core`, `com.lunarg.vulkan.usr` and, version-gated,
  `com.lunarg.vulkan.kosmic` (SDK 1.4.335.0 up to, but not including, 1.4.363.0) and
  `com.lunarg.vulkan.moltenvk` (SDK >= 1.4.370.0)

### Fixed

- `com.lunarg.vulkan.moltenvk` is now accepted as an optional component for Vulkan SDK >= 1.4.370.0
  (MoltenVK became an optional component with SDK 1.4.370.0)
- the SDK version is resolved before optional component validation, so version-specific
  component ids are checked against the actual SDK version

## [1.8.2] - 2026-12-14

### Changed

- security update: updated packages (cross-spawn, fast-xml-parser, actions/cache)

## [1.8.1] - 2026-11-05

- Release with rebuild dist/index.js

## [1.8.0] - 2026-11-05

### Changed

- `biome.json` migrated to schema 2.6.4
- HTTP client uses `keepAlive: true` for connection reuse across HEAD, download, and SHA requests
- `versions.compare()` replaces lexicographic version comparison
- Jest `coverageThreshold` raised to 90% for statements, branches, functions, and lines
- Coverage threshold enforced at 90% globally
- Removed unit-test environment (JEST_WORKER_ID) bypasses in downloader and
  SHA verification modules (src/downloader.ts, src/verify.ts) = tests now use the same logic as real runs

### Fixed

- Linux ARM:
  - `vulkan_version: latest` now resolves to the newest `vulkan-sdk-arm` release
    with an asset built for the detected Ubuntu version,
    instead of LunarG's latest version which may not have an ARM build yet.
  - Ubuntu 26.04 uses only the 26.04 asset. If the newest SDK version has
    no 26.04 build, the newest older version with a 26.04 build is selected.
    24.04 assets are never used on 26.04.
  - unavailable explicit versions now fail with a clear error naming the
    expected asset URL and pointing to the available releases.
- `getUrlVulkanRuntime()`: full version catalog now logs only on final failure
  after all retries exhausted, not on every fallback attempt
- delete downloaded installers after installation

## [1.7.0] - 2026-10-05

### Changed

- `typescript` → 7 (closes #593)
- Jest now transpiles TypeScript with `babel-jest` instead of `ts-jest`. `ts-jest`
  caps its `typescript` peer range at `<7`, and its runtime use of the TS compiler API
  does not work with the native TS 7 compiler. `babel-jest` has no `typescript` peer
  dependency, so the test runner is decoupled from the compiler version.
- `resolveVersion()` takes an optional `getLatestVersions` override for testing
- `biome.json` migrated to schema 2.5.15

### Fixed

- `tests/downloader.test.ts`: `fetchExpectedSha` tests replaced the `http.download`
  export, which did not affect the reference already captured by `src/downloader.ts`
- `tests/versions_vulkan.test.ts`: the "null latest version" test spied on a module
  internal that `getLatestVersions()` can never return, so it asserted an unreachable
  branch
- `getLatestVersions()` cannot return `null`, so the `latestVersion !== null` branch in
  `resolveVersion()` was dead code and has been removed

### Testing

- Statement coverage raised from 92.06% to 97.31% (216 tests, up from 191)
- `tests/platform.test.ts`: 6 tests asserted against a `jest.fn()` that the test itself
  configured, so the real `getPlatform()` never ran and the suite passed even for
  functions that do not exist in `src/platform.ts`. Rewritten to mock `node:os` and
  exercise the real module
- Removed 2 placeholder tests in `tests/input.test.ts` that asserted `true === true`
- Added coverage for the GitHub token store, the `verify.ts` and `windows.ts` catch
  blocks, SwiftShader/Lavapipe verification failures, the Windows cache-restore path and
  the standalone Vulkan Runtime install

## [1.6.0] - 2026-06-26

### Changed

- replaced `@vercel/ncc` with `esbuild` for bundling (ncc can't bundle ESM-only packages)
- dropped intermediate `tsc` step: esbuild compiles TypeScript directly
- migrated build output from CJS to ESM

### Added

- `typecheck` script: `tsc --noEmit` for type-checking only
- Jest `moduleNameMapper` + manual mocks for ESM-only `@actions/*` packages

### Updated

- all `@actions/*` deps to latest major versions (ESM-only)
- `@types/node` → 26, `typescript` → 6, `esbuild` → 0.28

### Removed

- `@vercel/ncc`
- `lib/` output folder
- `dist/*.js.map` source maps

## [1.5.5] - 2026-05-26

### Fixed

- raise Node version to 24 to avoid Node20 deprecation warning

## [1.5.4] - 2026-05-25

### Fixed

- Fixed CMake `FindVulkan` failure on Linux for SDK >= 1.4.350.0 where LunarG moved the loader to `lib/VulkanLoader/lib/`. [#581]
  - After extraction, symlinks are now created in `$VULKAN_SDK/lib/` so CMake finds the library at the expected location
  - `LD_LIBRARY_PATH` also includes the new `VulkanLoader/lib` path for direct runtime access
  - Full backward compatibility: no-op for older SDK versions and non-Linux platforms

### Added

- added integration test for Vulkan SDK verification (extends [#582])
- Added `installLavapipeLinux()`, which installs lavapipe on Linux via system package manager [#578]

## [1.5.3] - 2026-05-20

### Fixed

- Fixed version mismatch on cache restore by removing the prefix fallback cache key. [#580]
  - Only exact version matches now restore from cache
  - This prevents stale SDK data from being served on Linux/macOS and
    silently writing into wrong/old version paths on Windows.

## [1.5.2] - 2026-05-09

## Changed

- security update: fast-xml-builder v1.1.5 to v1.2.0 (CVE-2026-44665)
- (internal) updated DevContainer
  - update to Node v24 LTS
  - removed usage of container features
  - moved zsh install to Dockerfile

## [1.5.1] - 2026-04-24

## Added

- added input variable `cache_save_if`: to pass in a configurable condition to control saving the cache (defaults to true). [#558]

## Changed

- changed Vulkan SDK caching mechanism
  - It no longer saves on pushes to main. Instead, the `cache_save_if` input is used to decide when to save to cache. This provides flexibility for users to configure the caching policy.

## [1.5.0] - 2026-04-23

### Changed

- raise Node version to 24
- changed Vulkan SDK caching mechanism:
  - implemented a main-only producer model for cache writes
  - removed cache writes from non-main branches and pull requests
  - added environment variable checks to ensure cache writes only occur in main push events
  - updated tests to simulate main push environment for cache write scenarios
  - this means: PRs and non-main branches will no longer write to the cache,
    but can still read from it if a main branch has previously written a compatible cache entry

## Fixed

- fixed warning: Can't add secret mask for empty string, when calling core.setSecret
- downgraded all @actions/* packages to pre-ESM majors, because of audit and resolve issues with ESM versions

## [1.4.0] - 2026-01-08

### Added

- The action automatically inserts the software rasterizer drivers into the Windows registry, removing the need for a manual registry entry (reg add).

### Changed

- Code style improvements: removed superfluous @export annotations, ordered imports, and removed unused methods.

### Removed

- Removed VK_DRIVER_FILES approach because environment variables are ignored when running with elevated permissions on CI.
- Removed adding software rasterizers to the PATH environment variable.
  After registering, the location of the DLLs is already known via the chain: ICD → registry → JSON → DLL.

## [1.3.0] - 2026-01-06

### Added

- Added caching to installer_swiftshader and installer_lavapipe, [#492](https://github.com/jakoch/install-vulkan-sdk-action/issues/492)

### Changed

- The method github.getLatestRelease() was changed to also allow API Auth using
  GITHUB_TOKEN and avoid hitting the rate-limit. The method will now work with
  and without TOKEN auth. [#544](https://github.com/jakoch/install-vulkan-sdk-action/issues/544)

## [1.2.8] - 2025-10-31

### Added

- Added `install_runtime_only`, which allows the user to only install the Vulkan Runtime Components
  without installing the full Vulkan SDK, [#530](https://github.com/jakoch/install-vulkan-sdk-action/issues/530)
  This flag implicitly sets `install_runtime` to `true`.
- Added SHA hash verification of downloaded Vulkan SDK files
- Added more tests

## [1.2.7] - 2025-10-13

### Fixed

- Updated workflow, because lowest available version is 1.3.268.0 (all older version are removed)

## [1.2.6] - 2025-09-22

### Fixed

- Updated `getCacheKeys` function to remove the installation path parameter.
- Modified `getVulkanSdk` to align with the new `getCacheKeys` signature.
- Adjusted Vulkan runtime installation calls to match updated parameters.
- Ensured proper handling of latest version retrieval in `getLatestVersionsJson`.
- Improved error handling in `getLowerVersion` to return a rejected promise for empty version lists.
- Added tests for unsupported platforms in the `extract` function.
- Added more tests

## [1.2.5] - 2025-06-12

### Fixed

- fixes for "Vulkan Runtime for Windows" installation and "deprecation of the standalone RT installer" (#500)
  The Vulkan runtime is installed into system folders by the Vulkan SDK installer.
  We copy these files back into the "VulkanSDK/version/runtime/{x86|x64}" folder.
  This is the installation we used with the standalone RT installer.
  This is done to ensure backwards compatibility with CI steps, which copy files from this location.
- fixed verifyInstallationOfRuntime() to detect the runtime files correctly

## [1.2.4] - 2025-06-11

### Fixed

- added version detection to the installation of Vulkan Runtime on Windows (x64, arm64)
  as the standalone installer is deprecated. last version 1.4.313.0., [#500](https://github.com/jakoch/install-vulkan-sdk-action/issues/500)

### Changed

- updated SDK installer component list to include the cross compile lib components:
  `com.lunarg.vulkan.arm64` and `com.lunarg.vulkan.x64`, [#499](https://github.com/jakoch/install-vulkan-sdk-action/pull/499)

## [1.2.3] - 2025-05-06

### Fixed

- fixed MAC Installer filename
- fixed ubuntu-24.04-arm release not found
- fix path for Vulkan Runtime detection on Windows

## [1.2.2] - 2025-05-06

### Fixed

- fixed SDK Installer filename for Windows downloads, [#498](https://github.com/jakoch/install-vulkan-sdk-action/issues/498)

## [1.2.1] - 2025-05-03

### Fixed

- fixed platform detection issue for new windows-11-arm runners, [#496](https://github.com/jakoch/install-vulkan-sdk-action/issues/496)

## [1.2.0] - 2025-03-16

### Added

- the action supports the installation of the software rasterizers SwiftShader and Lavapipe, [#425](https://github.com/jakoch/install-vulkan-sdk-action/issues/425)
- added `husky` for pre-commits to devDependencies
- added pre-commit hook, which runs precommit script and adds `dist/**` folder
- added `orta.vscode-jest` as vscode extension to the devcontainer
- added tests and increased coverage
- added coverage upload to codecov.io

### Changed

- adjusted the Jest configuration to generate coverage information
  based on the `/src` folder, not exclusively on the existing test files
- fixed VK_LAYER_PATH, use `share` instead of `etc`: `.../share/vulkan/explicit_layer.d`

## [1.1.1] - 2025-02-13

- handle versionised installer name on MACOS, [#489](https://github.com/jakoch/install-vulkan-sdk-action/issues/489)
- handle missing runtime releases for Windows gracefully, [#488](https://github.com/jakoch/install-vulkan-sdk-action/issues/488)
- fix invalid dates in changelog (v1.0.6, v1.1.0)
- fix invalid version in package.json (v1.0.6)

## [1.1.0] - 2025-02-04

### Added

- install Vulkan SDK for MACOS, [#293](https://github.com/jakoch/install-vulkan-sdk-action/issues/293)
- install Vulkan SDK for ARM64 (aarch64) on Windows and Linux, [#487](https://github.com/jakoch/install-vulkan-sdk-action/issues/487)

### Changed

- moved downloader.is_downloadable() to http.isDownloadable()
- moved downloader.compareVersionNumbers() to versions.compare()
- applied changes according to "useNamingConvention"
- renamed file versiongetter.ts to versions_vulkan.ts and updated symbols
- renamed installer.ts to installer_vulkan.ts and updated symbols

## [1.0.6] - 2025-01-30

### Added

- added biome
- updated install verify step: if vulkaninfo exists, run "vulkaninfo --summary"

### Changed

- updated devcontainer incl. Dockerfile
- renamed **tests** folder to tests
- removed eslint and prettier
- fixed linter and formatting issues found by biome

## [1.0.5] - 2024-12-06

## Fixed

- Add vulkansdk/bin to path, #453

## [1.0.4] - 2024-06-15

## Fixed

- Runtime Warning given while running with install_runtime: false, #416

## [1.0.3] - 2024-02-20

### Changed

- action: raised Node version to 20

## [1.0.2] - 2024-02-15

### Added

- action:
  - handle extraction of "tar.xz" archives, because archive type changed
    - "tar.xz" for all versions greater 1.3.261.1
    - "tar.gz" for all versions lesser/equal 1.3.250.1
- github workflows:
  - allow manual workflow triggering

### Changed

- devcontainer:
  - updated container image to node:21-bookworm-slim

## [1.0.1] - 2023-09-28

- added Changelog
- fixed "vulkan_version" to be not required and default to "latest" version
- improved docblocks

## [1.0.0] - 2023-09-25

- install and cache Vulkan SDK on Windows and Linux

## [0.9.0] - 2023-01-31

- first release
- conversion from bash and GHA action to a Typescript based action

<!-- Section for Reference Links -->

[vNext]: https://github.com/jakoch/install-vulkan-sdk-action/compare/v1.8.4...HEAD
[1.8.4]: https://github.com/jakoch/install-vulkan-sdk-action/compare/v1.8.3...v1.8.4
[1.8.3]: https://github.com/jakoch/install-vulkan-sdk-action/compare/v1.8.2...v1.8.3
[1.8.2]: https://github.com/jakoch/install-vulkan-sdk-action/compare/v1.8.1...v1.8.2
[1.8.1]: https://github.com/jakoch/install-vulkan-sdk-action/compare/v1.8.0...v1.8.1
[1.8.0]: https://github.com/jakoch/install-vulkan-sdk-action/compare/v1.7.0...v1.8.0
[1.7.0]: https://github.com/jakoch/install-vulkan-sdk-action/compare/v1.6.0...v1.7.0
[1.6.0]: https://github.com/jakoch/install-vulkan-sdk-action/compare/v1.5.5...v1.6.0
[1.5.5]: https://github.com/jakoch/install-vulkan-sdk-action/compare/v1.5.4...v1.5.5
[1.5.4]: https://github.com/jakoch/install-vulkan-sdk-action/compare/v1.5.3...v1.5.4
[1.5.3]: https://github.com/jakoch/install-vulkan-sdk-action/compare/v1.5.2...v1.5.3
[1.5.2]: https://github.com/jakoch/install-vulkan-sdk-action/compare/v1.5.1...v1.5.2
[1.5.1]: https://github.com/jakoch/install-vulkan-sdk-action/compare/v1.5.0...v1.5.1
[1.5.0]: https://github.com/jakoch/install-vulkan-sdk-action/compare/v1.4.0...v1.5.0
[1.4.0]: https://github.com/jakoch/install-vulkan-sdk-action/compare/v1.3.0...v1.4.0
[1.3.0]: https://github.com/jakoch/install-vulkan-sdk-action/compare/v1.2.8...v1.3.0
[1.2.8]: https://github.com/jakoch/install-vulkan-sdk-action/compare/v1.2.7...v1.2.8
[1.2.7]: https://github.com/jakoch/install-vulkan-sdk-action/compare/v1.2.6...v1.2.7
[1.2.6]: https://github.com/jakoch/install-vulkan-sdk-action/compare/v1.2.5...v1.2.6
[1.2.5]: https://github.com/jakoch/install-vulkan-sdk-action/compare/v1.2.4...v1.2.5
[1.2.4]: https://github.com/jakoch/install-vulkan-sdk-action/compare/v1.2.3...v1.2.4
[1.2.3]: https://github.com/jakoch/install-vulkan-sdk-action/compare/v1.2.2...v1.2.3
[1.2.2]: https://github.com/jakoch/install-vulkan-sdk-action/compare/v1.2.1...v1.2.2
[1.2.1]: https://github.com/jakoch/install-vulkan-sdk-action/compare/v1.2.0...v1.2.1
[1.2.0]: https://github.com/jakoch/install-vulkan-sdk-action/compare/v1.1.1...v1.2.0
[1.1.1]: https://github.com/jakoch/install-vulkan-sdk-action/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/jakoch/install-vulkan-sdk-action/compare/v1.0.6...v1.1.0
[1.0.6]: https://github.com/jakoch/install-vulkan-sdk-action/compare/v1.0.5...v1.0.6
[1.0.5]: https://github.com/jakoch/install-vulkan-sdk-action/compare/v1.0.4...v1.0.5
[1.0.4]: https://github.com/jakoch/install-vulkan-sdk-action/compare/v1.0.3...v1.0.4
[1.0.3]: https://github.com/jakoch/install-vulkan-sdk-action/compare/v1.0.2...v1.0.3
[1.0.2]: https://github.com/jakoch/install-vulkan-sdk-action/compare/v1.0.1...v1.0.2
[1.0.1]: https://github.com/jakoch/install-vulkan-sdk-action/compare/v1.0.0...v1.0.1
[1.0.0]: https://github.com/jakoch/install-vulkan-sdk-action/compare/v0.9.0...v1.0.0
[0.9.0]: https://github.com/jakoch/install-vulkan-sdk-action/releases/tag/v0.9.0
