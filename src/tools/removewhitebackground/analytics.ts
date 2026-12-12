// Google Analytics 4 Event Tracker for Remove White Background

export function trackEvent(action: string, params: Record<string, unknown> = {}) {
  if (typeof window === "undefined" || typeof window.gtag !== "function") {
    return;
  }

  try {
    window.gtag("event", action, params);
  } catch (error) {
    console.error("Failed to send GA4 event", error);
  }
}

export function trackBackgroundRemoved(params: {
  imageCount: number;
  threshold: number;
  softenEdges: boolean;
}) {
  trackEvent("background_removed", {
    image_count: params.imageCount,
    threshold: params.threshold,
    soften_edges: params.softenEdges,
  });
}

export function trackDownloadTransparentPng(params: {
  downloadType: "single_png" | "batch_zip";
  fileCount: number;
  fileName: string;
}) {
  trackEvent("download_transparent_png", {
    event_category: "Conversion",
    event_label:
      params.downloadType === "batch_zip"
        ? "ZIP Download All"
        : "Single Transparent PNG",
    value: 1,
    download_type: params.downloadType,
    file_count: params.fileCount,
    file_name: params.fileName,
  });
}
