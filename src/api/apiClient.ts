const BASE_URL = import.meta.env.VITE_BACKEND_URL

export async function request(url: string, options: RequestInit = {}) {
  const fullUrl = `${BASE_URL}${url}`

  const defaultHeaders = {
    'Content-Type': 'application/json',
  }

  const config = {
    ...options,
    headers: {
      ...defaultHeaders,
      ...options.headers,
    },
  }

  const response = await fetch(fullUrl, config)

  if (!response.ok) {
    const errorText = await response.text()
    throw new Error(`请求失败：${response.status} - ${errorText}`)
  }

  return response.json()
}
