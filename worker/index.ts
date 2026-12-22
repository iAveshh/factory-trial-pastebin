import { WorkerError } from "./common.js"
import { ParseError, parseExpiration, parseSize } from "../shared/parsers.js"
import { VERSION } from "../shared/constants.js"

import { handleOptions, corsWrapResponse } from "./handlers/handleCors.js"
import { handlePostOrPut } from "./handlers/handleWrite.js"
import { handleGet } from "./handlers/handleRead.js"
import { handleDelete } from "./handlers/handleDelete.js"
import { cleanExpiredInR2 } from "./storage/storage.js"
import { handleLiveSocket } from "./live.js"
import { LIVE_WS_PATH_PREFIX } from "../shared/live.js"

export { LiveChannel } from "./live.js"

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    return await handleRequest(request, env, ctx)
  },

  // eslint-disable-next-line @typescript-eslint/require-await
  async scheduled(controller: ScheduledController, env, ctx) {
    ctx.waitUntil(cleanExpiredInR2(env, controller))
  },
} satisfies ExportedHandler<Env>

async function handleRequest(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
  try {
    if (new URL(request.url).pathname.startsWith(LIVE_WS_PATH_PREFIX)) {
      // a WebSocket upgrade response must be returned untouched
      return await handleLiveSocket(request, env)
    } else if (request.method === "OPTIONS") {
      return handleOptions(request)
    } else {
      const response = await handleNormalRequest(request, env, ctx)
      if (response.status !== 302 && response.status !== 404 && response.headers !== undefined) {
        // because Cloudflare do not allow modifying redirect headers
        response.headers.set("Access-Control-Allow-Origin", "*")
      }
      return response
    }
  } catch (e) {
    if (e instanceof ParseError) {
      return corsWrapResponse(new Response(`Error 400: ${e.message}\n`, { status: 400 }))
    } else if (e instanceof WorkerError) {
      return corsWrapResponse(
        new Response(`Error ${e.statusCode}: ${e.message}\n`, {
          status: e.statusCode,
        }),
      )
    } else {
      const err = e as Error
      console.error(err.stack)
      return corsWrapResponse(new Response(`Error 500: ${err.message}\n`, { status: 500 }))
    }
  }
}

const JSON_NO_STORE_HEADERS = { "Content-Type": "application/json", "Cache-Control": "no-store" }

const BYTE_COUNT_MAX_BYTES = 1048576

// counts chunk by chunk so that an oversized body is never held in memory
async function countBodyBytes(body: ReadableStream<Uint8Array> | null): Promise<number> {
  if (body === null) return 0
  const reader = body.getReader()
  let total = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) return total
    total += value.byteLength
    if (total > BYTE_COUNT_MAX_BYTES) {
      await reader.cancel()
      throw new WorkerError(413, `body exceeds ${BYTE_COUNT_MAX_BYTES} bytes`)
    }
  }
}

async function handleNormalRequest(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
  // TODO: support HEAD method
  if (request.method === "GET" && new URL(request.url).pathname === "/health") {
    return new Response(JSON.stringify({ status: "ok", version: VERSION }), {
      status: 200,
      headers: JSON_NO_STORE_HEADERS,
    })
  }
  if (request.method === "GET" && new URL(request.url).pathname === "/version") {
    return new Response(JSON.stringify({ version: VERSION }), {
      status: 200,
      headers: JSON_NO_STORE_HEADERS,
    })
  }
  if (request.method === "GET" && new URL(request.url).pathname === "/ping") {
    return new Response("pong", {
      status: 200,
      headers: { "Content-Type": "text/plain;charset=UTF-8", "Cache-Control": "no-store" },
    })
  }
  if (request.method === "GET" && new URL(request.url).pathname === "/limits") {
    const maxExpirationSeconds = parseExpiration(env.MAX_EXPIRATION)
    const maxPasteBytes = parseSize(env.R2_MAX_ALLOWED)
    if (maxExpirationSeconds === null || maxPasteBytes === null) {
      throw new WorkerError(500, "server limits are misconfigured")
    }
    return new Response(JSON.stringify({ maxExpirationSeconds, maxPasteBytes }), {
      status: 200,
      headers: JSON_NO_STORE_HEADERS,
    })
  }
  if (request.method === "POST" && new URL(request.url).pathname === "/api/byte-count") {
    const bytes = await countBodyBytes(request.body)
    return new Response(JSON.stringify({ bytes }), {
      status: 200,
      headers: JSON_NO_STORE_HEADERS,
    })
  }
  if (request.method === "POST") {
    return await handlePostOrPut(request, env, ctx, false)
  } else if (request.method === "GET") {
    return await handleGet(request, env, ctx, false)
  } else if (request.method === "HEAD") {
    return await handleGet(request, env, ctx, true)
  } else if (request.method === "DELETE") {
    return await handleDelete(request, env, ctx)
  } else if (request.method === "PUT") {
    return await handlePostOrPut(request, env, ctx, true)
  } else {
    return new Response(`method ${request.method} not allowed`, {
      status: 405,
      headers: {
        Allow: "GET, HEAD, PUT, POST, DELETE, OPTION",
      },
    })
  }
}
