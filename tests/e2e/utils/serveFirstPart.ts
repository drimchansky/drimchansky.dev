import type { APIRequestContext } from '@playwright/test'
import type { AddressInfo } from 'node:net'

import { once } from 'node:events'
import { createServer } from 'node:http'

type Options = {
  /** The address of the page on the server. */
  path?: string
  /** Loads styles, scripts and images from the tested site. Without it, the server holds only the page. */
  request?: APIRequestContext
}

/** Serves a page up to its first `end` and holds the rest until `finish`, like a slow connection. */
export const serveFirstPart = async (html: string, end: string, { path = '/', request }: Options = {}) => {
  const cut = html.indexOf(end) + end.length
  let finish = () => {}
  const isFinished = new Promise<void>(resolve => {
    finish = resolve
  })

  const server = createServer(async ({ url = '' }, response) => {
    if (url.split('?')[0] !== path) {
      if (!request) return response.writeHead(404).end()

      try {
        const file = await request.get(url)
        return response
          .writeHead(file.status(), { 'Content-Type': file.headers()['content-type'] ?? '' })
          .end(await file.body())
      } catch {
        // The test can end while a cover is still loading.
        return response.destroy()
      }
    }

    response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }).write(html.slice(0, cut))
    await isFinished
    return response.end(html.slice(cut))
  })
  await once(server.listen(0, 'localhost'), 'listening')

  return {
    finish,
    stop: () => {
      server.close()
      server.closeAllConnections()
    },
    url: `http://localhost:${(server.address() as AddressInfo).port}${path}`
  }
}
