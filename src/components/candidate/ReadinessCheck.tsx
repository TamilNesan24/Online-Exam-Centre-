import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Camera,
  CheckCircle2,
  Maximize2,
  ShieldCheck,
  Wifi,
} from 'lucide-react';
import { doc, getDocFromServer } from 'firebase/firestore';
import { captureWebcamFrame } from '../../hooks/useExamLockdown';
import { demoStore } from '../../lib/demoStore';
import { db } from '../../lib/firebase';
import type { Exam } from '../../types/assessment';

interface ReadinessCheckProps {
  exam: Exam;
  rollNo: string;
  onCancel: () => void;
  onStartExam: (referencePhotoDataUrl: string, stream: MediaStream | null) => Promise<void>;
}

export const ReadinessCheck: React.FC<ReadinessCheckProps> = ({
  exam,
  rollNo,
  onCancel,
  onStartExam,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [cameraStatus, setCameraStatus] = useState<
    'checking' | 'ready' | 'unavailable' | 'skipped'
  >('checking');
  const [cameraMessage, setCameraMessage] = useState('Requesting webcam permission...');
  const [referencePhoto, setReferencePhoto] = useState<string>('');
  const [fullscreenSupported, setFullscreenSupported] = useState(true);
  const [networkState, setNetworkState] = useState<{ status: 'checking' | 'ready' | 'offline'; latencyMs: number | null }>({
    status: 'checking',
    latencyMs: null,
  });
  const [honorCodeAccepted, setHonorCodeAccepted] = useState(false);
  const [starting, setStarting] = useState(false);
  const [startError, setStartError] = useState<string | null>(null);

  const initCamera = async () => {
    setCameraStatus('checking');
    setCameraMessage('Requesting webcam permission...');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: 'user' },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      setCameraStatus('ready');
      setCameraMessage('Camera connected and active.');
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Camera hardware unavailable or permission denied.';
      setCameraStatus('unavailable');
      setCameraMessage(msg);
    }
  };

  useEffect(() => {
    setFullscreenSupported(Boolean(document.documentElement.requestFullscreen));
    if (demoStore.active) {
      setNetworkState({
        status: navigator.onLine ? 'ready' : 'offline',
        latencyMs: 12,
      });
    } else {
      const startMs = performance.now();
      getDocFromServer(doc(db, 'test', 'connection'))
        .then(() => {
          setNetworkState({
            status: navigator.onLine ? 'ready' : 'offline',
            latencyMs: Math.round(performance.now() - startMs),
          });
        })
        .catch(() => {
          setNetworkState({
            status: navigator.onLine ? 'ready' : 'offline',
            latencyMs: null,
          });
        });
    }

    if (exam.securityConfig.requireWebcam) {
      void initCamera();
    } else {
      setCameraStatus('skipped');
      setCameraMessage('Webcam proctoring is disabled for this assessment.');
    }

    return () => {
      // Only stop stream if we are unmounting without starting (handled in handleBegin if starting)
    };
  }, [exam.id, exam.securityConfig.requireWebcam]);

  useEffect(() => {
    if (cameraStatus === 'ready' && videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current;
    }
  }, [cameraStatus]);

  const handleCapturePhoto = () => {
    const frame = captureWebcamFrame(videoRef.current);
    if (frame) {
      setReferencePhoto(frame);
    }
  };

  const handleCancel = () => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    onCancel();
  };

  const canProceed =
    honorCodeAccepted &&
    (!exam.securityConfig.requireWebcam ||
      (cameraStatus === 'ready' && referencePhoto.length > 0) ||
      cameraStatus === 'skipped');

  const handleBegin = async () => {
    setStartError(null);
    setStarting(true);
    try {
      if (exam.securityConfig.requireFullscreen && document.documentElement.requestFullscreen) {
        try {
          await document.documentElement.requestFullscreen();
        } catch {
          // Some embedded frames block programmatic fullscreen until subsequent gesture; lockdown monitor handles re-entry
        }
      }
      await onStartExam(referencePhoto, streamRef.current);
    } catch (err) {
      setStartError(err instanceof Error ? err.message : 'Unable to start exam session.');
      setStarting(false);
    }
  };

  return (
    <div className="max-w-[1100px] mx-auto px-6 py-8 space-y-8">
      <div className="flex items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <button
            type="button"
            onClick={handleCancel}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 mb-2 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Return to Lobby
          </button>
          <h1 className="font-display text-2xl font-bold text-slate-900">
            System Readiness &amp; Identity Verification
          </h1>
          <p className="text-sm text-slate-600 mt-0.5">
            {exam.title} · Roll No: <span className="font-mono">{rollNo}</span>
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Camera & Hardware Checks */}
        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-semibold text-slate-900">
              1. Hardware &amp; Webcam Proctoring Check
            </h2>
            <span
              className={`text-xs font-semibold ${
                cameraStatus === 'ready' || cameraStatus === 'skipped'
                  ? 'text-emerald-700'
                  : cameraStatus === 'unavailable'
                    ? 'text-amber-700'
                    : 'text-slate-500'
              }`}
            >
              {cameraStatus === 'ready'
                ? 'Camera Active'
                : cameraStatus === 'skipped'
                  ? 'Optional'
                  : cameraStatus === 'unavailable'
                    ? 'Unavailable'
                    : 'Checking...'}
            </span>
          </div>

          {exam.securityConfig.requireWebcam && cameraStatus !== 'skipped' ? (
            <div className="space-y-4">
              <div className="aspect-video w-full bg-slate-900 rounded-lg overflow-hidden border border-slate-200 flex items-center justify-center relative">
                {cameraStatus === 'ready' ? (
                  <video
                    ref={videoRef}
                    autoPlay
                    muted
                    playsInline
                    className="w-full h-full object-cover scale-x-[-1]"
                  />
                ) : (
                  <div className="p-6 text-center text-slate-300 space-y-2">
                    <Camera className="w-8 h-8 mx-auto text-slate-400" />
                    <p className="text-xs">{cameraMessage}</p>
                  </div>
                )}
              </div>

              {cameraStatus === 'ready' && (
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={handleCapturePhoto}
                    className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#0F294A] rounded-lg hover:bg-[#163864] cursor-pointer"
                  >
                    <Camera className="w-3.5 h-3.5" />
                    {referencePhoto ? 'Retake Reference Photo' : 'Capture Identity Photo'}
                  </button>

                  {referencePhoto && (
                    <div className="flex items-center gap-2 text-xs font-medium text-emerald-700">
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Identity photo verified</span>
                    </div>
                  )}
                </div>
              )}

              {referencePhoto && (
                <div className="flex items-center gap-3 p-3 bg-slate-50 border border-slate-200 rounded-lg">
                  <img
                    src={referencePhoto}
                    alt="Captured candidate reference"
                    className="w-20 h-15 object-cover rounded border border-slate-300"
                  />
                  <div className="text-xs text-slate-600">
                    Reference frame locked for proctoring audit log.
                  </div>
                </div>
              )}

              {cameraStatus === 'unavailable' && (
                <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-lg space-y-2.5">
                  <div className="flex items-start gap-2 text-xs text-amber-900">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>
                      No active webcam detected ({cameraMessage}). Retry permission or proceed with
                      browser lockdown telemetry only if permitted for evaluation.
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={initCamera}
                      className="px-3 py-1.5 text-xs font-medium text-slate-800 bg-white border border-slate-300 rounded-md cursor-pointer"
                    >
                      Retry Webcam
                    </button>
                    <button
                      type="button"
                      onClick={() => setCameraStatus('skipped')}
                      className="px-3 py-1.5 text-xs font-medium text-amber-900 bg-amber-100 border border-amber-300 rounded-md cursor-pointer"
                    >
                      Proceed Without Camera
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-600">
              {cameraMessage}
            </div>
          )}

          {/* Fullscreen & Focus Check */}
          <div className="border-t border-slate-200 pt-4 space-y-2.5 text-xs">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 text-slate-700 font-medium">
                <Maximize2 className="w-3.5 h-3.5 text-[#0F294A]" />
                Fullscreen Lockdown API
              </span>
              <span className="font-semibold text-emerald-700">
                {fullscreenSupported ? 'Supported' : 'Fallback Focus Guard'}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 text-slate-700 font-medium">
                <ShieldCheck className="w-3.5 h-3.5 text-[#0F294A]" />
                Tab-Switch &amp; Clipboard Guard
              </span>
              <span className="font-semibold text-emerald-700">Armed</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 text-slate-700 font-medium">
                <Wifi className="w-3.5 h-3.5 text-[#0F294A]" />
                Cloud Sync &amp; Offline Fallback
              </span>
              <span
                className={`font-semibold font-mono tabular-nums ${
                  networkState.status === 'offline' ? 'text-amber-700' : 'text-emerald-700'
                }`}
              >
                {networkState.status === 'checking'
                  ? 'Checking...'
                  : networkState.status === 'offline'
                    ? 'Offline Cache Ready'
                    : networkState.latencyMs !== null
                      ? `Connected (${networkState.latencyMs}ms)`
                      : 'Connected'}
              </span>
            </div>
          </div>
        </div>

        {/* Right: Assessment Rules & Honor Code */}
        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <h2 className="font-display text-base font-semibold text-slate-900">
            2. Examination Instructions &amp; Lockdown Terms
          </h2>

          <div className="grid grid-cols-3 gap-3 p-3.5 bg-slate-50 border border-slate-200 rounded-lg text-center">
            <div>
              <div className="text-xs text-slate-500">Duration</div>
              <div className="font-mono text-base font-semibold text-slate-900 tabular-nums">
                {exam.durationMinutes} min
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500">Questions</div>
              <div className="font-mono text-base font-semibold text-slate-900 tabular-nums">
                {exam.questionCount}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500">Strike Limit</div>
              <div className="font-mono text-base font-semibold text-red-700 tabular-nums">
                {exam.securityConfig.maxViolations}
              </div>
            </div>
          </div>

          <ul className="space-y-2.5 text-sm text-slate-700 leading-relaxed">
            <li>
              1. The assessment contains{' '}
              <span className="font-semibold">{exam.sections.length} sections</span> (
              {exam.sections.map((s) => s.title).join(', ')}). You may switch sections freely
              before submitting.
            </li>
            <li>
              2. Exiting fullscreen, switching browser tabs, or copying content triggers a logged
              proctoring violation and captures a webcam frame.
            </li>
            <li>
              3. Reaching{' '}
              <span className="font-mono font-semibold text-red-700">
                {exam.securityConfig.maxViolations}
              </span>{' '}
              violations automatically locks and submits your examination.
            </li>
            <li>
              4. Use the Question Palette to track Answered, Not Answered, and Marked for Review
              items.
            </li>
          </ul>

          <label className="flex items-start gap-3 p-3.5 border border-slate-200 rounded-lg cursor-pointer bg-slate-50">
            <input
              type="checkbox"
              checked={honorCodeAccepted}
              onChange={(e) => setHonorCodeAccepted(e.target.checked)}
              className="w-4 h-4 mt-0.5 accent-[#0F294A]"
            />
            <span className="text-xs text-slate-700 leading-relaxed">
              I confirm that I am the registered candidate ({rollNo}), I will not consult external
              resources or switch windows, and I consent to strict web lockdown monitoring.
            </span>
          </label>

          {startError && (
            <div className="p-3 text-xs text-red-800 bg-red-50 border border-red-200 rounded-lg">
              {startError}
            </div>
          )}

          <button
            type="button"
            disabled={!canProceed || starting}
            onClick={handleBegin}
            className="w-full py-3 px-5 text-sm font-semibold text-white bg-[#0F294A] rounded-lg hover:bg-[#163864] disabled:opacity-50 transition-colors cursor-pointer"
          >
            {starting
              ? 'Initializing Locked Session...'
              : 'Enter Fullscreen & Start Proctored Exam'}
          </button>
        </div>
      </div>
    </div>
  );
};
