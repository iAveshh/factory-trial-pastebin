import { PostgreSqlContainer, type StartedPostgreSqlContainer } from "@testcontainers/postgresql"
import pg from "pg"
import { afterAll, beforeAll, describe, expect, it } from "vitest"

const IMAGE = "postgres:16.16@sha256:ecbbbb0453093dc78b6b392958709fe7a7c631c1e860f0123ef4938c2c5246ea"

describe("self-started Postgres container", () => {
  let container: StartedPostgreSqlContainer | undefined

  beforeAll(async () => {
    container = await new PostgreSqlContainer(IMAGE).start()
  }, 120_000)

  afterAll(async () => {
    await container?.stop()
  }, 120_000)

  it("answers select 1", async () => {
    const client = new pg.Client({ connectionString: container!.getConnectionUri() })
    await client.connect()
    try {
      const result = await client.query<{ one: number }>("select 1 as one")
      expect(result.rows[0]?.one).toBe(1)
    } finally {
      await client.end()
    }
  }, 120_000)
})
