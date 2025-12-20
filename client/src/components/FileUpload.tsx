import { useState, useCallback, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Upload, X, Image, Film, File } from "lucide-react";
import { useUpload } from "@/hooks/use-upload";

interface FileUploadProps {
  accept?: string;
  maxSize?: number;
  onUploadComplete: (objectPath: string, fileName: string, fileType: string) => void;
  onRemove?: () => void;
  currentUrl?: string;
  className?: string;
  label?: string;
  variant?: "default" | "compact";
}

const MAX_IMAGE_SIZE = 25 * 1024 * 1024; // 25MB for high-quality images and diagrams
const MAX_VIDEO_SIZE = 100 * 1024 * 1024; // 100MB for short video clips (use YouTube/Vimeo for longer videos)

export function FileUpload({
  accept = "image/*,video/*",
  maxSize,
  onUploadComplete,
  onRemove,
  currentUrl,
  className = "",
  label = "Upload file",
  variant = "default",
}: FileUploadProps) {
  const [preview, setPreview] = useState<string | null>(currentUrl || null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [fileType, setFileType] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { uploadFile, isUploading, progress } = useUpload({
    onSuccess: (response) => {
      onUploadComplete(response.objectPath, response.metadata.name, response.metadata.contentType);
    },
    onError: (err) => {
      setError(err.message);
      setPreview(null);
      setFileName(null);
      setFileType(null);
    },
  });

  const validateFile = useCallback((file: File): string | null => {
    const isImage = file.type.startsWith("image/");
    const isVideo = file.type.startsWith("video/");
    
    if (!isImage && !isVideo) {
      return "Please upload an image or video file";
    }

    const sizeLimit = maxSize || (isImage ? MAX_IMAGE_SIZE : MAX_VIDEO_SIZE);
    if (file.size > sizeLimit) {
      const sizeMB = Math.round(sizeLimit / 1024 / 1024);
      return `File too large. Maximum size is ${sizeMB}MB`;
    }

    return null;
  }, [maxSize]);

  const handleFileChange = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setError(null);
    
    const validationError = validateFile(file);
    if (validationError) {
      setError(validationError);
      return;
    }

    setFileName(file.name);
    setFileType(file.type);

    if (file.type.startsWith("image/")) {
      const reader = new FileReader();
      reader.onload = (e) => setPreview(e.target?.result as string);
      reader.readAsDataURL(file);
    } else if (file.type.startsWith("video/")) {
      setPreview(URL.createObjectURL(file));
    }

    await uploadFile(file);
  }, [validateFile, uploadFile]);

  const handleRemove = useCallback(() => {
    setPreview(null);
    setFileName(null);
    setFileType(null);
    setError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
    onRemove?.();
  }, [onRemove]);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (file && fileInputRef.current) {
      const dataTransfer = new DataTransfer();
      dataTransfer.items.add(file);
      fileInputRef.current.files = dataTransfer.files;
      handleFileChange({ target: fileInputRef.current } as React.ChangeEvent<HTMLInputElement>);
    }
  }, [handleFileChange]);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
  }, []);

  const getFileIcon = () => {
    if (fileType?.startsWith("image/")) return <Image className="h-5 w-5" />;
    if (fileType?.startsWith("video/")) return <Film className="h-5 w-5" />;
    return <File className="h-5 w-5" />;
  };

  if (variant === "compact") {
    return (
      <div className={className}>
        <input
          ref={fileInputRef}
          type="file"
          accept={accept}
          onChange={handleFileChange}
          className="hidden"
          data-testid="file-input"
        />
        
        {preview ? (
          <div className="flex items-center gap-2">
            {fileType?.startsWith("image/") ? (
              <img src={preview} alt="Preview" className="h-10 w-10 rounded-md object-cover" />
            ) : (
              <div className="h-10 w-10 rounded-md bg-muted flex items-center justify-center">
                {getFileIcon()}
              </div>
            )}
            <span className="text-sm truncate max-w-[150px]">{fileName}</span>
            <Button
              type="button"
              size="icon"
              variant="ghost"
              onClick={handleRemove}
              disabled={isUploading}
              data-testid="button-remove-file"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        ) : (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => fileInputRef.current?.click()}
            disabled={isUploading}
            data-testid="button-upload-file"
          >
            <Upload className="h-4 w-4 mr-2" />
            {label}
          </Button>
        )}
        
        {isUploading && <Progress value={progress} className="h-1 mt-2" />}
        {error && <p className="text-sm text-destructive mt-1">{error}</p>}
      </div>
    );
  }

  return (
    <div className={className}>
      <input
        ref={fileInputRef}
        type="file"
        accept={accept}
        onChange={handleFileChange}
        className="hidden"
        data-testid="file-input"
      />

      {!preview ? (
        <div
          className="border-2 border-dashed border-border rounded-md p-6 text-center cursor-pointer hover-elevate transition-colors"
          onClick={() => fileInputRef.current?.click()}
          onDrop={handleDrop}
          onDragOver={handleDragOver}
          data-testid="drop-zone"
        >
          <Upload className="h-8 w-8 mx-auto mb-2 text-muted-foreground" />
          <p className="text-sm text-muted-foreground mb-1">
            Drag and drop or click to upload
          </p>
          <p className="text-xs text-muted-foreground">
            Images up to 25MB, Videos up to 100MB
          </p>
        </div>
      ) : (
        <div className="relative rounded-md overflow-hidden">
          {fileType?.startsWith("image/") ? (
            <img src={preview} alt="Preview" className="w-full h-auto max-h-64 object-contain rounded-md" />
          ) : fileType?.startsWith("video/") ? (
            <video src={preview} controls className="w-full max-h-64 rounded-md" />
          ) : (
            <div className="flex items-center gap-3 p-4 bg-muted rounded-md">
              {getFileIcon()}
              <span className="text-sm truncate">{fileName}</span>
            </div>
          )}
          
          <Button
            type="button"
            size="icon"
            variant="secondary"
            className="absolute top-2 right-2"
            onClick={handleRemove}
            disabled={isUploading}
            data-testid="button-remove-file"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
      )}

      {isUploading && (
        <div className="mt-2">
          <Progress value={progress} className="h-2" />
          <p className="text-xs text-muted-foreground mt-1">Uploading...</p>
        </div>
      )}

      {error && (
        <p className="text-sm text-destructive mt-2">{error}</p>
      )}
    </div>
  );
}
