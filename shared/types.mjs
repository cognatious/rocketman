/** @typedef {'idle' | 'recording' | 'replaying' | 'testing'} RocketMode */

/**
 * @typedef {Object} RocketStep
 * @property {string} id
 * @property {'navigate' | 'click' | 'type' | 'select' | 'wait' | 'assert' | 'screenshot'} type
 * @property {string} [url]
 * @property {string} [selector]
 * @property {string} [value]
 * @property {string} [text]
 * @property {string} [ariaLabel]
 * @property {string} [name]
 * @property {number} [ms]
 * @property {boolean} [optional]
 * @property {string} [assertion] - for E2E: visible | text | url
 * @property {string} [expected]
 */

/**
 * @typedef {Object} RocketWorkflow
 * @property {string} id
 * @property {string} name
 * @property {string} [description]
 * @property {'rpa' | 'e2e'} kind
 * @property {RocketStep[]} steps
 * @property {string} createdAt
 * @property {string} [updatedAt]
 */

/**
 * @typedef {Object} TestRunResult
 * @property {boolean} ok
 * @property {number} passed
 * @property {number} failed
 * @property {number} duration
 * @property {Array<{ title: string; ok: boolean; error?: string }>} results
 */

export const ROCKET_SERVER_PORT = 3947;
export const ROCKET_CDP_PORT = 9229;
export const ROCKET_APP_URL = process.env.ROCKET_APP_URL ?? "https://rocketman-nine.vercel.app";
