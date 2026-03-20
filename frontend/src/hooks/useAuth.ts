import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import api from '@/services/api'
import { useAuthStore } from '@/store/authStore'

export function useLogin() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { setUser, setTokens } = useAuthStore()

  return useMutation({
    mutationFn: async (credentials: { email: string; password: string }) => {
      const response = await api.post('/auth/login', credentials)
      return response.data
    },
    onSuccess: (data) => {
      setUser(data.user)
      setTokens(data.access_token, data.refresh_token)
      queryClient.setQueryData(['user'], data.user)
      toast.success('Welcome back!')
      navigate('/dashboard')
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.detail || 'Login failed')
    }
  })
}

export function useRegister() {
  const navigate = useNavigate()

  return useMutation({
    mutationFn: async (data: { email: string; password: string; full_name: string }) => {
      const response = await api.post('/auth/register', data)
      return response.data
    },
    onSuccess: () => {
      toast.success('Account created! Please check your email to verify.')
      navigate('/login')
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.detail || 'Registration failed')
    }
  })
}

export function useLogout() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { logout, refreshToken } = useAuthStore()

  return useMutation({
    mutationFn: async () => {
      if (refreshToken) {
        await api.post('/auth/logout', {}, {
          headers: { Authorization: `Bearer ${refreshToken}` }
        })
      }
    },
    onSuccess: () => {
      logout()
      queryClient.clear()
      toast.success('Logged out successfully')
      navigate('/login')
    },
    onError: () => {
      logout()
      queryClient.clear()
      navigate('/login')
    }
  })
}

export function useUser() {
  return useQuery({
    queryKey: ['user'],
    queryFn: async () => {
      const response = await api.get('/auth/me')
      return response.data
    },
    staleTime: 5 * 60 * 1000 // 5 minutes
  })
}