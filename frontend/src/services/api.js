
import axios from 'axios'

const api = axios.create({
  baseURL: 'http://127.0.0.1:8001/api',
  headers: {
    Accept: 'application/json',
  },
})

// Mengatur token autentikasi dan jenis data
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('lensaku_token')

  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }

  if (config.data instanceof FormData) {
    delete config.headers['Content-Type']
  } else if (config.data && !config.headers['Content-Type']) {
    config.headers['Content-Type'] = 'application/json'
  }

  return config
})

export default api
