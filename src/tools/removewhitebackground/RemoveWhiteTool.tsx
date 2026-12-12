import React, { useState, useRef, useEffect, useCallback } from "react";
import {
  Upload,
  Sparkles,
  Download,
  FileArchive,
  AlertCircle,
  Trash2,
  ShieldCheck,
  Info,
  Plus,
} from "lucide-react";
import {
  type LoadedRasterImage,
  MAX_BATCH_IMAGES,
  buildOutputFileName,
  decodeRasterFile,
  downloadAllAsZip,
  formatBytes,
  processWhiteRemoval,
  triggerBlobDownload,
  validateImageFile,
} from "./whiteRemover";
import { createSampleImageFile } from "./sampleImage";
import {
  trackBackgroundRemoved,
  trackDownloadTransparentPng,
} from "./analytics";

export default function RemoveWhiteTool() {
  const [items, setItems] = useState<LoadedRasterImage[]>([]);
  const [threshold, setThreshold] = useState<number>(240);
  const [softenEdges, setSoftenEdges] = useState<boolean>(true);

  const [isDragging, setIsDragging] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isZipping, setIsZipping] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const itemsRef = useRef<LoadedRasterImage[]>([]);

  useEffect(() => {
    itemsRef.current = items;
  }, [items]);

  useEffect(() => {
    return () => {
      for (const item of itemsRef.current) {
        URL.revokeObjectURL(item.originalUrl);
      }
    };
  }, []);

  const processBatchList = useCallback(
    async (
      targetItems: LoadedRasterImage[],
      thresh: number,
      soften: boolean,
      emitEvent: boolean
    ) => {
      setIsProcessing(true);
      try {
        const updated = await Promise.all(
          targetItems.map(async (item) => {
            const res = await processWhiteRemoval(
              item.imageElement,
              item.width,
              item.height,
              thresh,
              soften
            );
            return {
              ...item,
              processedUrl: res.dataUrl,
              processedBlob: res.blob,
              processedSizeBytes: res.blob.size,
              transparentPixelPercent: res.transparentPixelPercent,
            };
          })
        );

        setItems(updated);

        if (emitEvent && updated.length > 0) {
          trackBackgroundRemoved({
            imageCount: updated.length,
            threshold: thresh,
            softenEdges: soften,
          });
        }
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : "Something went wrong while processing your image.";
        setErrorMsg(message);
      } finally {
        setIsProcessing(false);
      }
    },
    []
  );

  useEffect(() => {
    if (items.length === 0) return;

    const timer = setTimeout(() => {
      processBatchList(itemsRef.current, threshold, softenEdges, false);
    }, 35);

    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [threshold, softenEdges]);

  const handleIncomingFiles = async (fileList: FileList | File[]) => {
    setErrorMsg(null);
    const incoming = Array.from(fileList);
    if (incoming.length === 0) return;

    const remainingSlots = MAX_BATCH_IMAGES - items.length;
    if (remainingSlots <= 0) {
      setErrorMsg(
        `Batch limit reached (${MAX_BATCH_IMAGES} images max). Remove an image or clear all to upload new ones.`
      );
      return;
    }

    const errors: string[] = [];
    const validFiles: File[] = [];

    for (const file of incoming) {
      const check = validateImageFile(file);
      if (!check.valid) {
        if (check.error) errors.push(check.error);
      } else {
        validFiles.push(file);
      }
    }

    if (validFiles.length > remainingSlots) {
      errors.push(
        `You can process up to ${MAX_BATCH_IMAGES} images at once. Only the first ${remainingSlots} valid image${
          remainingSlots === 1 ? " was" : "s were"
        } added.`
      );
    }

    const filesToLoad = validFiles.slice(0, remainingSlots);
    if (errors.length > 0) {
      setErrorMsg(errors.join(" "));
    }

    if (filesToLoad.length === 0) return;

    setIsProcessing(true);
    try {
      const newlyDecoded: LoadedRasterImage[] = [];
      for (const file of filesToLoad) {
        try {
          const decoded = await decodeRasterFile(file);
          const processed = await processWhiteRemoval(
            decoded.imageElement,
            decoded.width,
            decoded.height,
            threshold,
            softenEdges
          );
          newlyDecoded.push({
            id: `${file.name}-${file.size}-${Date.now()}-${Math.random()
              .toString(36)
              .slice(2, 7)}`,
            file,
            name: file.name,
            size: file.size,
            width: decoded.width,
            height: decoded.height,
            originalUrl: decoded.originalUrl,
            imageElement: decoded.imageElement,
            processedUrl: processed.dataUrl,
            processedBlob: processed.blob,
            processedSizeBytes: processed.blob.size,
            transparentPixelPercent: processed.transparentPixelPercent,
          });
        } catch (decodeErr) {
          errors.push(
            decodeErr instanceof Error
              ? decodeErr.message
              : `Could not decode ${file.name}.`
          );
        }
      }

      if (errors.length > 0) {
        setErrorMsg(errors.join(" "));
      }

      if (newlyDecoded.length > 0) {
        const merged = [...items, ...newlyDecoded];
        setItems(merged);
        trackBackgroundRemoved({
          imageCount: newlyDecoded.length,
          threshold,
          softenEdges,
        });
      }
    } finally {
      setIsProcessing(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      handleIncomingFiles(e.target.files);
    }
    e.target.value = "";
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleIncomingFiles(e.dataTransfer.files);
    }
  };

  const handleTrySample = async () => {
    setErrorMsg(null);
    try {
      const sample = await createSampleImageFile();
      await handleIncomingFiles([sample]);
    } catch {
      setErrorMsg("Failed to create sample image.");
    }
  };

  const handleRemoveItem = (id: string) => {
    setItems((prev) => {
      const target = prev.find((it) => it.id === id);
      if (target) URL.revokeObjectURL(target.originalUrl);
      return prev.filter((it) => it.id !== id);
    });
  };

  const handleClearAll = () => {
    for (const item of items) {
      URL.revokeObjectURL(item.originalUrl);
    }
    setItems([]);
    setErrorMsg(null);
  };

  const handleDownloadSingle = (item: LoadedRasterImage) => {
    if (!item.processedBlob) return;
    const fileName = buildOutputFileName(item.name);
    triggerBlobDownload(item.processedBlob, fileName);
    trackDownloadTransparentPng({
      downloadType: "single_png",
      fileCount: 1,
      fileName,
    });
  };

  const handleDownloadZip = async () => {
    if (items.length === 0) return;
    setIsZipping(true);
    try {
      const { fileCount } = await downloadAllAsZip(items, "transparent-pngs.zip");
      trackDownloadTransparentPng({
        downloadType: "batch_zip",
        fileCount,
        fileName: "transparent-pngs.zip",
      });
    } catch {
      setErrorMsg("Failed to build ZIP archive. Please try downloading files individually.");
    } finally {
      setIsZipping(false);
    }
  };

  return (
    <section
      aria-label="Remove White Background Workspace"
      className="w-full max-w-5xl mx-auto px-4 sm:px-6 space-y-6"
    >
      <input
        ref={fileInputRef}
        type="file"
        accept=".png,.jpg,.jpeg,image/png,image/jpeg"
        multiple
        onChange={handleFileChange}
        className="sr-only"
        aria-label="Upload PNG or JPG images up to 10 MB each"
      />

      {errorMsg && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-xs sm:text-sm text-red-800"
        >
          <AlertCircle className="h-5 w-5 shrink-0 text-red-600 mt-0.5" aria-hidden="true" />
          <div className="flex-1 font-medium">{errorMsg}</div>
        </div>
      )}

      {items.length === 0 ? (
        <div className="rounded-2xl border border-[#E5E1D6] bg-white p-5 sm:p-8 shadow-xs">
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={(e) => {
              e.preventDefault();
              setIsDragging(false);
            }}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            role="button"
            tabIndex={0}
            aria-label="Drag and drop PNG or JPG images here or press Enter to browse files"
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                fileInputRef.current?.click();
              }
            }}
            className={`cursor-pointer rounded-2xl border-2 border-dashed p-8 sm:p-14 text-center transition-all flex flex-col items-center justify-center gap-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#176E64] ${
              isDragging
                ? "border-[#176E64] bg-[#EBF7F5]/60"
                : "border-[#E5E1D6] bg-[#F4F2EC]/50 hover:border-[#176E64] hover:bg-[#F4F2EC]"
            }`}
          >
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#EBF7F5] text-[#176E64] border border-[#176E64]/20">
              <Upload className="h-7 w-7" aria-hidden="true" />
            </div>

            <div className="space-y-2 max-w-md">
              <p className="text-base sm:text-lg font-bold text-[#0B0B0D]">
                Drop your PNG or JPG images here, or click to browse
              </p>
              <p className="text-xs sm:text-sm text-[#4F4E55] leading-relaxed">
                Accepts <strong className="text-[#0B0B0D]">PNG and JPG</strong> up to{" "}
                <strong className="text-[#0B0B0D]">10 MB</strong> each, up to{" "}
                <strong className="text-[#0B0B0D]">10 images</strong> at once.
              </p>
            </div>

            <div
              className="flex flex-wrap items-center justify-center gap-3 pt-2"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={isProcessing}
                className="inline-flex items-center gap-2 rounded-full bg-[#176E64] hover:bg-[#115E59] text-white px-6 py-3 text-sm font-bold shadow-xs transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#176E64]"
              >
                <Upload className="h-4 w-4" aria-hidden="true" />
                <span>{isProcessing ? "Processing..." : "Browse Files"}</span>
              </button>

              <button
                type="button"
                onClick={handleTrySample}
                disabled={isProcessing}
                className="inline-flex items-center gap-2 rounded-full border border-[#E5E1D6] bg-white hover:border-[#176E64] hover:text-[#176E64] text-[#0B0B0D] px-5 py-3 text-sm font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#176E64]"
              >
                <Sparkles className="h-4 w-4 text-[#176E64]" aria-hidden="true" />
                <span>Try a sample image</span>
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div
          className="space-y-6"
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={(e) => {
            e.preventDefault();
            setIsDragging(false);
          }}
          onDrop={handleDrop}
        >
          <div className="rounded-2xl border border-[#E5E1D6] bg-white p-5 sm:p-7 shadow-xs space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
              <div className="md:col-span-7 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="white-threshold-slider"
                    className="text-sm font-bold text-[#0B0B0D]"
                  >
                    How white counts as white
                  </label>
                  <span
                    data-testid="threshold-value"
                    className="rounded-full bg-[#EBF7F5] border border-[#176E64]/25 px-3 py-0.5 font-mono text-sm font-extrabold text-[#176E64]"
                  >
                    {threshold}
                  </span>
                </div>

                <input
                  id="white-threshold-slider"
                  type="range"
                  min={200}
                  max={255}
                  step={1}
                  value={threshold}
                  onChange={(e) => setThreshold(Number(e.target.value))}
                  aria-label="How white counts as white threshold slider"
                  className="w-full h-2 rounded-full cursor-pointer bg-[#F4F2EC] accent-[#176E64]"
                />

                <div className="flex items-center justify-between text-[11px] text-[#4F4E55]">
                  <span>200 (Removes off-white too)</span>
                  <span>240 (Default)</span>
                  <span>255 (Pure white only)</span>
                </div>
                <p className="text-xs text-[#4F4E55]">
                  Pixels brighter than the threshold become transparent. Previews update live.
                </p>
              </div>

              <div className="md:col-span-5 rounded-2xl border border-[#E5E1D6] bg-[#F4F2EC]/60 p-4 flex items-center justify-between gap-4">
                <div className="space-y-1">
                  <span
                    id="soften-edges-label"
                    className="block text-sm font-bold text-[#0B0B0D]"
                  >
                    Soften edges
                  </span>
                  <span className="block text-xs text-[#4F4E55]">
                    Feathers the cut edge by 1 pixel so results do not look jagged.
                  </span>
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={softenEdges}
                  aria-labelledby="soften-edges-label"
                  onClick={() => setSoftenEdges((prev) => !prev)}
                  className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#176E64] ${
                    softenEdges ? "bg-[#176E64]" : "bg-[#C9C7C1]"
                  }`}
                >
                  <span
                    className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition duration-200 ${
                      softenEdges ? "translate-x-5" : "translate-x-0.5"
                    }`}
                  />
                </button>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-4 border-t border-[#E5E1D6]">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold text-[#0B0B0D]">
                  {items.length} of {MAX_BATCH_IMAGES} images
                </span>
                {items.length < MAX_BATCH_IMAGES && (
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#E5E1D6] bg-[#F4F2EC] hover:border-[#176E64] hover:text-[#176E64] px-3.5 py-1.5 text-xs font-bold text-[#0B0B0D] transition-colors"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Add Images</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleClearAll}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#E5E1D6] bg-white hover:border-red-300 hover:text-red-700 px-3.5 py-1.5 text-xs font-bold text-[#4F4E55] transition-colors"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Clear All</span>
                </button>
              </div>

              <button
                type="button"
                onClick={handleDownloadZip}
                disabled={isZipping || isProcessing}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-full bg-[#176E64] hover:bg-[#115E59] disabled:opacity-60 text-white px-6 py-3 text-sm font-extrabold shadow-xs transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#176E64]"
              >
                <FileArchive className="h-4 w-4" aria-hidden="true" />
                <span>{isZipping ? "Packaging ZIP..." : "Download All as ZIP"}</span>
              </button>
            </div>
          </div>

          <div className="space-y-5">
            {items.map((item) => (
              <div
                key={item.id}
                data-testid={`image-card-${item.name}`}
                className="rounded-2xl border border-[#E5E1D6] bg-white p-5 sm:p-6 shadow-xs space-y-5"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#E5E1D6]">
                  <div className="min-w-0">
                    <p className="text-sm sm:text-base font-bold text-[#0B0B0D] truncate">
                      {item.name}
                    </p>
                    <p className="text-xs text-[#4F4E55] mt-0.5">
                      {item.width}×{item.height} px • Original {formatBytes(item.size)} → Transparent PNG{" "}
                      <strong className="text-[#0B0B0D]">
                        {formatBytes(item.processedSizeBytes)}
                      </strong>{" "}
                      ({item.transparentPixelPercent}% transparent)
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleDownloadSingle(item)}
                      className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 rounded-full bg-[#176E64] hover:bg-[#115E59] text-white px-4 py-2 text-xs font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#176E64]"
                    >
                      <Download className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Download Transparent PNG</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleRemoveItem(item.id)}
                      aria-label={`Remove ${item.name}`}
                      className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#E5E1D6] bg-white text-[#4F4E55] hover:border-red-300 hover:text-red-700 transition-colors"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-[#4F4E55]">
                      <span>Before</span>
                      <span>Original</span>
                    </div>
                    <div className="rounded-2xl border border-[#E5E1D6] bg-white h-56 sm:h-64 p-4 flex items-center justify-center overflow-hidden">
                      <img
                        src={item.originalUrl}
                        alt={`Original image before white background removal: ${item.name}`}
                        className="max-h-full max-w-full object-contain"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-[#176E64]">
                      <span>After</span>
                      <span>Transparent PNG Preview</span>
                    </div>
                    <div
                      data-testid={`after-checkerboard-${item.name}`}
                      className="rounded-2xl border border-[#E5E1D6] bg-transparency-grid h-56 sm:h-64 p-4 flex items-center justify-center overflow-hidden"
                    >
                      <img
                        src={item.processedUrl}
                        alt={`Transparent PNG result after white background removal: ${item.name}`}
                        className="max-h-full max-w-full object-contain"
                      />
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="space-y-3 pt-1">
        <div className="rounded-2xl border border-[#E5E1D6] bg-[#F4F2EC] p-4 flex items-start gap-3 max-w-3xl mx-auto">
          <Info className="h-4 w-4 shrink-0 text-[#176E64] mt-0.5" aria-hidden="true" />
          <p className="text-xs sm:text-sm text-[#4F4E55] leading-relaxed">
            Works best on logos and graphics on a plain white background. Photos with white areas may lose detail, check the preview before you download.
          </p>
        </div>

        <div className="flex justify-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#E5E1D6] bg-[#F4F2EC] px-4 py-2 text-xs font-semibold text-[#4F4E55] text-center">
            <ShieldCheck className="h-4 w-4 shrink-0 text-[#176E64]" aria-hidden="true" />
            <span>
              100% private. Your images are processed in your browser and never uploaded.
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
