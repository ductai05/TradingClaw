import type { AxiosAdapter, AxiosResponse, InternalAxiosRequestConfig } from "axios"

import { apiClient } from "@/lib/api-client"

export const originalApiAdapter = apiClient.defaults.adapter

export function createApiResponse<T>(
  config: InternalAxiosRequestConfig,
  data: T,
  status = 200,
): AxiosResponse<T> {
  return {
    config,
    data,
    headers: {},
    status,
    statusText: status >= 400 ? "Error" : "OK",
  }
}

export function installApiMock<T>(
  handler: (config: InternalAxiosRequestConfig) => T | Promise<T>,
) {
  const adapter: AxiosAdapter = async (config) => {
    const data = await handler(config)
    return createApiResponse(config, data)
  }
  apiClient.defaults.adapter = adapter
  return adapter
}

export function restoreApiMock() {
  apiClient.defaults.adapter = originalApiAdapter
}
