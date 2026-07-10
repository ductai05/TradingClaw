import { api } from '@/lib/api-client'

export interface ApiAdapter {
  get<T>(url: string, params?: Record<string, unknown>): Promise<T>
  post<T>(url: string, body?: unknown): Promise<T>
  put<T>(url: string, body?: unknown): Promise<T>
  delete<T>(url: string): Promise<T>
}

export const apiAdapter: ApiAdapter = {
  get: async <T>(url: string, params?: Record<string, unknown>) => {
    return api.get<T>(url, { params })
  },
  post: async <T>(url: string, body?: unknown) => {
    return api.post<T>(url, body)
  },
  put: async <T>(url: string, body?: unknown) => {
    return api.put<T>(url, body)
  },
  delete: async <T>(url: string) => {
    return api.delete<T>(url)
  },
}
