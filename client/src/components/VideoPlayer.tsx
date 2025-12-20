interface VideoPlayerProps {
  src: string;
  title?: string;
  poster?: string;
  className?: string;
}

function getYouTubeId(url: string): string | null {
  if (url.includes("youtu.be")) {
    return url.split("/").pop()?.split("?")[0] || null;
  }
  try {
    return new URLSearchParams(new URL(url).search).get("v");
  } catch {
    return null;
  }
}

function getVimeoId(url: string): string | null {
  const patterns = [
    /vimeo\.com\/(\d+)/,
    /vimeo\.com\/video\/(\d+)/,
    /player\.vimeo\.com\/video\/(\d+)/,
  ];
  for (const pattern of patterns) {
    const match = url.match(pattern);
    if (match) return match[1];
  }
  return null;
}

export function isYouTubeUrl(url: string): boolean {
  return url.includes("youtube.com") || url.includes("youtu.be");
}

export function isVimeoUrl(url: string): boolean {
  return url.includes("vimeo.com");
}

export function isEmbedVideo(url: string): boolean {
  return isYouTubeUrl(url) || isVimeoUrl(url);
}

export function VideoPlayer({ src, title, poster, className }: VideoPlayerProps) {
  if (isYouTubeUrl(src)) {
    const videoId = getYouTubeId(src);
    if (videoId) {
      return (
        <div className={`aspect-video ${className || ""}`} data-testid="video-player">
          <iframe
            src={`https://www.youtube.com/embed/${videoId}`}
            title={title || "Video"}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            className="w-full h-full rounded-md"
          />
        </div>
      );
    }
  }
  
  if (isVimeoUrl(src)) {
    const videoId = getVimeoId(src);
    if (videoId) {
      return (
        <div className={`aspect-video ${className || ""}`} data-testid="video-player">
          <iframe
            src={`https://player.vimeo.com/video/${videoId}`}
            title={title || "Video"}
            allow="autoplay; fullscreen; picture-in-picture"
            allowFullScreen
            className="w-full h-full rounded-md"
          />
        </div>
      );
    }
  }
  
  return (
    <div className={`aspect-video ${className || ""}`} data-testid="video-player">
      <video
        src={src}
        poster={poster}
        controls
        playsInline
        className="w-full h-full rounded-md object-cover"
        title={title}
      >
        Your browser does not support the video tag.
      </video>
    </div>
  );
}
