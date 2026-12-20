import { PASSWD_SEP } from "../../shared/constants.js"
import { parseExpiration, parseExpirationReadable, parseSize } from "../../shared/parsers.js"
import { verifyExpiration as verifyExpirationShared } from "../../shared/verify.js"

export function getMaxExpirationSeconds(config: Env): number {
  return parseExpiration(config.MAX_EXPIRATION)!
}

export function getMaxExpirationReadable(config: Env): string {
  return parseExpirationReadable(config.MAX_EXPIRATION)!
}

export { ErrorWithTitle } from "./errors.js"

export function verifyFileSize(
  size: number,
  config: Env,
  max: number | null = parseSize(config.R2_MAX_ALLOWED),
): [boolean, string] {
  if (max === null || size <= max) return [true, ""]
  return [false, `File too large (${formatSize(size)} > ${formatSize(max)})`]
}

export function formatDaysLeft(expiry: Date, now: Date): string | null {
  const day = 86_400_000
  const ms = expiry.getTime() - now.getTime()
  if (ms < 0) return null
  if (ms < day) return "today"
  const n = Math.floor(ms / day)
  return `in ${n} day${n === 1 ? "" : "s"}`
}

export function formatSize(size: number): string {
  if (!size) return "0 Bytes"
  if (size === 1) return "1 Byte"
  if (size < 1024) {
    return `${size} Bytes`
  } else if (size / 1024 < 1023.95) {
    return `${(size / 1024).toFixed(1)} KB`
  } else if (size < 1024 * 1024 * 1024) {
    return `${Number((size / 1024 / 1024).toFixed(2))} MB`
  } else if (size < 1024 * 1024 * 1024 * 1024) {
    return `${Number((size / 1024 / 1024 / 1024).toFixed(2))} GB`
  } else if (size < 1024 ** 5) {
    return `${Number((size / 1024 / 1024 / 1024 / 1024).toFixed(2))} TB`
  } else {
    return `${Number((size / 1024 ** 5).toFixed(2))} PB`
  }
}

export function verifyExpiration(expiration: string, config: Env): [boolean, string] {
  return verifyExpirationShared(expiration, getMaxExpirationSeconds(config))
}

export function verifyManageUrl(url: string, config: Env): [boolean, string] {
  try {
    const url_parsed = new URL(url)
    if (url_parsed.origin !== config.DEPLOY_URL) {
      return [false, `URL should start with ${config.DEPLOY_URL}`]
    } else if (!url_parsed.pathname.includes(PASSWD_SEP)) {
      return [false, `URL should contain a colon after the paste name`]
    } else {
      return [true, ""]
    }
  } catch (e) {
    if (e instanceof TypeError) {
      return [false, "Invalid manage URL"]
    } else {
      throw e
    }
  }
}
