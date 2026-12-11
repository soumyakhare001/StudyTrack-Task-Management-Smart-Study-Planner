
import axios from 'axios'

export const API_BASE_URL = 'https://studytrack-backend-qntm.onrender.com/api'

const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json'
  }
})

export default api
