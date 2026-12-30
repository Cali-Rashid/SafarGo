import { sampleAccounts } from './mock/data'
import { createMockApi } from './mock/mockApi'
import type { Api } from './types'

/**
 * The interface currently runs against the in-browser sample so the full demo
 * remains usable while the API contract is wired into this adapter.
 */
export const api: Api = createMockApi()
export const usingSampleData = true
export { sampleAccounts }

export * from './types'
