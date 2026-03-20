import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import api from '@/services/api'

export function useDocuments() {
  return useQuery({
    queryKey: ['documents'],
    queryFn: async () => {
      const response = await api.get('/documents')
      return response.data
    }
  })
}

export function useUploadDocument() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData()
      formData.append('file', file)

      const response = await api.post('/documents/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      })
      return response.data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['documents'] })
      toast.success('Document uploaded successfully')
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.detail || 'Upload failed')
    }
  })
}

export function useDeleteDocument() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/documents/${id}`)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['documents'] })
      toast.success('Document deleted')
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.detail || 'Delete failed')
    }
  })
}

export function useDocument(id: string) {
  return useQuery({
    queryKey: ['document', id],
    queryFn: async () => {
      const response = await api.get(`/documents/${id}`)
      return response.data
    },
    enabled: !!id
  })
}

export function useCreateSigningLink() {
  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: any }) => {
      const response = await api.post(`/documents/${id}/signing-link`, data)
      return response.data
    },
    onSuccess: (data) => {
      toast.success('Signing link created!')
      return data
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.detail || 'Failed to create link')
    }
  })
}

export function useAuditLogs(id: string) {
  return useQuery({
    queryKey: ['audit', id],
    queryFn: async () => {
      const response = await api.get(`/documents/${id}/audit`)
      return response.data
    },
    enabled: !!id
  })
}