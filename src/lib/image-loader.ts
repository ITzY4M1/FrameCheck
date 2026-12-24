function extensionOf(file: File): string {
  return file.name.split(".").pop()?.toLowerCase() ?? "";
}

function loadNativeImage(url: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve();
    image.onerror = () => reject(new Error("This image format is not supported by your browser."));
    image.src = url;
  });
}

async function convertHeic(file: File): Promise<Blob> {
  const { default: heic2any } = await import("heic2any");
  const result = await heic2any({ blob: file, toType: "image/png" });
  return Array.isArray(result) ? result[0] : result;
}

async function convertTiff(file: File): Promise<Blob> {
  const UTIF = await import("utif");
  const buffer = await file.arrayBuffer();
  const pages = UTIF.decode(buffer);
  const page = pages[0];

  if (!page) throw new Error("The TIFF file contains no readable image.");

  UTIF.decodeImage(buffer, page);
  const rgba = UTIF.toRGBA8(page);
  const canvas = document.createElement("canvas");
  canvas.width = page.width;
  canvas.height = page.height;

  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas is not available in this browser.");

  context.putImageData(
    new ImageData(new Uint8ClampedArray(rgba), page.width, page.height),
    0,
    0,
  );

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => blob ? resolve(blob) : reject(new Error("Could not convert this TIFF image.")),
      "image/png",
    );
  });
}

/**
 * Converts formats that browsers commonly cannot display themselves, then
 * returns a local object URL. No image data is sent to a server.
 */
export async function prepareImageFile(file: File): Promise<string> {
  const extension = extensionOf(file);
  let imageBlob: Blob = file;

  if (extension === "heic" || extension === "heif" || file.type === "image/heic" || file.type === "image/heif") {
    imageBlob = await convertHeic(file);
  } else if (extension === "tif" || extension === "tiff" || file.type === "image/tiff") {
    imageBlob = await convertTiff(file);
  }

  const url = URL.createObjectURL(imageBlob);

  try {
    await loadNativeImage(url);
    return url;
  } catch (error) {
    URL.revokeObjectURL(url);
    throw error;
  }
}
