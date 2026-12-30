import type { AddressInfo } from 'node:net'

import { once } from 'node:events'
import { createServer } from 'node:http'

type Options = {
  /** The address of the page on the server. */
  path?: string
  /** Where styles, scripts and images come from. Without it, the server holds only the page. */
  site?: string
}

/** Serves a page up to its first `end` and holds the rest until `finish`, like a slow connection. */
export const serveFirstPart = async (html: string, end: string, { path = '/', site }: Options = {}) => {
  const cut = html.indexOf(end) + end.length
  let finish = () => {}
  const isFinished = new Promise<void>(resolve => {
    finish = resolve
  })

  const server = createServer(async ({ url = '' }, response) => {
    if (url.split('?')[0] !== path) {
      if (!site) return response.writeHead(404).end()

      const file = await fetch(site + url)
      return response
        .writeHead(file.status, { 'Content-Type': file.headers.get('content-type') ?? '' })
        .end(Buffer.from(await file.arrayBuffer()))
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
