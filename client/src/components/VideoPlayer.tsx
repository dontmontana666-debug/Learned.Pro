interface VideoPlayerProps {
  src: string;
  title?: string;
  poster?: string;
  className?: string;
}

export function VideoPlayer({ src, title, poster, className }: VideoPlayerProps) {
  const isYouTube = src.includes("youtube.com") || src.includes("youtu.be");
  
  if (isYouTube) {
    const videoId = src.includes("youtu.be") 
      ? src.split("/").pop()?.split("?")[0]
      : new URLSearchParams(new URL(src).search).get("v");
    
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
