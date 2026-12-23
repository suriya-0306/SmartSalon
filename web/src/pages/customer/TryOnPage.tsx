import { useCallback, useEffect, useRef, useState, type ChangeEvent } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import { Camera, Scissors, Sparkles, Upload, VideoOff, X } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { NoticeBanner } from '../../components/ui/NoticeBanner';
import { FACE_SHAPES, FACE_SHAPE_NOTES, HAIRSTYLE_CATALOG } from '../../data/hairstyleCatalog';
import { analyzeFaceShape, type FaceAnalysisResult } from '../../services/faceShapeService';
import type { FaceShape, HairstyleOption } from '../../types';

export function TryOnPage() {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [cameraActive, setCameraActive] = useState(false);
  const [cameraReady, setCameraReady] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState('');
  const [analysisResult, setAnalysisResult] = useState<FaceAnalysisResult | null>(null);
  const [uploadedPreview, setUploadedPreview] = useState<string | null>(null);

  const [activeShape, setActiveShape] = useState<FaceShape>('Oval');
  const [previewStyle, setPreviewStyle] = useState<HairstyleOption | null>(null);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
    setCameraReady(false);
  }, []);

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, [stopCamera]);

  useEffect(() => {
    return () => {
      if (uploadedPreview) URL.revokeObjectURL(uploadedPreview);
    };
  }, [uploadedPreview]);

  const startCamera = async () => {
    setAnalysisError('');
    setCameraReady(false);
    if (!navigator.mediaDevices?.getUserMedia) {
      setAnalysisError(
        'Camera access is unavailable in this browser. You can upload a clear front-facing photo instead.'
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
        audio: false,
      });
      streamRef.current = stream;
      setCameraActive(true);

      const video = videoRef.current;
      if (video) {
        video.srcObject = stream;
        await video.play();
        if (video.videoWidth > 0 && video.videoHeight > 0) {
          setCameraReady(true);
        }
      }
    } catch {
      stopCamera();
      setAnalysisError(
        'Camera permission was denied or no camera was found. You can upload a front-facing photo below.'
      );
    }
  };

  const captureAndAnalyze = async () => {
    if (!videoRef.current) return;
    setIsAnalyzing(true);
    setAnalysisError('');

    try {
      const result = await analyzeFaceShape(videoRef.current);
      if (!result) {
        setAnalysisError('No face detected. Face the camera in good lighting and try again.');
        return;
      }
      setAnalysisResult(result);
      setActiveShape(result.shape);
      stopCamera();
    } catch (err) {
      setAnalysisError(
        err instanceof Error
          ? `Face analysis could not run: ${err.message}`
          : 'Could not initialize the MediaPipe face landmarker.'
      );
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handlePhotoUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    stopCamera();
    if (uploadedPreview) URL.revokeObjectURL(uploadedPreview);

    const objectUrl = URL.createObjectURL(file);
    setUploadedPreview(objectUrl);
    setAnalysisError('');
    setIsAnalyzing(true);

    try {
      const img = new Image();
      img.src = objectUrl;
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error('Could not read the selected image.'));
      });

      const result = await analyzeFaceShape(img);
      if (!result) {
        setAnalysisError('No face detected in this photo. Please try a clearer, front-facing photo.');
        setAnalysisResult(null);
        return;
      }

      setAnalysisResult(result);
      setActiveShape(result.shape);
    } catch (err) {
      setAnalysisError(
        err instanceof Error
          ? `Face analysis could not run: ${err.message}`
          : 'Could not initialize the MediaPipe face landmarker.'
      );
      setAnalysisResult(null);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const catalogStyles = HAIRSTYLE_CATALOG[activeShape] ?? [];

  return (
    <div className="space-y-6 animate-fade-in">
      <header>
        <p className="inline-flex items-center gap-1.5 text-xs font-bold tracking-[0.16em] text-[#6e2961]/75 uppercase">
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          MediaPipe Face Shape Analysis
        </p>
        <h1 className="mt-1 text-2xl font-extrabold text-[#12101a] sm:text-3xl">
          Try Hairstyles
        </h1>
        <p className="mt-1 max-w-2xl text-sm text-[#5a4f61]">
          Analyze your face shape directly in your browser to explore tailored hairstyle suggestions.
        </p>
      </header>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Scanner card */}
        <Card className="lg:col-span-5 space-y-4">
          <h2 className="text-base font-extrabold text-[#12101a]">Scan or Upload Your Face</h2>

          <div className="relative flex aspect-[4/3] items-center justify-center overflow-hidden rounded-2xl border border-[#efd4e2] bg-[#1c1324] text-white">
            <video
              ref={videoRef}
              muted
              playsInline
              autoPlay
              onLoadedData={() => setCameraReady(true)}
              onPlaying={() => setCameraReady(true)}
              className={`h-full w-full object-cover scale-x-[-1] ${cameraActive ? 'block' : 'hidden'}`}
            />
            {!cameraActive &&
              (uploadedPreview ? (
                <img
                  src={uploadedPreview}
                  alt="Uploaded photo for face shape analysis"
                  className="h-full w-full object-contain"
                />
              ) : (
                <div className="px-6 text-center text-white/80">
                  <Camera className="mx-auto h-10 w-10 text-[#ffc2e0]" aria-hidden="true" />
                  <p className="mt-3 text-sm font-semibold">Start your camera or upload a photo</p>
                  <p className="mt-1 text-xs text-white/60">
                    Keep your face centered and well lit for accurate landmarks.
                  </p>
                </div>
              ))}
          </div>

          {analysisError && <NoticeBanner tone="error">{analysisError}</NoticeBanner>}

          {analysisResult && (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-emerald-950">
              <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                Detected Face Shape
              </p>
              <p className="mt-1 text-2xl font-extrabold">{analysisResult.shape}</p>
              <p className="mt-1 text-xs text-emerald-800">
                Height-to-width ratio: <strong>{analysisResult.ratio.toFixed(2)}</strong>
              </p>
            </div>
          )}

          <div className="flex flex-wrap gap-2.5">
            {!cameraActive ? (
              <Button variant="plum" onClick={() => void startCamera()} leftIcon={<Camera className="h-4 w-4" />}>
                Scan Face
              </Button>
            ) : (
              <>
                <Button
                  variant="success"
                  loading={isAnalyzing}
                  disabled={!cameraReady}
                  onClick={() => void captureAndAnalyze()}
                  leftIcon={<Sparkles className="h-4 w-4" />}
                >
                  {cameraReady ? 'Analyze Frame' : 'Starting Camera…'}
                </Button>
                <Button variant="outline" onClick={stopCamera} leftIcon={<VideoOff className="h-4 w-4" />}>
                  Stop
                </Button>
              </>
            )}

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={(e) => void handlePhotoUpload(e)}
              className="sr-only"
              aria-label="Upload photo for face shape detection"
            />
            <Button
              variant="outline"
              loading={isAnalyzing && !cameraActive}
              onClick={() => fileInputRef.current?.click()}
              leftIcon={<Upload className="h-4 w-4" />}
            >
              Upload Photo
            </Button>
          </div>
        </Card>

        {/* Recommendations gallery */}
        <Card className="lg:col-span-7 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-extrabold text-[#12101a]">
                Suggestions for {activeShape} Face
              </h2>
              <p className="mt-0.5 text-xs text-[#5a4f61]">{FACE_SHAPE_NOTES[activeShape]}</p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2" role="tablist" aria-label="Face shapes">
            {FACE_SHAPES.map((shape) => (
              <button
                key={shape}
                type="button"
                role="tab"
                aria-selected={activeShape === shape}
                onClick={() => setActiveShape(shape)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                  activeShape === shape
                    ? 'bg-[#12101a] text-white'
                    : 'bg-[#fff0f7] text-[#6e2961] hover:bg-[#ffe1ef]'
                }`}
              >
                {shape}
                {analysisResult?.shape === shape ? ' • Match' : ''}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3">
            {catalogStyles.map((style) => (
              <button
                key={style.key}
                type="button"
                onClick={() => setPreviewStyle(style)}
                className="group overflow-hidden rounded-2xl border border-[#efd4e2] bg-white text-left shadow-xs transition hover:-translate-y-0.5 hover:border-[#ad3375] cursor-pointer"
              >
                <div className="aspect-square overflow-hidden bg-[#f7ebf1]">
                  <img
                    src={style.image}
                    alt={`${style.name} hairstyle for ${style.faceShape} face`}
                    loading="lazy"
                    className="h-full w-full object-cover object-top transition-transform duration-200 group-hover:scale-105"
                  />
                </div>
                <div className="p-2.5">
                  <p className="truncate text-xs font-bold text-[#12101a]">{style.name}</p>
                </div>
              </button>
            ))}
          </div>
        </Card>
      </div>

      {/* Hairstyle preview modal matching HairstyleTryOnView.swift */}
      {previewStyle &&
        createPortal(
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
            role="dialog"
            aria-modal="true"
            aria-labelledby="style-preview-title"
            onClick={() => setPreviewStyle(null)}
          >
            <div
              className="w-full max-w-lg overflow-hidden rounded-3xl bg-[#12101a] text-white shadow-2xl animate-fade-in"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between px-6 py-4 border-b border-white/10">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#ffc2e0]">
                    {previewStyle.faceShape} Face Preview
                  </p>
                  <h3 id="style-preview-title" className="text-lg font-extrabold">
                    {previewStyle.name}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setPreviewStyle(null)}
                  aria-label="Close preview"
                  className="rounded-full p-1.5 text-white/80 hover:bg-white/15 cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="flex max-h-[60vh] items-center justify-center bg-black p-4">
                <img
                  src={previewStyle.image}
                  alt={previewStyle.name}
                  className="max-h-[54vh] w-auto rounded-2xl object-contain"
                />
              </div>

              <div className="flex flex-col gap-3 p-5 sm:flex-row">
                <Button variant="outline" fullWidth onClick={() => setPreviewStyle(null)}>
                  Change Style
                </Button>
                <Link
                  to="/customer/salon"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-emerald-700"
                >
                  <Scissors className="h-4 w-4" aria-hidden="true" />
                  Book Salon
                </Link>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
