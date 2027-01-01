/** Whether `/posts/<slug>/` is a view of several posts: the blog posts or the posts of one year. */
export const isPostsView = (slug: string) => slug === 'blog' || /^\d{4}$/.test(slug)
