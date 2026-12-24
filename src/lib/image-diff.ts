export type DiffStats = {
  width: number;
  height: number;
  totalPixels: number;
  changedPixels: number;
  differencePercent: number;
  averageDifference: number;
};

export type DiffResult = {
  dataUrl: string;
  stats: DiffStats;
};

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("The selected image could not be read."));
    image.src = src;
  });
}

/**
 * Compares two images in the browser and creates a magenta heatmap.
 * Sensitivity is a 0–100 threshold: lower values detect subtler changes.
 */
export async function createImageDiff(
  beforeSrc: string,
  afterSrc: string,
  sensitivity: number,
): Promise<DiffResult> {
  const [before, after] = await Promise.all([
    loadImage(beforeSrc),
    loadImage(afterSrc),
  ]);

  const width = Math.max(before.naturalWidth, after.naturalWidth);
  const height = Math.max(before.naturalHeight, after.naturalHeight);
  const totalPixels = width * height;

  if (!width || !height || totalPixels > 16_000_000) {
    throw new Error("These images are too large to compare safely in this browser. Try smaller screenshots.");
  }

  const beforeCanvas = document.createElement("canvas");
  const afterCanvas = document.createElement("canvas");
  beforeCanvas.width = afterCanvas.width = width;
  beforeCanvas.height = afterCanvas.height = height;

  const beforeContext = beforeCanvas.getContext("2d", { willReadFrequently: true });
  const afterContext = afterCanvas.getContext("2d", { willReadFrequently: true });

  if (!beforeContext || !afterContext) {
    throw new Error("Canvas is not available in this browser.");
  }

  beforeContext.fillStyle = "#ffffff";
  afterContext.fillStyle = "#ffffff";
  beforeContext.fillRect(0, 0, width, height);
  afterContext.fillRect(0, 0, width, height);
  beforeContext.drawImage(before, 0, 0, width, height);
  afterContext.drawImage(after, 0, 0, width, height);

  const a = beforeContext.getImageData(0, 0, width, height).data;
  const b = afterContext.getImageData(0, 0, width, height).data;
  const output = beforeContext.createImageData(width, height);
  const threshold = Math.round((sensitivity / 100) * 441);
  let changedPixels = 0;
  let totalDifference = 0;

  for (let i = 0; i < a.length; i += 4) {
    const red = Math.abs(a[i] - b[i]);
    const green = Math.abs(a[i + 1] - b[i + 1]);
    const blue = Math.abs(a[i + 2] - b[i + 2]);
    const distance = Math.sqrt(red * red + green * green + blue * blue);
    totalDifference += distance;

    if (distance > threshold) {
      changedPixels += 1;
      const intensity = Math.min(255, 90 + Math.round((distance / 441) * 165));
      output.data[i] = 190;
      output.data[i + 1] = Math.max(35, 120 - Math.round((distance / 441) * 80));
      output.data[i + 2] = 255;
      output.data[i + 3] = intensity;
    } else {
      output.data[i] = 18;
      output.data[i + 1] = 18;
      output.data[i + 2] = 27;
      output.data[i + 3] = 255;
    }
  }

  beforeContext.putImageData(output, 0, 0);

  return {
    dataUrl: beforeCanvas.toDataURL("image/png"),
    stats: {
      width,
      height,
      totalPixels,
      changedPixels,
      differencePercent: totalPixels ? (changedPixels / totalPixels) * 100 : 0,
      averageDifference: totalPixels ? totalDifference / totalPixels : 0,
    },
  };
}
