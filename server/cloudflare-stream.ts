interface CloudflareStreamConfig {
  accountId: string;
  apiToken: string;
}

interface VideoUploadResponse {
  success: boolean;
  videoId?: string;
  uploadUrl?: string;
  error?: string;
}

interface SignedTokenResponse {
  success: boolean;
  token?: string;
  playbackUrl?: string;
  error?: string;
}

interface VideoStatusResponse {
  success: boolean;
  status?: string;
  duration?: number;
  thumbnail?: string;
  error?: string;
}

const CLOUDFLARE_API_BASE = "https://api.cloudflare.com/client/v4";

function getConfig(): CloudflareStreamConfig | null {
  const accountId = process.env.CLOUDFLARE_ACCOUNT_ID;
  const apiToken = process.env.CLOUDFLARE_API_TOKEN;

  if (!accountId || !apiToken) {
    return null;
  }

  return { accountId, apiToken };
}

export function isCloudflareConfigured(): boolean {
  return getConfig() !== null;
}

export async function createDirectUploadUrl(
  maxDurationSeconds: number = 3600
): Promise<VideoUploadResponse> {
  const config = getConfig();
  if (!config) {
    return { success: false, error: "Cloudflare Stream not configured" };
  }

  try {
    const url = `${CLOUDFLARE_API_BASE}/accounts/${config.accountId}/stream/direct_upload`;
    console.log("[Cloudflare] Creating direct upload URL");
    console.log("[Cloudflare] Account ID:", config.accountId);
    console.log("[Cloudflare] Token (first 10 chars):", config.apiToken.substring(0, 10) + "...");
    
    const response = await fetch(url, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${config.apiToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          maxDurationSeconds,
          requireSignedURLs: true,
        }),
      }
    );

    const data = await response.json();
    console.log("[Cloudflare] Response status:", response.status);
    console.log("[Cloudflare] Response data:", JSON.stringify(data));

    if (!data.success) {
      return {
        success: false,
        error: data.errors?.[0]?.message || "Failed to create upload URL",
      };
    }

    return {
      success: true,
      videoId: data.result.uid,
      uploadUrl: data.result.uploadURL,
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}

export async function getVideoStatus(
  videoId: string
): Promise<VideoStatusResponse> {
  const config = getConfig();
  if (!config) {
    return { success: false, error: "Cloudflare Stream not configured" };
  }

  try {
    const response = await fetch(
      `${CLOUDFLARE_API_BASE}/accounts/${config.accountId}/stream/${videoId}`,
      {
        headers: {
          Authorization: `Bearer ${config.apiToken}`,
        },
      }
    );

    const data = await response.json();

    if (!data.success) {
      return {
        success: false,
        error: data.errors?.[0]?.message || "Failed to get video status",
      };
    }

    const video = data.result;
    let status = "processing";

    if (video.status?.state === "ready") {
      status = "ready";
    } else if (video.status?.state === "error") {
      status = "error";
    } else if (video.status?.state === "pendingupload") {
      status = "pending";
    }

    return {
      success: true,
      status,
      duration: video.duration,
      thumbnail: video.thumbnail,
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}

export async function generateSignedToken(
  videoId: string,
  expiresInSeconds: number = 3600
): Promise<SignedTokenResponse> {
  const config = getConfig();
  if (!config) {
    return { success: false, error: "Cloudflare Stream not configured" };
  }

  try {
    const response = await fetch(
      `${CLOUDFLARE_API_BASE}/accounts/${config.accountId}/stream/${videoId}/token`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${config.apiToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          exp: Math.floor(Date.now() / 1000) + expiresInSeconds,
          downloadable: false,
          accessRules: [
            {
              type: "any",
              action: "allow",
            },
          ],
        }),
      }
    );

    const data = await response.json();

    if (!data.success) {
      return {
        success: false,
        error: data.errors?.[0]?.message || "Failed to generate token",
      };
    }

    const token = data.result.token;
    const playbackUrl = `https://customer-${config.accountId}.cloudflarestream.com/${token}/manifest/video.m3u8`;

    return {
      success: true,
      token,
      playbackUrl,
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}

export async function deleteVideo(videoId: string): Promise<{ success: boolean; error?: string }> {
  const config = getConfig();
  if (!config) {
    return { success: false, error: "Cloudflare Stream not configured" };
  }

  try {
    const response = await fetch(
      `${CLOUDFLARE_API_BASE}/accounts/${config.accountId}/stream/${videoId}`,
      {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${config.apiToken}`,
        },
      }
    );

    const data = await response.json();

    if (!data.success) {
      return {
        success: false,
        error: data.errors?.[0]?.message || "Failed to delete video",
      };
    }

    return { success: true };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}
