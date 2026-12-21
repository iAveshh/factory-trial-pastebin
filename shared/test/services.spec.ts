import pg from "pg";
import { describe, expect, it } from "vitest";

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable ${name}`);
  }
  return value;
}

describe("factory services", () => {
  it("reaches Postgres", async () => {
    const url = requireEnv("FACTORY_DB_URL");
    console.log("services: read FACTORY_DB_URL");
    const client = new pg.Client({ connectionString: url });
    await client.connect();
    try {
      const result = await client.query("select 1 as one");
      expect(result.rows[0].one).toBe(1);
    } finally {
      await client.end();
    }
  });

  it("reaches the Pub/Sub emulator", async () => {
    const host = requireEnv("FACTORY_EVENTS_PUBSUB_HOST");
    const project = requireEnv("FACTORY_EVENTS_PROJECT");
    console.log("services: read FACTORY_EVENTS_PUBSUB_HOST and FACTORY_EVENTS_PROJECT");
    const base = `http://${host}/v1/projects/${project}`;
    const put = await fetch(`${base}/topics/pastes-created`, { method: "PUT" });
    if (put.status !== 200 && put.status !== 409) {
      throw new Error(`Creating topic failed with status ${put.status}`);
    }
    const list = await fetch(`${base}/topics`);
    expect(list.status).toBe(200);
    const body = (await list.json()) as { topics?: { name: string }[] };
    expect(body.topics).toContainEqual({
      name: `projects/${project}/topics/pastes-created`,
    });
  });

  it("requireEnv names the missing variable", () => {
    const name = "FACTORY_TEST_UNSET_VAR";
    const saved = process.env[name];
    try {
      delete process.env[name];
      expect(() => requireEnv(name)).toThrow(/FACTORY_TEST_UNSET_VAR/);
      process.env[name] = "";
      expect(() => requireEnv(name)).toThrow(/FACTORY_TEST_UNSET_VAR/);
    } finally {
      if (saved === undefined) delete process.env[name];
      else process.env[name] = saved;
    }
  });
});
