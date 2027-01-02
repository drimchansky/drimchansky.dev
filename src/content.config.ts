import { defineCollection } from 'astro:content'
import { glob } from 'astro/loaders'
import { z } from 'astro/zod'

const resumeCollection = defineCollection({
  loader: glob({
    base: './src/content/resume',
    pattern: '**/*.md'
  }),
  schema: z.object({
    company: z.string(),
    companyLink: z.string(),
    dateEnd: z.date().optional(),
    dateStart: z.date(),
    location: z.object({
      country: z.string(),
      type: z.enum(['on-site', 'remote', 'hybrid'])
    }),
    position: z.string()
  })
})

const generalCollection = defineCollection({
  loader: glob({
    base: './src/content/general',
    pattern: '**/*.md'
  })
})

const postsCollection = defineCollection({
  loader: glob({
    base: './src/content/posts',
    pattern: '**/*.{md,mdx}'
  }),
  schema: z.object({
    description: z.string().optional(),
    isDraft: z.boolean().optional(),
    isTestOnly: z.boolean().optional(),
    isUntranslated: z.boolean().optional(),
    lastModified: z.date().optional(),
    publishingDate: z.date(),
    title: z.string()
  })
})

const booksCollection = defineCollection({
  loader: glob({
    base: './src/content/books',
    pattern: '**/*.md'
  }),
  schema: z.object({
    author: z.object({ en: z.string(), ru: z.string() }),
    cover: z.string(),
    dateFinished: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .nullable(),
    description: z.object({ en: z.string().optional(), ru: z.string().optional() }).optional(),
    isTestOnly: z.boolean().optional(),
    language: z.enum(['en', 'ru']),
    rating: z.number().min(0.5).max(5).nullable(),
    skipped: z.boolean().optional(),
    title: z.object({ en: z.string(), ru: z.string() }),
    type: z.enum(['fiction', 'non-fiction'])
  })
})

// A copy of a post from X, for both languages. The file is named after the number of the post, so a post has one copy.
const xPostsCollection = defineCollection({
  loader: glob({
    base: './src/content/x-posts',
    generateId: ({ entry }) => {
      const id = /^([1-9]\d*)\.md$/.exec(entry)?.[1]
      if (!id) throw new Error(`x-posts/${entry} is not named after a post on X, as in "1234567890.md"`)
      return id
    },
    pattern: '**/*.{md,mdx}'
  }),
  schema: ({ image }) => {
    const picture = z.strictObject({
      description: z.string().trim().min(1),
      // Checked before Astro reads the picture, so no address of another site and no other folder gets through.
      file: z.preprocess((file, { addIssue }) => {
        if (typeof file !== 'string' || !/^\.\/[\w-]+\.(jpe?g|png|webp)$/.test(file)) {
          addIssue('Use a JPEG, PNG or WebP file next to the entry, as in "./picture.jpg"')
        }
        return file
      }, image())
    })

    return z.strictObject({
      date: z.date(),
      images: z.array(picture).min(1).optional(),
      isTestOnly: z.boolean().optional(),
      language: z.enum(['en', 'ru']),
      quotedPost: z
        .string()
        .regex(
          /^https:\/\/x\.com\/\w+\/status\/\d+$/,
          'Use the address of a post, as in "https://x.com/name/status/123"'
        )
        .optional(),
      videoStill: picture.optional()
    })
  }
})

export const collections = {
  books: booksCollection,
  general: generalCollection,
  posts: postsCollection,
  resume: resumeCollection,
  xPosts: xPostsCollection
}
