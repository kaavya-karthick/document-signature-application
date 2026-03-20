import { useNavigate } from 'react-router-dom'
import { useDocuments } from '@/hooks/useDocuments'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { FileText, Upload, Clock, CheckCircle, AlertCircle } from 'lucide-react'
import { formatDate } from '@/lib/utils'

export function Dashboard() {
  const navigate = useNavigate()
  const { data: documents, isLoading } = useDocuments()

  const stats = [
    {
      title: 'Total Documents',
      value: documents?.length || 0,
      icon: FileText,
      color: 'text-blue-500'
    },
    {
      title: 'Pending',
      value: documents?.filter((d: any) => d.status === 'pending').length || 0,
      icon: Clock,
      color: 'text-yellow-500'
    },
    {
      title: 'Completed',
      value: documents?.filter((d: any) => d.status === 'completed').length || 0,
      icon: CheckCircle,
      color: 'text-green-500'
    },
    {
      title: 'Awaiting Signatures',
      value: documents?.filter((d: any) => d.status === 'awaiting_signatures').length || 0,
      icon: AlertCircle,
      color: 'text-orange-500'
    }
  ]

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

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
          <p className="text-muted-foreground">Overview of your documents and activities</p>
        </div>
        <Button onClick={() => navigate('/upload')}>
          <Upload className="mr-2 h-4 w-4" />
          Upload Document
        </Button>
      </div>

      {/* Stats Grid */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => (
          <Card key={stat.title}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">{stat.title}</CardTitle>
              <stat.icon className={`h-4 w-4 ${stat.color}`} />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stat.value}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Recent Documents */}
      <Card>
        <CardHeader>
          <CardTitle>Recent Documents</CardTitle>
          <CardDescription>Your most recently uploaded documents</CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-2">
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : documents?.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <FileText className="mx-auto h-12 w-12 mb-4 opacity-50" />
              <p>No documents yet. Upload your first document to get started.</p>
              <Button className="mt-4" onClick={() => navigate('/upload')}>
                Upload Document
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              {documents?.slice(0, 5).map((doc: any) => (
                <div
                  key={doc.id}
                  className="flex items-center justify-between p-4 rounded-lg border hover:bg-muted/50 cursor-pointer transition-colors"
                  onClick={() => navigate(`/documents/${doc.id}`)}
                >
                  <div className="flex items-center space-x-4">
                    <FileText className="h-8 w-8 text-primary" />
                    <div>
                      <p className="font-medium">{doc.original_filename}</p>
                      <p className="text-sm text-muted-foreground">
                        {formatDate(doc.created_at)} • {doc.page_count} pages
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-4">
                    {getStatusBadge(doc.status)}
                    <Button variant="ghost" size="sm">
                      View
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}