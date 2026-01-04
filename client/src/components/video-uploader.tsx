import { useState, useCallback, useRef } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Upload, Video, CheckCircle, AlertCircle, Loader2, X } from "lucide-react";

interface VideoUploaderProps {
  onUploadComplete: (videoId: string, thumbnail?: string) => void;
  onCancel?: () => void;
  maxDurationSeconds?: number;
  courseId?: string;
}

interface StreamStatus {
  configured: boolean;
}

interface UploadResponse {
  videoId: string;
  uploadUrl: string;
}

interface VideoStatus {
  status: string;
  duration?: number;
  thumbnail?: string;
}

export function VideoUploader({
  onUploadComplete,
  onCancel,
  maxDurationSeconds = 3600,
  courseId,
}: VideoUploaderProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadState, setUploadState] = useState<
    "idle" | "uploading" | "processing" | "ready" | "error"
  >("idle");
  const [error, setError] = useState<string | null>(null);
  const [videoId, setVideoId] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const pollingRef = useRef<NodeJS.Timeout>();

  const { data: streamStatus } = useQuery<StreamStatus>({
    queryKey: ["/api/stream/status"],
  });

  const uploadMutation = useMutation({
    mutationFn: async (file: File) => {
      const res = await fetch("/api/stream/upload", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ maxDurationSeconds, courseId }),
      });
      
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || "Failed to get upload URL");
      }
      
      const uploadRes: UploadResponse = await res.json();

      setVideoId(uploadRes.videoId);

      const xhr = new XMLHttpRequest();
      
      return new Promise<string>((resolve, reject) => {
        xhr.upload.addEventListener("progress", (event) => {
          if (event.lengthComputable) {
            const progress = Math.round((event.loaded / event.total) * 100);
            setUploadProgress(progress);
          }
        });

        xhr.addEventListener("load", () => {
          if (xhr.status >= 200 && xhr.status < 300) {
            resolve(uploadRes.videoId);
          } else {
            reject(new Error("Upload failed"));
          }
        });

        xhr.addEventListener("error", () => {
          reject(new Error("Upload failed"));
        });

        xhr.open("POST", uploadRes.uploadUrl);
        
        const formData = new FormData();
        formData.append("file", file);
        xhr.send(formData);
      });
    },
    onSuccess: (videoId) => {
      setUploadState("processing");
      startPollingStatus(videoId);
    },
    onError: (error) => {
      setUploadState("error");
      setError(error instanceof Error ? error.message : "Upload failed");
    },
  });

  const startPollingStatus = useCallback((videoId: string) => {
    const poll = async () => {
      try {
        const res = await fetch(`/api/stream/video/${videoId}/status`);
        const status: VideoStatus = await res.json();

        if (status.status === "ready") {
          setUploadState("ready");
          onUploadComplete(videoId, status.thumbnail);
          if (pollingRef.current) {
            clearInterval(pollingRef.current);
          }
        } else if (status.status === "error") {
          setUploadState("error");
          setError("Video processing failed");
          if (pollingRef.current) {
            clearInterval(pollingRef.current);
          }
        }
      } catch {
        console.error("Failed to poll status");
      }
    };

    pollingRef.current = setInterval(poll, 5000);
    poll();
  }, [onUploadComplete]);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);

    const files = e.dataTransfer.files;
    if (files.length > 0) {
      const file = files[0];
      if (file.type.startsWith("video/")) {
        setSelectedFile(file);
      } else {
        setError("Please select a video file");
      }
    }
  }, []);

  const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      const file = files[0];
      if (file.type.startsWith("video/")) {
        setSelectedFile(file);
        setError(null);
      } else {
        setError("Please select a video file");
      }
    }
  }, []);

  const handleUpload = useCallback(() => {
    if (!selectedFile) return;
    setUploadState("uploading");
    setUploadProgress(0);
    uploadMutation.mutate(selectedFile);
  }, [selectedFile, uploadMutation]);

  const handleReset = useCallback(() => {
    setSelectedFile(null);
    setUploadProgress(0);
    setUploadState("idle");
    setError(null);
    setVideoId(null);
    if (pollingRef.current) {
      clearInterval(pollingRef.current);
    }
  }, []);

  if (!streamStatus?.configured) {
    return (
      <Card className="border-dashed">
        <CardContent className="pt-6">
          <div className="text-center py-8">
            <AlertCircle className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
            <p className="font-medium mb-2">Video Streaming Not Configured</p>
            <p className="text-sm text-muted-foreground">
              Cloudflare Stream credentials are required to upload videos.
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-dashed">
      <CardContent className="pt-6">
        {uploadState === "idle" && !selectedFile && (
          <div
            className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors ${
              isDragging
                ? "border-primary bg-primary/5"
                : "border-muted-foreground/25 hover:border-muted-foreground/50"
            }`}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            data-testid="video-upload-dropzone"
          >
            <Upload className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
            <p className="font-medium mb-2">Drag and drop a video file</p>
            <p className="text-sm text-muted-foreground mb-4">
              or click to browse
            </p>
            <Button
              variant="outline"
              onClick={() => fileInputRef.current?.click()}
              data-testid="button-browse-video"
            >
              Browse Files
            </Button>
            <input
              ref={fileInputRef}
              type="file"
              accept="video/*"
              className="hidden"
              onChange={handleFileSelect}
              data-testid="input-video-file"
            />
          </div>
        )}

        {uploadState === "idle" && selectedFile && (
          <div className="space-y-4">
            <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/50">
              <Video className="h-8 w-8 text-primary" />
              <div className="flex-1 min-w-0">
                <p className="font-medium truncate">{selectedFile.name}</p>
                <p className="text-sm text-muted-foreground">
                  {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB
                </p>
              </div>
              <Button
                size="icon"
                variant="ghost"
                onClick={handleReset}
                data-testid="button-remove-video"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
            <div className="flex gap-2">
              <Button
                className="flex-1"
                onClick={handleUpload}
                data-testid="button-start-upload"
              >
                <Upload className="h-4 w-4 mr-2" />
                Upload Video
              </Button>
              {onCancel && (
                <Button variant="outline" onClick={onCancel}>
                  Cancel
                </Button>
              )}
            </div>
          </div>
        )}

        {uploadState === "uploading" && (
          <div className="space-y-4 py-4">
            <div className="flex items-center justify-center gap-3">
              <Loader2 className="h-6 w-6 animate-spin text-primary" />
              <span className="font-medium">Uploading video...</span>
            </div>
            <Progress value={uploadProgress} className="h-2" />
            <p className="text-center text-sm text-muted-foreground">
              {uploadProgress}% uploaded
            </p>
          </div>
        )}

        {uploadState === "processing" && (
          <div className="space-y-4 py-8 text-center">
            <Loader2 className="h-12 w-12 mx-auto animate-spin text-primary" />
            <div>
              <p className="font-medium">Processing video...</p>
              <p className="text-sm text-muted-foreground">
                This may take a few minutes depending on the video length
              </p>
            </div>
            <Badge variant="secondary">Video ID: {videoId}</Badge>
          </div>
        )}

        {uploadState === "ready" && (
          <div className="space-y-4 py-8 text-center">
            <CheckCircle className="h-12 w-12 mx-auto text-green-500" />
            <div>
              <p className="font-medium">Video ready!</p>
              <p className="text-sm text-muted-foreground">
                Your video has been uploaded and processed successfully
              </p>
            </div>
            <Badge variant="secondary">Video ID: {videoId}</Badge>
          </div>
        )}

        {uploadState === "error" && (
          <div className="space-y-4 py-8 text-center">
            <AlertCircle className="h-12 w-12 mx-auto text-destructive" />
            <div>
              <p className="font-medium">Upload failed</p>
              <p className="text-sm text-muted-foreground">{error}</p>
            </div>
            <Button variant="outline" onClick={handleReset}>
              Try Again
            </Button>
          </div>
        )}

        {error && uploadState === "idle" && (
          <p className="text-sm text-destructive text-center mt-2">{error}</p>
        )}
      </CardContent>
    </Card>
  );
}
