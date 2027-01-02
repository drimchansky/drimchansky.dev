import type { Locator } from '@playwright/test'

export const getBrokenWords = (locator: Locator) =>
  locator.evaluate(element => {
    const broken: string[] = []
    const texts = document.createTreeWalker(element, NodeFilter.SHOW_TEXT)
    while (texts.nextNode()) {
      const text = texts.currentNode as Text
      // A web address may break anywhere.
      if (!text.parentElement!.checkVisibility() || /^https?:\/\/\S+$/.test(text.data)) continue

      for (const { 0: word, index } of text.data.matchAll(/\p{L}+/gu)) {
        const range = document.createRange()
        range.setStart(text, index)
        range.setEnd(text, index + word.length)
        const lines = [...range.getClientRects()].filter(({ width }) => width > 0).map(({ top }) => Math.round(top))
        if (new Set(lines).size > 1) broken.push(word)
      }
    }

    return broken
  })
