
import axios from 'axios'

const serverUrl = 'http://localhost:1000/api'

const api = axios.create({
  baseURL: serverUrl,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json'
  }
})

export default api
