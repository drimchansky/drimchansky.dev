/** The posts that had an address under `/notes/`. Add no later post: its old address never existed and stays a 404. */
export const LEGACY_NOTE_SLUGS = [
  'agent-assisted-development-flow',
  'attention-hygiene',
  'date-pickers',
  'macos-setup',
  'my-chatgpt-personalization-experience',
  'the-culture-map',
  'the-future-of-cosial-media',
  'user-focused-engineering',
  'vibe-coding-is-not-an-excuse',
  'web-components-in-the-real-world'
]

// Cloudflare Pages answers all of these for one page.
const PAGE_ENDINGS = ['/', '', '/index', '/index/', '/index.html']

/** Pairs every old address of the list and the posts below `oldRoot` with its new address below `newRoot`. */
export const getLegacyForwards = (oldRoot: string, newRoot: string) =>
  ['', ...LEGACY_NOTE_SLUGS.map(slug => `/${slug}`)].flatMap(path => [
    ...PAGE_ENDINGS.map(ending => [`${oldRoot}${path}${ending}`, `${newRoot}${path}/`] as const),
    [`${oldRoot}${path}.md`, `${newRoot}${path}.md`] as const
  ])
