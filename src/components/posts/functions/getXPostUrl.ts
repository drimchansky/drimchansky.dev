import { X_ACCOUNT } from '@/shared/constants'

/** The address of a post on X, which a copy is named after. */
export const getXPostUrl = (id: string) => `https://x.com/${X_ACCOUNT}/status/${id}`
