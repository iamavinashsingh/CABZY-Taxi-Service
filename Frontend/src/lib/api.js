import axios from 'axios'

const baseURL = import.meta.env.VITE_BASE_URL || 'http://localhost:3000'

export const api = axios.create({
  baseURL,
  timeout: 20000,
  withCredentials: true,
})

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token && token !== 'null' && token !== 'undefined') {
    config.headers = config.headers || {}
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

export const TOKEN_KEY = 'token'
export const ROLE_KEY = 'cabzy_role'

export function persistSession(token, role) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token)
  }
  if (role) {
    localStorage.setItem(ROLE_KEY, role)
  }
}

export function clearSession() {
  localStorage.removeItem(TOKEN_KEY)
  localStorage.removeItem(ROLE_KEY)
  localStorage.removeItem('captain-token')
}

export function getStoredToken() {
  const token = localStorage.getItem(TOKEN_KEY)
  if (!token || token === 'null' || token === 'undefined') return null
  return token
}
