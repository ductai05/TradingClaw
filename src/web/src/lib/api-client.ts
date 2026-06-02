import axios, { type AxiosRequestConfig } from 'axios'
import { normalizeApiError } from './api-errors'

export type ApiAuthTokenProvider = () =>
  | string
  | null
  | undefined
  | Promise<string | null | undefined>

export type ApiUnauthorizedHandler = () => void | Promise<void>

let authTokenProvider: ApiAuthTokenProvider | null = null
let unauthorizedHandler: ApiUnauthorizedHandler | null = null

export function setApiAuthTokenProvider(provider: ApiAuthTokenProvider | null) {
  authTokenProvider = provider
}

export function setApiUnauthorizedHandler(handler: ApiUnauthorizedHandler | null) {
  unauthorizedHandler = handler
}

async function getAuthToken() {
  if (!authTokenProvider) return null
  const token = await authTokenProvider()
  return token?.trim() || null
}

function requiredApiBaseUrl() {
  const value = import.meta.env.VITE_API_URL?.trim()
  if (!value) {
    throw new Error("VITE_API_URL is required for frontend API calls.")
  }
  return value
}

export const apiClient = axios.create({
  baseURL: requiredApiBaseUrl(),
  timeout: 8000,
})

apiClient.interceptors.request.use(async (config) => {
  const token = await getAuthToken()
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const normalized = normalizeApiError(error)
    if ((normalized.code === 'unauthorized' || normalized.code === 'forbidden') && unauthorizedHandler) {
      await unauthorizedHandler()
    }
    return Promise.reject(normalized)
  },
)

export const api = {
  async request<T>(config: AxiosRequestConfig) {
    const response = await apiClient.request<T>(config)
    return response.data
  },
  async get<T>(url: string, config?: AxiosRequestConfig) {
    const response = await apiClient.get<T>(url, config)
    return response.data
  },
  async post<T>(url: string, body?: unknown, config?: AxiosRequestConfig) {
    const response = await apiClient.post<T>(url, body, config)
    return response.data
  },
  async put<T>(url: string, body?: unknown, config?: AxiosRequestConfig) {
    const response = await apiClient.put<T>(url, body, config)
    return response.data
  },
  async patch<T>(url: string, body?: unknown, config?: AxiosRequestConfig) {
    const response = await apiClient.patch<T>(url, body, config)
    return response.data
  },
  async delete<T>(url: string, config?: AxiosRequestConfig) {
    const response = await apiClient.delete<T>(url, config)
    return response.data
  },
}
