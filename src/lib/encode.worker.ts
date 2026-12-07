import encode from '@jsquash/jpeg/encode';

self.onmessage = async (e: MessageEvent<{ id: number; image: ImageData; quality: number }>) => {
  const { id, image, quality } = e.data;
  try {
    // Baseline, not progressive: older upload forms reject progressive JPEGs.
    const buffer = await encode(image, { quality, progressive: false, baseline: true });
    self.postMessage({ id, buffer }, { transfer: [buffer] });
  } catch (err) {
    self.postMessage({ id, error: String(err) });
  }
};
