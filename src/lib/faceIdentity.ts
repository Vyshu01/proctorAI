// FEATURE 9: in-browser identity match.
// Uses the TensorFlow.js Face Mesh runtime (not the CDN MediaPipe WASM, which aborts in many browsers).

import * as tf from "@tensorflow/tfjs";
import * as faceLandmarksDetection from "@tensorflow-models/face-landmarks-detection";

const KEY_LANDMARKS = [33, 263, 1, 152, 61, 291, 10, 234, 454];
const MATCH_THRESHOLD = 0.58;

let detector: faceLandmarksDetection.FaceLandmarksDetector | null = null;
let detectorPromise: Promise<faceLandmarksDetection.FaceLandmarksDetector> | null = null;

async function getDetector(): Promise<faceLandmarksDetection.FaceLandmarksDetector> {
  if (detector) return detector;
  if (!detectorPromise) {
    detectorPromise = (async () => {
      try {
        await tf.setBackend("webgl");
      } catch {
        await tf.setBackend("cpu");
      }
      await tf.ready();
      const created = await faceLandmarksDetection.createDetector(
        faceLandmarksDetection.SupportedModels.MediaPipeFaceMesh,
        {
          runtime: "tfjs",
          refineLandmarks: false,
          maxFaces: 2,
        }
      );
      detector = created;
      return created;
    })().catch((err) => {
      detectorPromise = null;
      detector = null;
      throw err;
    });
  }
  return detectorPromise;
}

function sourceToCanvas(
  source: HTMLImageElement | HTMLVideoElement | HTMLCanvasElement
): HTMLCanvasElement {
  if (source instanceof HTMLCanvasElement) return source;

  const width = source instanceof HTMLVideoElement ? source.videoWidth : source.naturalWidth || source.width;
  const height = source instanceof HTMLVideoElement ? source.videoHeight : source.naturalHeight || source.height;
  if (!width || !height) {
    throw new Error("Camera or photo is not ready yet. Wait for the preview, then try again.");
  }

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  canvas.getContext("2d")?.drawImage(source, 0, 0, width, height);
  return canvas;
}

function faceBox(face: faceLandmarksDetection.Face): { xMin: number; yMin: number; width: number; height: number } {
  if (face.box && face.box.width > 0 && face.box.height > 0) {
    return face.box;
  }
  const xs = face.keypoints.map((p) => p.x);
  const ys = face.keypoints.map((p) => p.y);
  const xMin = Math.min(...xs);
  const yMin = Math.min(...ys);
  return { xMin, yMin, width: Math.max(...xs) - xMin || 1, height: Math.max(...ys) - yMin || 1 };
}

function normalizeLandmarks(face: faceLandmarksDetection.Face): number[] {
  const box = faceBox(face);
  const width = Math.max(box.width, 1);
  const height = Math.max(box.height, 1);
  return KEY_LANDMARKS.flatMap((index) => {
    const point = face.keypoints[index];
    if (!point) return [0, 0];
    return [(point.x - box.xMin) / width, (point.y - box.yMin) / height];
  });
}

function similarity(a: number[], b: number[]): number {
  const len = Math.min(a.length, b.length);
  if (len === 0) return 0;
  let sum = 0;
  for (let i = 0; i < len; i++) {
    const d = a[i] - b[i];
    sum += d * d;
  }
  const rmse = Math.sqrt(sum / len);
  return Math.max(0, Math.min(1, 1 - rmse * 2.4));
}

function friendlyModelError(err: unknown): Error {
  const raw = String((err as Error)?.message || err || "");
  if (/abort|wasm|jsStackTrace|Aborted|RuntimeError/i.test(raw)) {
    return new Error("Face model failed to start. Refresh the page, wait a few seconds, then click Match live face again.");
  }
  return err instanceof Error ? err : new Error(raw || "Identity check failed.");
}

export async function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Could not load the registered identity photo. Recapture it on the dashboard."));
    img.src = src;
  });
}

export async function compareIdentityPhotos(
  registered: HTMLImageElement,
  live: HTMLVideoElement | HTMLCanvasElement | HTMLImageElement
): Promise<{ match: boolean; score: number; reason: string }> {
  try {
    const liveCanvas = sourceToCanvas(live);
    const registeredCanvas = sourceToCanvas(registered);
    const model = await getDetector();

    // Sequential — one detector cannot estimate two frames at the same time
    const registeredFaces = await model.estimateFaces(registeredCanvas);
    const liveFaces = await model.estimateFaces(liveCanvas);

    if (registeredFaces.length === 0) {
      return { match: false, score: 0, reason: "No face found in your registered photo. Recapture a clear front-facing photo." };
    }
    if (liveFaces.length === 0) {
      return { match: false, score: 0, reason: "No face found in the live camera. Look straight at the webcam and try again." };
    }
    if (liveFaces.length > 1) {
      return { match: false, score: 0, reason: "More than one face is visible. Only the exam taker should be in frame." };
    }

    const score = similarity(normalizeLandmarks(registeredFaces[0]), normalizeLandmarks(liveFaces[0]));
    if (score >= MATCH_THRESHOLD) {
      return { match: true, score, reason: "Identity matched. You may start the exam." };
    }
    return {
      match: false,
      score,
      reason: "Live face does not match the registered photo closely enough. Sit in good light and look at the camera.",
    };
  } catch (err) {
    throw friendlyModelError(err);
  }
}

export async function captureVideoFrame(video: HTMLVideoElement | null, quality = 0.72): Promise<Blob | null> {
  if (!video) return null;

  for (let i = 0; i < 12 && (!video.videoWidth || !video.videoHeight); i++) {
    await new Promise((resolve) => setTimeout(resolve, 80));
  }

  if (!video.videoWidth || !video.videoHeight) return null;

  const canvas = document.createElement("canvas");
  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;
  canvas.getContext("2d")?.drawImage(video, 0, 0);
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), "image/jpeg", quality);
  });
}
