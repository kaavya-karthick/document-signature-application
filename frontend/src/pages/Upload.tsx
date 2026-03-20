import { useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { useDropzone } from 'react-dropzone'
import { useUploadDocument } from '@/hooks/useDocuments'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { FileText, Upload, X } from 'lucide-react'
import { cn } from '@/lib/utils'

export function Upload() {
  const navigate = useNavigate()
  const upload = useUploadDocument()

  const onDrop = useCallback((acceptedFiles: File[]) => {
    if (acceptedFiles.length > 0) {
      upload.mutate(acceptedFiles[0])
    }
  }, [upload])

  const { getRootProps, getInputProps, isDragActive, acceptedFiles } = useDropzone({
    onDrop,
    accept: {
      'application/pdf': ['.pdf']
    },
    maxFiles: 1,
    maxSize: 10 * 1024 * 1024 // 10MB
  })

  const file = acceptedFiles[0]

  return (
    <div className="space-y-6 max-w-2xl mx-auto">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Upload Document</h1>
        <p className="text-muted-foreground">Upload a PDF document to prepare for signing</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>File Upload</CardTitle>
          <CardDescription>Drag and drop your PDF file or click to browse</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div
            {...getRootProps()}
            className={cn(
              "border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors",
              isDragActive ? "border-primary bg-primary/5" : "border-muted-foreground/25 hover:border-primary/50",
              file && "border-solid border-primary bg-primary/5"
            )}
          >
            <input {...getInputProps()} />
            <Upload className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
            {isDragActive ? (
              <p className="text-lg font-medium">Drop the file here...</p>
            ) : file ? (
              <div className="flex items-center justify-center space-x-2">
                <FileText className="h-5 w-5 text-primary" />
                <span className="font-medium">{file.name}</span>
                <span className="text-muted-foreground">({(file.size / 1024 / 1024).toFixed(2)} MB)</span>
              </div>
            ) : (
              <>
                <p className="text-lg font-medium">Drag & drop your PDF here</p>
                <p className="text-sm text-muted-foreground mt-2">or click to browse files</p>
                <p className="text-xs text-muted-foreground mt-4">Maximum file size: 10MB</p>
              </>
            )}
          </div>

          {upload.isPending && (
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span>Uploading...</span>
                <span>Please wait</span>
              </div>
              <Progress value={upload.isPending ? 50 : 0} className="w-full" />
            </div>
          )}

          {upload.isSuccess && (
            <div className="rounded-lg bg-green-50 p-4 text-green-800 dark:bg-green-900/20 dark:text-green-200">
              <div className="flex items-center space-x-2">
                <FileText className="h-5 w-5" />
                <span className="font-medium">Upload successful!</span>
              </div>
              <p className="mt-1 text-sm">Your document has been uploaded and is ready for signing.</p>
            </div>
          )}

          <div className="flex justify-end space-x-4">
            <Button variant="outline" onClick={() => navigate('/documents')}>
              Cancel
            </Button>
            <Button
              onClick={() => file && upload.mutate(file)}
              disabled={!file || upload.isPending}
            >
              {upload.isPending ? 'Uploading...' : 'Upload Document'}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}