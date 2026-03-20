import { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useCreateSigningLink } from '@/hooks/useDocuments'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { Copy, Check, ArrowLeft } from 'lucide-react'
import { toast } from 'sonner'

export function SendForSignature() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const createLink = useCreateSigningLink()
  const [email, setEmail] = useState('')
  const [name, setName] = useState('')
  const [expiresIn, setExpiresIn] = useState(72)
  const [copied, setCopied] = useState(false)

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    createLink.mutate({
      id: id!,
      data: {
        signer_email: email,
        signer_name: name,
        expires_in_hours: expiresIn
      }
    })
  }

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text)
    setCopied(true)
    toast.success('Link copied to clipboard!')
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <Button variant="ghost" onClick={() => navigate(-1)}>
        <ArrowLeft className="mr-2 h-4 w-4" />
        Back
      </Button>

      <div>
        <h1 className="text-3xl font-bold tracking-tight">Send for Signature</h1>
        <p className="text-muted-foreground">Create a secure signing link for this document</p>
      </div>

      {createLink.data ? (
        <Card className="border-green-200 bg-green-50/50">
          <CardHeader>
            <CardTitle>Signing Link Created!</CardTitle>
            <CardDescription>Share this secure link with the signer</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center space-x-2">
              <Input value={createLink.data.signing_url} readOnly className="flex-1" />
              <Button
                variant="outline"
                size="icon"
                onClick={() => copyToClipboard(createLink.data.signing_url)}
              >
                {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              </Button>
            </div>
            <div className="text-sm text-muted-foreground">
              <p>Expires: {new Date(createLink.data.expires_at).toLocaleString()}</p>
              <p>Sent to: {createLink.data.signer_email}</p>
            </div>
            <Button onClick={() => navigate('/documents')} className="w-full">
              Done
            </Button>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>Signer Details</CardTitle>
            <CardDescription>Enter the recipient's information</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="email">Signer Email *</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="signer@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="name">Signer Name (Optional)</Label>
                <Input
                  id="name"
                  placeholder="John Doe"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>

              <div className="space-y-4">
                <div className="flex justify-between">
                  <Label>Link Expiration</Label>
                  <span className="text-sm text-muted-foreground">{expiresIn} hours</span>
                </div>
                <Slider
                  value={[expiresIn]}
                  onValueChange={(value) => setExpiresIn(value[0])}
                  min={1}
                  max={720}
                  step={24}
                />
                <div className="flex justify-between text-xs text-muted-foreground">
                  <span>1 hour</span>
                  <span>30 days</span>
                </div>
              </div>

              <Button 
                type="submit" 
                className="w-full"
                disabled={createLink.isPending}
              >
                {createLink.isPending ? 'Creating...' : 'Create Signing Link'}
              </Button>
            </form>
          </CardContent>
        </Card>
      )}
    </div>
  )
}