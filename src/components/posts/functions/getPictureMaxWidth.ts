import type { ImageMetadata } from 'astro'

/**
 * The CSS width at which a tall picture is as high as the window. Zooming in makes the window low, so the picture can
 * always be 320px high. A wide picture has no such width and fills the column.
 */
export const getPictureMaxWidth = ({ height, width }: Pick<ImageMetadata, 'height' | 'width'>) =>
  height > width ? `calc(${(width / height).toFixed(4)} * max(100svh, 320px))` : undefined
