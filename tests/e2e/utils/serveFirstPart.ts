import type { AddressInfo } from 'node:net'

import { once } from 'node:events'
import { createServer } from 'node:http'

/** Serves a page up to its first `end` and never sends the rest, like a stalled connection. */
export const serveFirstPart = async (html: string, end: string) => {
  const firstPart = html.slice(0, html.indexOf(end) + end.length)
  const server = createServer(({ url }, response) => {
    if (url !== '/') return response.writeHead(404).end()

    return response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }).write(firstPart)
  })
  await once(server.listen(0, 'localhost'), 'listening')

  return {
    stop: () => {
      server.close()
      server.closeAllConnections()
    },
    url: `http://localhost:${(server.address() as AddressInfo).port}/`
  }
}
