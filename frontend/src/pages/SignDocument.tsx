import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { useQuery, useMutation } from '@tanstack/react-query'
import axios from 'axios'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { PDFViewer } from '@/components/PDFViewer'
import { SignatureCanvas } from '@/components/SignatureCanvas'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { toast } from 'sonner'
import { FileText, CheckCircle } from 'lucide-react'

export function SignDocument() {
  const { token } = useParams<{ token: string }>()
  const [showSignature, setShowSignature] = useState(false)
  const [signerName, setSignerName] = useState('')

  const { data, isLoading, error } = useQuery({
    queryKey: ['signing', token],
    queryFn: async () => {
      const response = await axios.get(`/api/v1/sign/${token}`)
      return response.data
    }
  })

  const signMutation = useMutation({
    mutationFn: async (signatureData: { signature_type: string; signature_data: string; signer_name: string }) => {
      const response = await axios.post(`/api/v1/sign/${token}`, signatureData)
      return response.data
    },
    onSuccess: () => {
      toast.success('Document signed successfully!')
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.detail || 'Failed to sign document')
    }
  })

  const handleSignatureSave = (data: string, type: 'draw' | 'type' | 'upload') => {
    signMutation.mutate({
      signature_type: type,
      signature_data: data,
      signer_name: signerName
    })
    setShowSignature(false)
  }

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle>Invalid Link</CardTitle>
            <CardDescription>This signing link is invalid or has expired.</CardDescription>
          </CardHeader>
        </Card>
      </div>
    )
  }

  if (signMutation.isSuccess) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-muted/50 p-4">
        <Card className="w-full max-w-md text-center">
          <CardHeader>
            <div className="mx-auto w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mb-4">
              <CheckCircle className="h-8 w-8 text-green-600" />
            </div>
            <CardTitle>Document Signed!</CardTitle>
            <CardDescription>
              Thank you for signing {data?.document?.original_filename}. The document has been securely saved.
            </CardDescription>
          </CardHeader>
        </Card>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-muted/50">
      <header className="bg-background border-b sticky top-0 z-50">
        <div className="container h-14 flex items-center">
          <div className="flex items-center space-x-2">
            <FileText className="h-6 w-6 text-primary" />
            <span className="font-bold text-xl">SignFlow</span>
          </div>
        </div>
      </header>

      <main className="container py-6">
        <div className="max-w-4xl mx-auto space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Review & Sign Document</CardTitle>
              <CardDescription>
                You have been invited to sign <strong>{data?.document?.original_filename}</strong>
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>Your Name</Label>
                <Input
                  value={signerName}
                  onChange={(e) => setSignerName(e.target.value)}
                  placeholder="Enter your full name"
                />
              </div>
              <Button 
                className="w-full" 
                size="lg"
                onClick={() => setShowSignature(true)}
                disabled={!signerName}
              >
                Add Signature
              </Button>
            </CardContent>
          </Card>

          <PDFViewer url={`/api/v1/documents/${data?.document?.id}/download`} />
        </div>
      </main>

      <Dialog open={showSignature} onOpenChange={setShowSignature}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Add Your Signature</DialogTitle>
          </DialogHeader>
          <SignatureCanvas
            onSave={handleSignatureSave}
            onCancel={() => setShowSignature(false)}
          />
        </DialogContent>
      </Dialog>
    </div>
  )
}