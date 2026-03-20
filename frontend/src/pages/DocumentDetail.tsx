import { useParams } from 'react-router-dom'
import { useDocument, useAuditLogs } from '@/hooks/useDocuments'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { PDFViewer } from '@/components/PDFViewer'
import { FileText, Download, Clock, User } from 'lucide-react'
import { formatDate } from '@/lib/utils'
import { useState } from 'react'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { SignatureCanvas } from '@/components/SignatureCanvas'

export function DocumentDetail() {
  const { id } = useParams<{ id: string }>()
  const { data: document, isLoading } = useDocument(id!)
  const { data: auditLogs } = useAuditLogs(id!)
  const [showSignatureModal, setShowSignatureModal] = useState(false)

  const getStatusBadge = (status: string) => {
    const variants: Record<string, any> = {
      pending: { variant: 'secondary', label: 'Pending' },
      awaiting_signatures: { variant: 'warning', label: 'Awaiting Signatures' },
      completed: { variant: 'success', label: 'Completed' },
      expired: { variant: 'destructive', label: 'Expired' }
    }
    const config = variants[status] || { variant: 'default', label: status }
    return <Badge variant={config.variant}>{config.label}</Badge>
  }

  const handleSignatureSave = (data: string, type: string) => {
    // TODO: Implement signature placement
    setShowSignatureModal(false)
  }

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-64" />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Skeleton className="h-96 lg:col-span-2" />
          <Skeleton className="h-96" />
        </div>
      </div>
    )
  }

  if (!document) {
    return <div>Document not found</div>
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">{document.original_filename}</h1>
          <div className="flex items-center space-x-4 mt-2">
            {getStatusBadge(document.status)}
            <span className="text-muted-foreground">{document.page_count} pages</span>
            <span className="text-muted-foreground">Uploaded {formatDate(document.created_at)}</span>
          </div>
        </div>
        <div className="flex space-x-2">
          <Dialog open={showSignatureModal} onOpenChange={setShowSignatureModal}>
            <DialogTrigger asChild>
              <Button>Add Signature</Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle>Add Signature</DialogTitle>
              </DialogHeader>
              <SignatureCanvas
                onSave={handleSignatureSave}
                onCancel={() => setShowSignatureModal(false)}
              />
            </DialogContent>
          </Dialog>
          <Button variant="outline">
            <Download className="mr-2 h-4 w-4" />
            Download
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <PDFViewer url={`/api/v1/documents/${id}/download`} />
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Document Info</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center space-x-3">
                <FileText className="h-5 w-5 text-muted-foreground" />
                <div>
                  <p className="font-medium">{document.original_filename}</p>
                  <p className="text-sm text-muted-foreground">{(document.file_size / 1024).toFixed(2)} KB</p>
                </div>
              </div>
              <div className="flex items-center space-x-3">
                <Clock className="h-5 w-5 text-muted-foreground" />
                <div>
                  <p className="font-medium">Created</p>
                  <p className="text-sm text-muted-foreground">{formatDate(document.created_at)}</p>
                </div>
              </div>
              {document.signed_at && (
                <div className="flex items-center space-x-3">
                  <User className="h-5 w-5 text-muted-foreground" />
                  <div>
                    <p className="font-medium">Signed</p>
                    <p className="text-sm text-muted-foreground">{formatDate(document.signed_at)}</p>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Audit Trail</CardTitle>
              <CardDescription>Document activity history</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4 max-h-96 overflow-y-auto">
                {auditLogs?.map((log: any) => (
                  <div key={log.id} className="flex items-start space-x-3 pb-4 border-b last:border-0">
                    <div className="h-2 w-2 rounded-full bg-primary mt-2" />
                    <div>
                      <p className="font-medium capitalize">{log.action.replace('_', ' ')}</p>
                      <p className="text-sm text-muted-foreground">{log.actor_email}</p>
                      <p className="text-xs text-muted-foreground">{formatDate(log.created_at)}</p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}