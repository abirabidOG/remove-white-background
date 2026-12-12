/**
 * Creates a clean, dark geometric sample mark rendered onto an opaque white PNG background
 * so visitors can test white background removal in one click.
 */
export async function createSampleImageFile(): Promise<File> {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Could not initialize Canvas context for sample image.");
  }

  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(0, 0, 512, 512);

  ctx.fillStyle = "#0B0B0D";
  ctx.beginPath();
  ctx.arc(256, 256, 176, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#FFFFFF";
  ctx.beginPath();
  ctx.moveTo(186, 336);
  ctx.lineTo(256, 152);
  ctx.lineTo(326, 336);
  ctx.lineTo(278, 336);
  ctx.lineTo(256, 268);
  ctx.lineTo(234, 336);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#1F8C7F";
  ctx.beginPath();
  ctx.arc(256, 316, 22, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#0B0B0D";
  ctx.beginPath();
  ctx.roundRect(156, 452, 200, 18, 9);
  ctx.fill();

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) {
        reject(new Error("Failed to generate sample PNG image."));
        return;
      }
      resolve(new File([blob], "sample-dark-mark.png", { type: "image/png" }));
    }, "image/png");
  });
}
