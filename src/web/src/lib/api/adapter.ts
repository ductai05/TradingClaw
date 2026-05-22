import { http } from './client'

export interface ApiAdapter {
  get<T>(url: string, params?: Record<string, unknown>): Promise<T>
  post<T>(url: string, body?: unknown): Promise<T>
  put<T>(url: string, body?: unknown): Promise<T>
  delete<T>(url: string): Promise<T>
}

export const apiAdapter: ApiAdapter = {
  get: async <T>(url: string, params?: Record<string, unknown>) => {
    const res = await http.get<T>(url, { params })
    return res.data
  },
  post: async <T>(url: string, body?: unknown) => {
    const res = await http.post<T>(url, body)
    return res.data
  },
  put: async <T>(url: string, body?: unknown) => {
    const res = await http.put<T>(url, body)
    return res.data
  },
  delete: async <T>(url: string) => {
    const res = await http.delete<T>(url)
    return res.data
  },
}
