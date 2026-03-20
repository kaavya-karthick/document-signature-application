import { useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Pen, Type, Image as ImageIcon, Trash2, Check } from 'lucide-react'

interface SignatureCanvasProps {
  onSave: (signatureData: string, type: 'draw' | 'type' | 'upload') => void
  onCancel: () => void
}

export function SignatureCanvas({ onSave, onCancel }: SignatureCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [isDrawing, setIsDrawing] = useState(false)
  const [signatureType, setSignatureType] = useState<'draw' | 'type' | 'upload'>('draw')
  const [typedSignature, setTypedSignature] = useState('')
  const [uploadedImage, setUploadedImage] = useState<string | null>(null)

  const startDrawing = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const rect = canvas.getBoundingClientRect()
    ctx.beginPath()
    ctx.moveTo(e.clientX - rect.left, e.clientY - rect.top)
    setIsDrawing(true)
  }

  const draw = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return

    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const rect = canvas.getBoundingClientRect()
    ctx.lineTo(e.clientX - rect.left, e.clientY - rect.top)
    ctx.stroke()
  }

  const stopDrawing = () => {
    setIsDrawing(false)
  }

  const clearCanvas = () => {
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    ctx.clearRect(0, 0, canvas.width, canvas.height)
  }

  const handleSave = () => {
    if (signatureType === 'draw') {
      const canvas = canvasRef.current
      if (canvas) {
        onSave(canvas.toDataURL(), 'draw')
      }
    } else if (signatureType === 'type') {
      onSave(typedSignature, 'type')
    } else if (signatureType === 'upload' && uploadedImage) {
      onSave(uploadedImage, 'upload')
    }
  }

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      const reader = new FileReader()
      reader.onload = (event) => {
        setUploadedImage(event.target?.result as string)
      }
      reader.readAsDataURL(file)
    }
  }

  return (
    <Card className="p-6 w-full max-w-md">
      <Tabs value={signatureType} onValueChange={(v) => setSignatureType(v as any)}>
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="draw">
            <Pen className="h-4 w-4 mr-2" />
            Draw
          </TabsTrigger>
          <TabsTrigger value="type">
            <Type className="h-4 w-4 mr-2" />
            Type
          </TabsTrigger>
          <TabsTrigger value="upload">
            <ImageIcon className="h-4 w-4 mr-2" />
            Upload
          </TabsTrigger>
        </TabsList>

        <TabsContent value="draw" className="space-y-4">
          <div className="border rounded-lg overflow-hidden bg-white">
            <canvas
              ref={canvasRef}
              width={400}
              height={200}
              className="cursor-crosshair touch-none"
              onMouseDown={startDrawing}
              onMouseMove={draw}
              onMouseUp={stopDrawing}
              onMouseLeave={stopDrawing}
            />
          </div>
          <div className="flex justify-between">
            <Button variant="outline" size="sm" onClick={clearCanvas}>
              <Trash2 className="h-4 w-4 mr-2" />
              Clear
            </Button>
          </div>
        </TabsContent>

        <TabsContent value="type" className="space-y-4">
          <div className="space-y-2">
            <Label>Type your signature</Label>
            <Input
              value={typedSignature}
              onChange={(e) => setTypedSignature(e.target.value)}
              placeholder="John Doe"
              className="text-2xl font-serif"
            />
          </div>
          {typedSignature && (
            <div className="p-8 border rounded-lg bg-white flex items-center justify-center">
              <p className="text-3xl font-serif text-blue-600">{typedSignature}</p>
            </div>
          )}
        </TabsContent>

        <TabsContent value="upload" className="space-y-4">
          <div className="space-y-2">
            <Label>Upload signature image</Label>
            <Input
              type="file"
              accept="image/*"
              onChange={handleFileUpload}
            />
          </div>
          {uploadedImage && (
            <div className="p-4 border rounded-lg bg-white flex items-center justify-center">
              <img src={uploadedImage} alt="Signature" className="max-h-32 object-contain" />
            </div>
          )}
        </TabsContent>
      </Tabs>

      <div className="flex justify-end space-x-2 mt-6">
        <Button variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button onClick={handleSave}>
          <Check className="h-4 w-4 mr-2" />
          Save Signature
        </Button>
      </div>
    </Card>
  )
}