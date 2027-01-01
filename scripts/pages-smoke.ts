import { type ChildProcess, execFile, spawn } from 'node:child_process'
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, symlinkSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'
import { stripVTControlCharacters } from 'node:util'
import sharp from 'sharp'

// Keep it equal to `wranglerVersion` in .github/workflows/ci.yaml, so the test runs what the deploy uses.
const WRANGLER_VERSION = '4.177.0'
const COMPATIBILITY_DATE = '2026-09-16'
const SITE_URL = 'http://localhost:4321'
const START_TIMEOUT_MS = 60_000
const STOP_TIMEOUT_MS = 15_000
const CONNECTION_REFUSED = 7
const REQUEST_TIMED_OUT = 28

const ROOT_PATH = resolve(import.meta.dirname, '..')
const DIST_PATH = join(ROOT_PATH, 'dist')

type Answer = { address: string; body: string[]; error?: string; headers: string[]; written: string }

const stop = new AbortController()
const failures: string[] = []
let checks = 0
let requests = 0
let serverPath = ''
let origin = ''
let log = ''
let isServerClosed = false

const curl = (args: string[], signal = stop.signal) =>
  new Promise<{ code: number | string; stderr: string; stdout: string }>(resolve => {
    execFile('curl', ['-q', '-sS', '--max-time', '30', ...args], { signal }, (error, stdout, stderr) =>
      resolve({ code: error?.code ?? 0, stderr: stderr.trim() || String(error), stdout })
    )
  })

const readLines = (file: string) => (existsSync(file) ? readFileSync(file, 'utf8').split('\n') : [])

const send = async (path: string, headers: string[] = [], options: string[] = []): Promise<Answer> => {
  const method = options.includes('--head') ? 'HEAD' : 'GET'
  const address = [method, path, ...headers.map(header => `(${header})`)].join(' ')
  const files = { body: join(serverPath, 'body'), headers: join(serverPath, 'headers') }
  // curl writes no file for an empty answer, so an older one would be read in its place.
  for (const file of Object.values(files)) rmSync(file, { force: true })

  const sent = headers.flatMap(header => ['-H', header])
  const output = ['-D', files.headers, '-o', files.body, '-w', 'status %{http_code}']
  const { code, stderr, stdout } = await curl([...output, ...sent, ...options, origin + path])
  stop.signal.throwIfAborted()
  if (typeof code === 'string' || code === CONNECTION_REFUSED || code === REQUEST_TIMED_OUT) {
    throw new Error(`${address}: ${stderr}`)
  }

  const lines = readLines(files.headers).map(line => line.trimEnd().replace(/^[^:]+(?=:)/, name => name.toLowerCase()))
  requests += lines.filter(line => line.startsWith('HTTP/')).length
  return { address, body: readLines(files.body), error: code ? stderr : undefined, headers: lines, written: stdout }
}

const check = ({ address, error }: Answer, expected: string, received: string, isPassed: boolean) => {
  checks++
  if (!isPassed || error) failures.push(`✗ ${address}\n    expected ${expected}\n    received ${error ?? received}`)
}

const equals = (answer: Answer, expected: string, received = answer.written) =>
  check(answer, expected, received, received === expected)

// Looks at each line by itself, as grep does. `shown` finds what the failure message quotes.
const has = (answer: Answer, lines: string[], expected: RegExp | string, shown: RegExp) => {
  const found = lines.flatMap(line => shown.exec(line)?.[0] ?? [])
  const isPassed = typeof expected === 'string' ? found.includes(expected) : lines.some(line => expected.test(line))
  check(answer, String(expected), found.join('\n             ') || `nothing like ${shown}`, isPassed)
}

const hasNo = (answer: Answer, lines: string[], forbidden: RegExp, place: string) => {
  const excerpt = new RegExp(`.{0,60}(?:${forbidden.source}).{0,60}`, forbidden.flags)
  const found = lines.flatMap(line => excerpt.exec(line)?.[0] ?? [])
  check(answer, `no ${forbidden} in ${place}`, found.join('\n             '), !found.length)
}

const HTML = 'Accept: text/html'
const MARKDOWN = 'Accept: text/markdown'
const VARIES_BY_ACCEPT = /^vary: (.*,)?\s*accept\s*(,|$)/i
const CANONICAL_HEADER = /^link: .*rel="canonical"/i

async function checkResume() {
  const html = await send('/en/resume/', [HTML], ['-f'])
  equals(html, 'status 200')
  has(html, html.headers, /^link: .*text\/markdown/i, /^link:.*/)
  has(html, html.headers, VARIES_BY_ACCEPT, /^vary:.*/)

  const markdown = await send('/en/resume/', [MARKDOWN], ['-f'])
  equals(markdown, 'status 200')
  has(markdown, markdown.headers, /^content-type: text\/markdown\s*(;|$)/i, /^content-type:.*/)
  has(markdown, markdown.headers, 'content-location: /en/resume.md', /^content-location:.*/)
  has(markdown, markdown.headers, CANONICAL_HEADER, /^link:.*/)
  has(markdown, markdown.headers, VARIES_BY_ACCEPT, /^vary:.*/)
  has(markdown, markdown.body, /^# /, /.*# .*/)
  has(markdown, markdown.headers, /^etag:\s*\S/, /^etag:.*/)

  const etag = markdown.headers.find(line => line.startsWith('etag:'))?.replace(/^etag:\s*/, '')
  const unchanged = etag
    ? await send('/en/resume.md', [`If-None-Match: ${etag}`])
    : { ...markdown, address: 'GET /en/resume.md (If-None-Match)', error: 'no answer: there is no ETag to send' }
  equals(unchanged, 'status 304')
  has(unchanged, unchanged.headers, CANONICAL_HEADER, /^link:.*/)
  hasNo(unchanged, unchanged.headers, /^vary:(.*,)?\s*accept\s*(,|$)/i, 'the headers')

  const rejected = await send('/en/resume/', ['Accept: text/html;q=0,text/markdown;q=0'])
  equals(rejected, 'status 406')
  has(rejected, rejected.headers, /^x-frame-options: DENY$/i, /^x-frame-options:.*/)
  has(rejected, rejected.headers, /^x-content-type-options: nosniff$/i, /^x-content-type-options:.*/)
}

// Pages answers a missing address with the closest 404.html up the directory tree.
async function checkMissing(paths: string[], language: RegExp, heading: RegExp) {
  for (const path of paths) {
    for (const accept of [HTML, MARKDOWN]) {
      const page = await send(path, [accept])
      equals(page, 'status 404')
      has(page, page.body, language, /<html[^>]*>?/)
      has(page, page.body, heading, /<h1.*?(<\/h1>|$)/)
    }
  }
}

// The old addresses of real posts forward in one step, although a test build has none of these posts.
async function checkForward(path: string, target: string) {
  const fields = '%{http_code} %header{access-control-allow-origin} %header{location}'
  for (const accept of [HTML, MARKDOWN]) {
    for (const method of ['--get', '--head']) {
      equals(await send(path, [accept], [method, '-w', fields]), `301 * ${target}`)
    }
  }
}

async function checkForwards() {
  for (const prefix of ['/en/notes', '/notes']) {
    for (const ending of ['', '/', '/index', '/index/', '/index.html']) {
      await checkForward(`${prefix}${ending}`, '/en/posts/')
      await checkForward(`${prefix}/date-pickers${ending}`, '/en/posts/date-pickers/')
    }
    await checkForward(`${prefix}.md`, '/en/posts.md')
    await checkForward(`${prefix}/date-pickers.md?a=1&a=2`, '/en/posts/date-pickers.md?a=1&a=2')
  }
  await checkForward('/ru/notes', '/ru/posts/')
  await checkForward('/ru/notes/the-culture-map/?a=1&a=2', '/ru/posts/the-culture-map/?a=1&a=2')
  await checkForward('/ru/notes/the-culture-map.md', '/ru/posts/the-culture-map.md')
  await checkForward('/en/no%74es/', '/en/posts/')
  await checkForward('/notes/date%2Dpickers/', '/en/notes/date%2Dpickers/')
  await checkForward('/notes/blog/', '/en/notes/blog/')
  await checkForward('/posts', '/en/posts/')
  await checkForward('/covers/notes-en.jpg?a=1&a=2', '/covers/posts-en.jpg?a=1&a=2')
  await checkForward('/covers/notes-ru.jpg?a=1&a=2', '/covers/posts-ru.jpg?a=1&a=2')
}

async function checkCover(locale: string, sharingPicture: RegExp) {
  const cover = await send(`/covers/posts-${locale}.jpg`, [], ['-w', '%{http_code} %{content_type}'])
  equals(cover, '200 image/jpeg')
  // A picture that Git LFS did not fetch is a short text file.
  const picture = await sharp(join(serverPath, 'body'))
    .metadata()
    .then(({ format, height, width }) => `${format} ${width} ${height}`, String)
  equals(cover, 'jpeg 1200 630', picture)

  const list = await send(`/${locale}/posts/`, [], ['-f'])
  equals(list, 'status 200')
  has(list, list.body, sharingPicture, /content="[^"]*" property="og:image"/)
}

async function checkPost(path: string) {
  const html = await send(path, [HTML], ['-f'])
  equals(html, 'status 200')
  has(html, html.body, `<link href="${SITE_URL}${path}" rel="canonical"`, /<link href="[^"]*" rel="canonical"/)

  const markdown = await send(path, [MARKDOWN], ['-f'])
  equals(markdown, 'status 200')
  has(markdown, markdown.headers, `content-location: ${path.slice(0, -1)}.md`, /^content-location:.*/)
  has(markdown, markdown.body, `- Canonical: ${SITE_URL}${path}`, /^- Canonical:.*?(?=\r?$)/)
}

// The Russian 404 page has no Markdown version, also when its own address is opened.
async function checkRussian404(path: string) {
  for (const accept of [HTML, MARKDOWN]) {
    const page = await send(path, [accept], ['-L', '-w', '%{http_code} %{num_redirects} %{url_effective}'])
    equals(page, `200 1 ${origin}/ru/404`)
    has(page, page.body, /<html[^>]* lang="ru"/, /<html[^>]*>?/)
    const final = page.headers.findLastIndex(line => line.startsWith('HTTP/'))
    hasNo(page, page.headers.slice(0, final), /text\/markdown/i, 'the headers of the redirect')
    hasNo(page, page.headers.slice(final), /text\/markdown/i, 'the headers of the page')
    hasNo(page, page.body, /text\/markdown|\/ru\/404\.md/, 'the page')
  }
}

// Add a new check to the function of its subject, or call a new function here.
async function runChecks() {
  await checkResume()
  await checkMissing(
    [
      '/ru/missing/',
      '/ru/posts/missing/',
      '/ru/notes/missing/',
      '/ru/notes/2026/',
      '/ru/notes/missing.md',
      '/ru/missing.md',
      '/ru/404.md'
    ],
    /<html[^>]* lang="ru"/,
    /<h1[^>]*><span[^>]*>Страница не найдена<\/span><\/h1>/
  )
  await checkMissing(
    ['/missing', '/en/missing/', '/en/posts/missing/', '/en/notes/blog/', '/en/notes/content-test/'],
    /<html[^>]* lang="en"/,
    /<h1[^>]*><span[^>]*>Page not found<\/span><\/h1>/
  )
  await checkForwards()
  await checkCover('en', /content="[^"]*\/covers\/posts-en\.jpg" property="og:image"/)
  await checkCover('ru', /content="[^"]*\/covers\/posts-ru\.jpg" property="og:image"/)
  for (const path of ['/en/posts/', '/ru/posts/', '/en/posts/content-test/', '/ru/posts/content-test/']) {
    await checkPost(path)
  }
  await checkRussian404('/ru/404.html')
  await checkRussian404('/ru/404/')
}

function startServer() {
  // Wrangler clears old files from its project folder, so it gets one of its own.
  cpSync(join(ROOT_PATH, 'package.json'), join(serverPath, 'package.json'))
  cpSync(join(ROOT_PATH, 'functions'), join(serverPath, 'functions'), { recursive: true })
  symlinkSync(join(ROOT_PATH, 'src'), join(serverPath, 'src'))

  const wrangler = ['--allow-build=esbuild', '--allow-build=workerd', `wrangler@${WRANGLER_VERSION}`]
  const date = ['--compatibility-date', COMPATIBILITY_DATE]
  const project = ['--cwd', serverPath, '--persist-to', join(serverPath, 'state')]
  // Port 0 lets the system choose, so servers that start at the same moment do not pick the same one.
  const address = ['--ip', '127.0.0.1', '--port', '0', '--inspector-port', '0']
  const server = spawn('pnpm', ['dlx', ...wrangler, 'pages', 'dev', DIST_PATH, ...project, ...address, ...date], {
    cwd: ROOT_PATH,
    // Only without a terminal does pnpm pass a stop signal on to Wrangler and wait for its end.
    detached: true,
    env: { ...process.env, TMPDIR: serverPath, WRANGLER_WRITE_LOGS: 'false' },
    stdio: ['ignore', 'pipe', 'pipe']
  })
  for (const stream of [server.stdout, server.stderr]) stream.setEncoding('utf8').on('data', text => (log += text))
  server.once('error', error => {
    isServerClosed = server.pid === undefined
    stop.abort(error)
  })
  server.once('close', () => {
    isServerClosed = true
    stop.abort(new Error('The server stopped by itself'))
  })
  return server
}

async function waitUntilReady() {
  const timeout = setTimeout(
    () => stop.abort(new Error(`The server was not ready after ${START_TIMEOUT_MS / 1000} seconds`)),
    START_TIMEOUT_MS
  ).unref()
  for (let isReady = false; !isReady; await delay(100)) {
    stop.signal.throwIfAborted()
    origin = /Ready on (http:\/\/127\.0\.0\.1:\d+)\s/.exec(stripVTControlCharacters(log))?.[1] ?? ''
    isReady = origin !== '' && (await curl(['-f', '-o', '/dev/null', `${origin}/llms.txt`])).code === 0
  }
  clearTimeout(timeout)
}

async function stopServer(server: ChildProcess) {
  server.kill()
  for (const deadline = Date.now() + STOP_TIMEOUT_MS; Date.now() < deadline; await delay(100)) {
    if (!isServerClosed) continue
    if (!origin || (await curl([origin], AbortSignal.timeout(1000))).code === CONNECTION_REFUSED) return
  }
  server.stdout?.destroy()
  server.stderr?.destroy()
  server.unref()
  throw new Error(`The server did not stop. Process ${server.pid}, address ${origin}, folder ${serverPath}`)
}

async function main() {
  const marker = `(${SITE_URL}/en/posts/content-test.md)`
  if (!readLines(join(DIST_PATH, 'llms.txt')).some(line => line.includes(marker))) {
    console.error(`dist/llms.txt is missing or has no link ${marker}, so there is no test build. Make one first:`)
    console.error(`  TESTING=true SITE_URL=${SITE_URL} pnpm exec astro build`)
    return false
  }

  for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP']) {
    process.on(signal, () => stop.abort(new Error(`Interrupted by ${signal}`)))
  }
  const problems: string[] = []
  const report = (error: unknown) => problems.push(`✗ ${error instanceof Error ? error.message : String(error)}`)

  let server: ChildProcess | undefined
  try {
    serverPath = mkdtempSync(join(tmpdir(), 'pages-smoke-'))
    server = startServer()
    await waitUntilReady()
    await runChecks()
  } catch (error) {
    report(error)
  }
  try {
    if (server) await stopServer(server)
    rmSync(serverPath, { force: true, recursive: true })
  } catch (error) {
    report(error)
  }

  const isPassed = !failures.length && !problems.length
  if (!isPassed) console.error([log, ...failures, ...problems].join('\n'))
  console.log(`${checks - failures.length} of ${checks} checks passed in ${requests} requests`)
  return isPassed
}

process.exitCode = (await main()) ? 0 : 1
