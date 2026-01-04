import { useQuery } from "@tanstack/react-query";
import { useParams, Link } from "wouter";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { 
  Breadcrumb, 
  BreadcrumbList, 
  BreadcrumbItem, 
  BreadcrumbLink, 
  BreadcrumbSeparator, 
  BreadcrumbPage 
} from "@/components/ui/breadcrumb";
import { ArrowLeft, Home, ChevronLeft, ChevronRight, BookOpen, Clock, Video, Shield } from "lucide-react";
import { ProtectedVideoPlayer } from "@/components/protected-video-player";
import type { Lesson, Class, ClassModule } from "@shared/schema";

interface PlaybackInfo {
  type: "stream" | "youtube" | "vimeo" | "upload" | "direct" | "none";
  playbackUrl?: string;
  thumbnail?: string;
}

interface LessonWithContext extends Lesson {
  course?: Class;
  module?: ClassModule;
}

function getYouTubeVideoId(url: string): string | null {
  const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]*).*/;
  const match = url.match(regExp);
  return (match && match[2].length === 11) ? match[2] : null;
}

function getVimeoVideoId(url: string): string | null {
  const regExp = /vimeo\.com\/(?:.*\/)?(\d+)/;
  const match = url.match(regExp);
  return match ? match[1] : null;
}

function VideoPlayer({ videoUrl, videoType }: { videoUrl: string; videoType: string }) {
  if (videoType === "youtube") {
    const videoId = getYouTubeVideoId(videoUrl);
    if (!videoId) return <div className="text-center text-muted-foreground">Invalid YouTube URL</div>;
    return (
      <iframe
        className="w-full aspect-video rounded-lg"
        src={`https://www.youtube.com/embed/${videoId}?rel=0`}
        title="Video player"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
        allowFullScreen
        data-testid="video-player-youtube"
      />
    );
  }

  if (videoType === "vimeo") {
    const videoId = getVimeoVideoId(videoUrl);
    if (!videoId) return <div className="text-center text-muted-foreground">Invalid Vimeo URL</div>;
    return (
      <iframe
        className="w-full aspect-video rounded-lg"
        src={`https://player.vimeo.com/video/${videoId}?badge=0&autopause=0&player_id=0`}
        title="Video player"
        allow="autoplay; fullscreen; picture-in-picture"
        allowFullScreen
        data-testid="video-player-vimeo"
      />
    );
  }

  if (videoType === "upload") {
    return (
      <video
        className="w-full aspect-video rounded-lg"
        src={videoUrl}
        controls
        data-testid="video-player-upload"
      >
        Your browser does not support the video tag.
      </video>
    );
  }

  return <div className="text-center text-muted-foreground">Unsupported video type</div>;
}

export default function LessonPage() {
  const { id } = useParams<{ id: string }>();

  const { data: lesson, isLoading, error } = useQuery<Lesson>({
    queryKey: ["/api/lessons", id],
    enabled: !!id,
  });

  const { data: course } = useQuery<Class>({
    queryKey: ["/api/classes", lesson?.courseId],
    enabled: !!lesson?.courseId,
  });

  const { data: module } = useQuery<ClassModule>({
    queryKey: ["/api/modules", lesson?.moduleId],
    enabled: !!lesson?.moduleId,
  });

  const { data: courseLessons = [] } = useQuery<Lesson[]>({
    queryKey: ["/api/courses", lesson?.courseId, "lessons"],
    queryFn: async () => {
      const res = await fetch(`/api/courses/${lesson?.courseId}/lessons`);
      if (!res.ok) return [];
      return res.json();
    },
    enabled: !!lesson?.courseId,
  });

  const { data: playbackInfo } = useQuery<PlaybackInfo>({
    queryKey: ["/api/lessons", id, "playback"],
    queryFn: async () => {
      const res = await fetch(`/api/lessons/${id}/playback`);
      if (!res.ok) return { type: "none" };
      return res.json();
    },
    enabled: !!id,
  });

  const currentIndex = courseLessons.findIndex(l => l.id === id);
  const prevLesson = currentIndex > 0 ? courseLessons[currentIndex - 1] : null;
  const nextLesson = currentIndex < courseLessons.length - 1 ? courseLessons[currentIndex + 1] : null;

  if (isLoading) {
    return (
      <div className="max-w-4xl mx-auto space-y-6">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="w-full aspect-video" />
        <Skeleton className="h-6 w-96" />
        <Skeleton className="h-32 w-full" />
      </div>
    );
  }

  if (error || !lesson) {
    return (
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center gap-3 mb-6">
          <Link href="/">
            <Button variant="ghost" className="gap-2" data-testid="button-back">
              <ArrowLeft className="h-4 w-4" />
              Back
            </Button>
          </Link>
        </div>
        <Card>
          <CardContent className="py-12 text-center">
            <h2 className="text-xl font-semibold mb-2">Lesson not found</h2>
            <p className="text-muted-foreground mb-4">
              The lesson you're looking for doesn't exist or has been removed.
            </p>
            <Link href="/">
              <Button data-testid="button-go-home">Go Home</Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto">
      <div className="flex flex-col gap-2 mb-6" data-testid="breadcrumb-navigation">
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbLink asChild>
                <Link href="/" className="flex items-center gap-1">
                  <Home className="h-3.5 w-3.5" />
                  <span>Home</span>
                </Link>
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            {course && (
              <>
                <BreadcrumbItem>
                  <BreadcrumbLink asChild>
                    <Link href={`/classes/${course.id}`}>{course.title}</Link>
                  </BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator />
              </>
            )}
            <BreadcrumbItem>
              <BreadcrumbPage>{lesson.title}</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
        {course && (
          <Link href={`/classes/${course.id}`}>
            <Button variant="ghost" className="gap-2" data-testid="button-back-to-course">
              <ArrowLeft className="h-4 w-4" />
              Back to {course.title}
            </Button>
          </Link>
        )}
      </div>

      <div className="space-y-6" data-testid={`lesson-detail-${lesson.id}`}>
        {playbackInfo?.type === "stream" && playbackInfo.playbackUrl ? (
          <div className="relative">
            <ProtectedVideoPlayer
              src={playbackInfo.playbackUrl}
              poster={playbackInfo.thumbnail}
              watermarkText="Learned Platform"
            />
            <div className="absolute top-2 right-2">
              <Badge variant="secondary" className="gap-1 bg-black/50 text-white">
                <Shield className="h-3 w-3" />
                Protected
              </Badge>
            </div>
          </div>
        ) : lesson.videoUrl && lesson.videoType ? (
          <div className="bg-black rounded-lg overflow-hidden">
            <VideoPlayer videoUrl={lesson.videoUrl} videoType={lesson.videoType} />
          </div>
        ) : (
          <Card className="aspect-video flex items-center justify-center bg-muted">
            <div className="text-center text-muted-foreground">
              <BookOpen className="h-12 w-12 mx-auto mb-2 opacity-50" />
              <p>No video available for this lesson</p>
            </div>
          </Card>
        )}

        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-heading font-bold" data-testid="text-lesson-title">
              {lesson.title}
            </h1>
            {lesson.duration && (
              <Badge variant="secondary" className="gap-1">
                <Clock className="h-3 w-3" />
                {lesson.duration}
              </Badge>
            )}
            {lesson.videoUrl && (
              <Badge variant="outline" className="gap-1">
                <Video className="h-3 w-3" />
                {lesson.videoType}
              </Badge>
            )}
          </div>

          {module && (
            <p className="text-sm text-muted-foreground">
              Module {module.order}: {module.title}
            </p>
          )}

          {lesson.content && (
            <Card>
              <CardContent className="pt-6">
                <div 
                  className="prose prose-sm dark:prose-invert max-w-none"
                  data-testid="text-lesson-content"
                >
                  {lesson.content}
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        <div className="flex items-center justify-between pt-4 border-t">
          {prevLesson ? (
            <Link href={`/lesson/${prevLesson.id}`}>
              <Button variant="outline" className="gap-2" data-testid="button-prev-lesson">
                <ChevronLeft className="h-4 w-4" />
                Previous: {prevLesson.title}
              </Button>
            </Link>
          ) : (
            <div />
          )}
          {nextLesson ? (
            <Link href={`/lesson/${nextLesson.id}`}>
              <Button className="gap-2" data-testid="button-next-lesson">
                Next: {nextLesson.title}
                <ChevronRight className="h-4 w-4" />
              </Button>
            </Link>
          ) : (
            course && (
              <Link href={`/classes/${course.id}`}>
                <Button className="gap-2" data-testid="button-complete-course">
                  Complete Course
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </Link>
            )
          )}
        </div>
      </div>
    </div>
  );
}
