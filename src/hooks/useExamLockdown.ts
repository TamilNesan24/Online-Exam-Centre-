import { useCallback, useEffect, useRef } from 'react';
import type { ProctoringEventType } from '../types/assessment';

interface UseExamLockdownOptions {
  enabled: boolean;
  requireFullscreen: boolean;
  onViolation: (type: ProctoringEventType, detail: string) => void;
  onFullscreenLost: () => void;
}

export function captureWebcamFrame(videoEl: HTMLVideoElement | null): string {
  if (!videoEl || videoEl.readyState < 2 || videoEl.videoWidth === 0) {
    return '';
  }
  try {
    const canvas = document.createElement('canvas');
    const targetW = 320;
    const targetH = Math.round((videoEl.videoHeight / videoEl.videoWidth) * targetW) || 240;
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) return '';
    ctx.drawImage(videoEl, 0, 0, targetW, targetH);
    return canvas.toDataURL('image/jpeg', 0.55);
  } catch {
    return '';
  }
}

export function useExamLockdown({
  enabled,
  requireFullscreen,
  onViolation,
  onFullscreenLost,
}: UseExamLockdownOptions) {
  const lastEventTsRef = useRef<number>(0);

  const emitThrottledViolation = useCallback(
    (type: ProctoringEventType, detail: string, throttleMs = 1200) => {
      const now = Date.now();
      if (now - lastEventTsRef.current < throttleMs) return;
      lastEventTsRef.current = now;
      onViolation(type, detail);
    },
    [onViolation]
  );

  useEffect(() => {
    if (!enabled) return;

    const handleVisibilityChange = () => {
      if (document.hidden) {
        emitThrottledViolation(
          'tab_switch',
          'Candidate switched away from the active assessment tab.'
        );
      }
    };

    const handleWindowBlur = () => {
      if (!document.hidden) {
        emitThrottledViolation(
          'window_blur',
          'Assessment window lost operating-system input focus.'
        );
      }
    };

    const handleFullscreenChange = () => {
      if (requireFullscreen && !document.fullscreenElement) {
        onFullscreenLost();
        emitThrottledViolation(
          'fullscreen_exit',
          'Mandatory fullscreen lockdown was exited during the assessment.',
          500
        );
      }
    };

    const handleContextMenu = (e: MouseEvent) => {
      e.preventDefault();
      emitThrottledViolation(
        'shortcut_blocked',
        'Secondary context menu invocation blocked during lockdown.',
        2500
      );
    };

    const handleClipboard = (e: ClipboardEvent) => {
      e.preventDefault();
      emitThrottledViolation(
        'clipboard_attempt',
        `Clipboard ${e.type} attempt blocked inside exam runner.`,
        2000
      );
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      const isCtrlOrMeta = e.ctrlKey || e.metaKey;
      const isBlockedCombo =
        e.key === 'F12' ||
        (isCtrlOrMeta && e.shiftKey && ['i', 'j', 'c'].includes(key)) ||
        (isCtrlOrMeta && ['c', 'v', 'x', 'u', 'p', 's'].includes(key));

      if (isBlockedCombo) {
        e.preventDefault();
        e.stopPropagation();
        emitThrottledViolation(
          'shortcut_blocked',
          `Restricted keyboard shortcut (${e.key}) intercepted.`,
          2000
        );
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('blur', handleWindowBlur);
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    document.addEventListener('contextmenu', handleContextMenu);
    document.addEventListener('copy', handleClipboard);
    document.addEventListener('cut', handleClipboard);
    document.addEventListener('paste', handleClipboard);
    window.addEventListener('keydown', handleKeyDown, true);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('blur', handleWindowBlur);
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      document.removeEventListener('contextmenu', handleContextMenu);
      document.removeEventListener('copy', handleClipboard);
      document.removeEventListener('cut', handleClipboard);
      document.removeEventListener('paste', handleClipboard);
      window.removeEventListener('keydown', handleKeyDown, true);
    };
  }, [enabled, requireFullscreen, emitThrottledViolation, onFullscreenLost]);
}
