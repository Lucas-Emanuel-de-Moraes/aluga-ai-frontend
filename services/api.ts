import AsyncStorage from '@react-native-async-storage/async-storage'
import axios from 'axios'
const apiBaseUrl = process.env.EXPO_PUBLIC_API
const api = axios.create({
  baseURL: apiBaseUrl,
  timeout: 15000,
})
api.interceptors.request.use(
  async (config) => {
    const dataUser = await AsyncStorage.getItem('@app/aluga-ai')
    if (dataUser) {
      const tempUser = JSON.parse(dataUser)
      config.headers.authorization = tempUser.access_token
      config.headers.token = tempUser.access_token
    }
    return config
  },
  (error) => {
    return Promise.reject(error)
  },
)
export default api
