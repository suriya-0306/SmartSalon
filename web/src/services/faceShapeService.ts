import type { NormalizedLandmark } from '@mediapipe/tasks-vision';
import { FilesetResolver, FaceLandmarker } from '@mediapipe/tasks-vision';
import type { FaceShape } from '../types';

/**
 * Exact face-shape landmark ratio formula ported from iOS FaceShapeAnalyzer.swift:
 * - leftCheek: 234
 * - rightCheek: 454
 * - chin: 152
 * - forehead: 10
 * - ratio = faceHeight / faceWidth
 *   - ratio > 1.35 -> "Oval"
 *   - ratio < 1.1 -> "Round"
 *   - |width - height| < 0.05 -> "Square"
 *   - else -> "Diamond"
 *
 * Uses the exact `face_landmarker.task` model bundled in the iOS app.
 */
export function classifyFaceShapeFromLandmarks(landmarks: NormalizedLandmark[]): FaceShape {
  const leftCheek = landmarks[234];
  const rightCheek = landmarks[454];
  const chin = landmarks[152];
  const forehead = landmarks[10];

  if (!leftCheek || !rightCheek || !chin || !forehead) {
    throw new Error('Could not read the required facial landmarks from the image.');
  }

  const faceWidth = Math.abs(rightCheek.x - leftCheek.x);
  const faceHeight = Math.abs(chin.y - forehead.y);

  if (faceWidth <= 0.001) {
    throw new Error('Face appears too small or turned away. Please face the camera directly.');
  }

  const ratio = faceHeight / faceWidth;

  if (ratio > 1.35) return 'Oval';
  if (ratio < 1.1) return 'Round';
  if (Math.abs(faceWidth - faceHeight) < 0.05) return 'Square';
  return 'Diamond';
}

let cachedLandmarkerPromise: Promise<FaceLandmarker> | null = null;

async function getLandmarker(): Promise<FaceLandmarker> {
  if (!cachedLandmarkerPromise) {
    cachedLandmarkerPromise = (async () => {
      const vision = await FilesetResolver.forVisionTasks(
        'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.22-rc.20250304/wasm'
      );

      return FaceLandmarker.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath: '/assets/models/face_landmarker.task',
        },
        runningMode: 'IMAGE',
        numFaces: 1,
      });
    })().catch((err) => {
      cachedLandmarkerPromise = null;
      throw err;
    });
  }

  return cachedLandmarkerPromise;
}

export interface FaceAnalysisResult {
  shape: FaceShape;
  ratio: number;
  width: number;
  height: number;
}

export async function analyzeFaceShape(
  source: HTMLImageElement | HTMLCanvasElement | HTMLVideoElement
): Promise<FaceAnalysisResult | null> {
  let analysisTarget: HTMLImageElement | HTMLCanvasElement =
    source instanceof HTMLVideoElement ? document.createElement('canvas') : source;

  if (source instanceof HTMLVideoElement) {
    if (source.readyState < 2 || source.videoWidth === 0 || source.videoHeight === 0) {
      throw new Error('Camera feed is still starting. Wait a moment until your video appears, then try again.');
    }
    const canvas = analysisTarget as HTMLCanvasElement;
    canvas.width = source.videoWidth;
    canvas.height = source.videoHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Could not capture a frame from the camera.');
    }
    ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
  } else if (source instanceof HTMLImageElement) {
    if (!source.complete || source.naturalWidth === 0 || source.naturalHeight === 0) {
      throw new Error('The selected image has not finished loading or has invalid dimensions.');
    }
  } else if (source.width === 0 || source.height === 0) {
    throw new Error('The image canvas has invalid dimensions.');
  }

  const landmarker = await getLandmarker();
  const result = landmarker.detect(analysisTarget);
  const landmarks = result.faceLandmarks?.[0];

  if (!landmarks || landmarks.length < 455) {
    return null;
  }

  const leftCheek = landmarks[234];
  const rightCheek = landmarks[454];
  const chin = landmarks[152];
  const forehead = landmarks[10];

  const width = Math.abs(rightCheek.x - leftCheek.x);
  const height = Math.abs(chin.y - forehead.y);
  const ratio = width > 0.001 ? height / width : 0;

  return {
    shape: classifyFaceShapeFromLandmarks(landmarks),
    ratio,
    width,
    height,
  };
}
