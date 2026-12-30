/** The test books are too few to scroll. Repeats them in the HTML of the bookshelf and gives each copy its own number. */
export const repeatBooks = (html: string) => {
  const end = '</section>'
  const start = html.indexOf('<section')
  const stop = html.lastIndexOf(end) + end.length
  let index = 0
  const list = html
    .slice(start, stop)
    .repeat(10)
    .replace(/<li(?=[^>]* data-type=)/g, tag => `${tag} data-index="${index++}"`)

  return html.slice(0, start) + list + html.slice(stop)
}
