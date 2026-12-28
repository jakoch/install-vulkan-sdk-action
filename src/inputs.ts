/*-----------------------------------------------------------------------------
 *  SPDX-FileCopyrightText: 2021-2026 Jens A. Koch
 *  SPDX-License-Identifier: MIT
 *----------------------------------------------------------------------------*/

import * as path from 'node:path'
import * as core from '@actions/core'
import * as platform from './platform'
import * as versions from './versions'
import * as versionsVulkan from './versions_vulkan'

/**
 * List of available Input arguments
 *
 * @interface Inputs
 */
export interface Inputs {
  // Vulkan SDK inputs
  version: string
  destination: string
  installRuntime: boolean
  installRuntimeOnly: boolean
  optionalComponents: string[]
  stripdown: boolean
  // Caching inputs
  useCache: boolean
  cacheSaveIf: boolean
  // SwiftShader inputs
  installSwiftshader: boolean
  swiftshaderDestination: string
  // Lavapipe inputs
  installLavapipe: boolean
  lavapipeDestination: string
  // GithubToken
  githubToken: string
}

/**
 * Handles the incomming arguments for the action.
 *
 * If an input argument requires validation beyond a simple boolean check,
 * individual getter functions are used for incoming argument validation.
 *
 * @return {*}  {Promise<Inputs>}
 */
export async function getInputs(): Promise<Inputs> {
  // Vulkan SDK raw inputs
  // This is intentionally "vulkan_version" and not only "version" to avoid
  // unexpected behavior due to naming conflicts with environment variables.
  // VERSION is often set to env for artifact names.
  const inputVulkanVersion = core.getInput('vulkan_version', { required: false })
  const inputDestination = core.getInput('destination', { required: false })
  const inputInstallRuntime = core.getInput('install_runtime', { required: false })
  const inputInstallRuntimeOnly = core.getInput('install_runtime_only', { required: false })
  const inputOptionalComponents = core.getInput('optional_components', { required: false })
  const inputStripdown = core.getInput('stripdown', { required: false })

  // Caching
  const inputUseCache = core.getInput('cache', { required: false })
  const inputCacheSaveIf = core.getInput('cache_save_if', { required: false })

  // SwiftShader raw inputs
  const inputInstallSwiftshader = core.getInput('install_swiftshader', { required: false })
  const inputSwiftshaderDestination = core.getInput('swiftshader_destination', { required: false })
  //const inputSwiftshaderVersion = core.getInput('swiftshader_version', { required: false })

  // Lavapipe raw inputs
  const inputInstallLavapipe = core.getInput('install_Lavapipe', { required: false })
  const inputLavapipeDestination = core.getInput('lavapipe_destination', { required: false })
  //const inputLavapipeVersion = core.getInput('Lavapipe_version', { required: false })

  // Github token
  // Prefer github_token input over GITHUB_TOKEN env variable
  const inputGithubToken = core.getInput('github_token', { required: false }) || process.env.GITHUB_TOKEN || ''
  // mask secret in logs
  if (inputGithubToken !== '') {
    core.setSecret(inputGithubToken)
  }

  // Resolve the SDK version up front (if "latest"), so that
  // optional component validation can be version-aware.
  const versionInput = await getInputVulkanVersion(inputVulkanVersion)
  const version = versionInput === 'latest' ? await versionsVulkan.resolveVersion(versionInput) : versionInput

  const inputs = {
    // Vulkan SDK inputs
    version,
    destination: await getInputVulkanDestination(inputDestination),
    installRuntime: /true/i.test(inputInstallRuntime),
    installRuntimeOnly: /true/i.test(inputInstallRuntimeOnly),
    optionalComponents: await getInputVulkanOptionalComponents(inputOptionalComponents, version),
    stripdown: /true/i.test(inputStripdown),

    // Caching inputs
    useCache: /true/i.test(inputUseCache),
    cacheSaveIf: await getCacheSaveIf(inputCacheSaveIf),

    // SwiftShader inputs
    installSwiftshader: /true/i.test(inputInstallSwiftshader),
    swiftshaderDestination: await getInputSwiftshaderDestination(inputSwiftshaderDestination),
    //swiftshaderVersion: await getInputSwiftshaderVersion(inputSwiftshaderVersion),
    //swiftshaderVersionExplicit: inputSwiftshaderVersion !== '', // used for implicit conditions

    // Lavapipe inputs
    installLavapipe: /true/i.test(inputInstallLavapipe),
    lavapipeDestination: await getInputLavapipeDestination(inputLavapipeDestination),
    //LavapipeVersion: await getIputLavapipeVersion(inputLavapipeVersion),
    //LavapipeVersionExplicit: inputLavapipeVersion !== '' // used for implicit conditions

    // Github token
    githubToken: inputGithubToken
  }

  // mask secret in logs
  if (inputs.githubToken !== '') {
    core.setSecret(inputs.githubToken)
  }

  // Apply implicit conditions

  // When the user wants to install only the runtime, implicitly enable the runtime installation.
  // In this case the user doesn't have to set both flags in his workflow step.
  if (inputs.installRuntimeOnly) {
    inputs.installRuntime = true
  }

  // If a swiftshader_version was explicitly set, install SwiftShader
  /*if (!inputs.installSwiftshader && inputs.swiftshaderVersionExplicit) {
    inputs.installSwiftshader = true
  }*/

  // If a Lavapipe_version was explicitly set, install Lavapipe
  /*if (!inputs.installLavapipe && inputs.LavapipeVersionExplicit) {
    inputs.installLavapipe = true
  }*/

  return inputs
}

/**
 * GetInputVersion validates the "version" argument.
 * If "vulkan_version" was not set or is empty, assume "latest" version.
 *
 * @param {string} requested_version
 * @return {*}  {Promise<string>}
 */
export async function getInputVulkanVersion(requestedVersion: string): Promise<string> {
  // the user didnt provide a version, so we need to set one
  // if "vulkan_version" was not set or is empty, assume "latest" version
  if (requestedVersion === '') {
    requestedVersion = 'latest'
    return requestedVersion
  }

  // the user provided a version, so we need to validate it
  // throw error, if requestedVersion is a crappy version number
  if (!requestedVersion && !validateVersion(requestedVersion)) {
    const availableVersions = await versionsVulkan.getAvailableVersions()
    const versions = JSON.stringify(availableVersions, null, 2)

    throw new Error(
      `Invalid format of "vulkan_version: (${requestedVersion}").
       Please specify a version using the format 'major.minor.build.rev'.
       The following versions are available: ${versions}.`
    )
  }

  return requestedVersion
}

/**
 * Validates a version number to conform with the
 * "major.minor.patch.revision" ("1.2.3.4") versioning scheme.
 *
 * @param {string} version
 * @return {*}  {boolean}
 */
export function validateVersion(version: string): boolean {
  const re = /^\d+\.\d+\.\d+\.\d+$/
  return re.test(version)
}

/**
 * getInputDestination validates the "destination" argument.
 *
 * @param {string} destination
 * @return {string} string
 */
export function getInputVulkanDestination(destination: string): string {
  // the user didnt provide a destination, so we need to set one
  // return default install locations for platform
  if (!destination || destination === '') {
    if (platform.IS_WINDOWS || platform.IS_WINDOWS_ARM) {
      destination = `C:\\VulkanSDK\\`
    }
    // The .tar.gz file extracts the SDK into a versionized directory of the form 1.x.y.z.
    // The official docs install into the "~" ($HOME) folder.
    if (platform.IS_LINUX || platform.IS_LINUX_ARM) {
      destination = `${platform.HOME_DIR}/vulkan-sdk`
    }
    // The macOS SDK is intended to be installed anywhere the user can place files such as the user's $HOME directory.
    if (platform.IS_MAC) {
      destination = `${platform.HOME_DIR}/vulkan-sdk`
    }
  }

  // the user provided a destination, so we need to normalize it
  destination = path.normalize(destination)

  core.debug(`vulkansdk_destination: ${destination}`)

  return destination
}

/**
 * Validates the "cache_save_if" argument.
 *
 * If "cache_save_if" was not set or is empty, assume true (save the cache).
 */
export function getCacheSaveIf(inputCacheSaveIf: string): boolean {
  return inputCacheSaveIf === '' || /true/i.test(inputCacheSaveIf)
}

/**
 * getInputVulkanOptionalComponents validates the "optional_components" argument.
 *
 * https://vulkan.lunarg.com/doc/view/latest/windows/getting_started.html#user-content-installing-optional-components
 * list components on windows: "maintenancetool.exe list" or "installer.exe search"
 *
 * @param {string} optional_components
 * @param {string} [version] - Optional SDK version. If provided, version-specific
 *   components (e.g. com.lunarg.vulkan.kosmic, com.lunarg.vulkan.moltenvk) are
 *   only accepted if they exist for that version.
 * @return {*}  {string[]}
 */
export function getInputVulkanOptionalComponents(optionalComponents: string, version?: string): string[] {
  // the user didnt provide any optional components
  if (!optionalComponents) {
    return []
  }

  const inputComponents: string[] = optionalComponents
    .split(',')
    .map((item: string) => item.trim())
    .filter(Boolean)

  const invalidInputComponents: string[] = inputComponents.filter(
    item => isValidOptionalComponent(item, version) === false
  )
  if (invalidInputComponents.length) {
    core.info(`❌ Please remove the following invalid optional_components: ${invalidInputComponents}`)
  }

  const validInputComponents: string[] = inputComponents.filter(
    item => isValidOptionalComponent(item, version) === true
  )
  if (validInputComponents.length) {
    core.info(`✔️ Installing Optional Components: ${validInputComponents}`)
  }

  return validInputComponents
}

/**
 * Components that are valid for all SDK versions.
 *
 * These are either legacy components of old installers or components that
 * exist as optional components for every recent SDK version.
 */
const alwaysAllowedComponents: string[] = [
  'com.lunarg.vulkan.32bit',
  'com.lunarg.vulkan.sdl2',
  'com.lunarg.vulkan.glm',
  'com.lunarg.vulkan.volk',
  'com.lunarg.vulkan.vma',
  'com.lunarg.vulkan.debug32',
  'com.lunarg.vulkan.arm64',
  'com.lunarg.vulkan.x64',
  'com.lunarg.vulkan.ios',
  // macOS: the core component is required for a working SDK install
  // (since SDK 1.4.370.0 it is no longer installed by default)
  'com.lunarg.vulkan.core',
  // macOS: system wide installation of loader, ICDs and tools
  'com.lunarg.vulkan.usr',
  // components of old installers
  'com.lunarg.vulkan.thirdparty',
  'com.lunarg.vulkan.debug'
]

/**
 * Components that only exist as optional components for certain SDK versions.
 *
 * Each entry defines a version range (minVersion inclusive, maxVersion exclusive).
 */
const versionSpecificComponents: Array<{ id: string; minVersion: string; maxVersion?: string }> = [
  // KosmicKrisp was a separate optional component from SDK 1.4.335.0
  // up to (but not including) 1.4.363.0. From SDK 1.4.363.1 onwards it
  // is part of the core component.
  { id: 'com.lunarg.vulkan.kosmic', minVersion: '1.4.335.0', maxVersion: '1.4.363.0' },
  // MoltenVK became an optional component with SDK 1.4.370.0
  { id: 'com.lunarg.vulkan.moltenvk', minVersion: '1.4.370.0' }
]

/**
 * Checks if a component id is a valid optional component for the given version.
 *
 * @param {string} item - The component id to check.
 * @param {string} [version] - The SDK version. If not provided, only
 *   always-allowed components are accepted.
 * @return {*}  {boolean}
 */
export function isValidOptionalComponent(item: string, version?: string): boolean {
  if (alwaysAllowedComponents.includes(item)) {
    return true
  }

  return versionSpecificComponents.some(component => {
    if (component.id !== item) {
      return false
    }
    if (version === undefined || version === '' || !/^\d+\.\d+\.\d+\.\d+$/.test(version)) {
      return false
    }
    if (versions.compare(version, component.minVersion) < 0) {
      return false
    }
    if (component.maxVersion !== undefined && versions.compare(version, component.maxVersion) >= 0) {
      return false
    }
    return true
  })
}

/**
 * getInputSwiftshaderDestination validates the "swiftshader_destination" argument.
 *
 * @param {string} destination
 * @return {*}  {Promise<string>}
 */
function getInputSwiftshaderDestination(destination: string): string {
  // return default install locations for platform
  if (!destination || destination === '') {
    if (platform.IS_WINDOWS) {
      destination = `C:\\Swiftshader\\`
    }
    if (platform.IS_LINUX) {
      destination = `${platform.HOME_DIR}/swiftshader`
    }
    if (platform.IS_MAC) {
      destination = `${platform.HOME_DIR}/swiftshader`
    }
  }
  destination = path.normalize(destination)

  core.debug(`swiftshader_destination: ${destination}`)

  return destination
}

/**
 * getInputSwiftshaderVersion validates the "swiftshader_version" argument.
 * If "swiftshader_version" was not set or is empty, assume "latest" version.
 *
 * @param {string} requested_version
 * @return {*}  {Promise<string>}
 */
/*async function getInputSwiftshaderVersion(requested_version: string): Promise<string> {
  // if "swiftshader_version" was not set or is empty, assume "latest" version
  if (requested_version === '') {
    return 'latest'
  }

  // throw error, if requestedVersion is a crappy version number
  if (!requested_version && !validateVersion(requested_version)) {
    const availableVersions = await version_getter.get_versions_swiftshader()
    const versions = JSON.stringify(availableVersions, null, 2)

    throw new Error(
      `Invalid format of "swiftshader_version: (${requested_version}").
         Please specify a version using the format 'major.minor.build.rev'.
         The following versions are available: ${versions}.`
    )
  }

  return requested_version
}*/

/**
 * getInputLavapipeDestination validates the "lavapipe_destination" argument.
 *
 * @param {string} destination
 * @return {*}  {Promise<string>}
 */
function getInputLavapipeDestination(destination: string): string {
  // return default install locations for platform
  if (!destination || destination === '') {
    if (platform.IS_WINDOWS) {
      destination = `C:\\Lavapipe\\`
    }
    if (platform.IS_LINUX) {
      destination = `${platform.HOME_DIR}/lavapipe`
    }
    if (platform.IS_MAC) {
      destination = `${platform.HOME_DIR}/lavapipe`
    }
  }
  destination = path.normalize(destination)

  core.debug(`lavapipe_destination: ${destination}`)

  return destination
}

/**
 * getInputVersionMesa validates the "mesa_version" argument.
 * If "mesa_version" was not set or is empty, assume "latest" version.
 *
 * @param {string} requested_version
 * @return {*}  {Promise<string>}
 */
/*async function getIputLavapipeVersion(requested_version: string): Promise<string> {
  // assume "latest version", if "lavapipe_version" was not set or is empty
  if (requested_version === '') {
    requested_version = 'latest'
    return requested_version
  }

  // ensure requested_version is in a proper format
  if (!requested_version && !validateVersion(requested_version)) {
    const availableVersions = await version_getter.getVersionsLavapipe()
    const versions = JSON.stringify(availableVersions, null, 2)

    throw new Error(
      `Invalid format of "lavapipe_version: (${requested_version}").
       Please specify a version using the format 'major.minor.build.rev'.
       The following versions are available: ${versions}.`
    )
  }

  return requested_version
}*/
