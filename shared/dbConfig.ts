export interface DbConfig {
  host: string
  port: number
  database: string
}

export function readDbConfigFromEnv(env: Record<string, string | undefined> = process.env): DbConfig {
  const value = env.FACTORY_DB_URL
  if (!value) throw new Error("FACTORY_DB_URL is not set")
  return parseDbUrl(value)
}

/** Parse a Postgres URL into host, port and database. Error messages never include the input (it holds a password). */
export function parseDbUrl(url: string): DbConfig {
  let u: URL
  try {
    u = new URL(url)
  } catch {
    throw new Error("FACTORY_DB_URL is not a valid URL")
  }
  if (u.protocol !== "postgres:" && u.protocol !== "postgresql:") {
    throw new Error("FACTORY_DB_URL must use the postgres:// or postgresql:// scheme")
  }
  const host = u.hostname.replace(/^\[|\]$/g, "")
  if (!host) throw new Error("FACTORY_DB_URL has no host")
  const port = u.port ? Number(u.port) : 5432
  let database: string
  try {
    database = decodeURIComponent(u.pathname.slice(1))
  } catch {
    throw new Error("FACTORY_DB_URL has an invalid database name")
  }
  if (!database) throw new Error("FACTORY_DB_URL has no database name")
  return { host, port, database }
}
