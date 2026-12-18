import type { Exam } from '../types/assessment';

function escapeXml(unsafe: string): string {
  return unsafe
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function generateSebConfigXml(exam: Exam, baseUrl: string): string {
  const startUrl = `${baseUrl.replace(/\/$/, '')}/?examCode=${encodeURIComponent(exam.accessCode)}`;
  const allowFullscreen = exam.securityConfig.requireFullscreen;

  return `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>originatorVersion</key>
  <string>VersatileAnts-SEB-Export-1.0</string>
  <key>startURL</key>
  <string>${escapeXml(startUrl)}</string>
  <key>examSessionClearCookiesOnStart</key>
  <true/>
  <key>allowQuit</key>
  <false/>
  <key>allowQuitAfterExam</key>
  <true/>
  <key>ignoreExitKeys</key>
  <true/>
  <key>hashedQuitPassword</key>
  <string></string>
  <key>browserViewMode</key>
  <integer>${allowFullscreen ? 1 : 0}</integer>
  <key>enableBrowserWindowToolbar</key>
  <false/>
  <key>hideBrowserWindowToolbar</key>
  <true/>
  <key>showTaskBar</key>
  <false/>
  <key>showReloadButton</key>
  <false/>
  <key>enableRightMouse</key>
  <false/>
  <key>allowSpellCheck</key>
  <false/>
  <key>allowPreferencesWindow</key>
  <false/>
  <key>browserMediaCaptureCamera</key>
  <${exam.securityConfig.requireWebcam ? 'true' : 'false'}/>
  <key>browserMediaCaptureMicrophone</key>
  <false/>
  <key>enablePrintScreen</key>
  <false/>
  <key>allowScreenSharing</key>
  <false/>
  <key>urlFilterEnable</key>
  <false/>
  <key>examName</key>
  <string>${escapeXml(exam.title)}</string>
  <key>examAccessCode</key>
  <string>${escapeXml(exam.accessCode)}</string>
</dict>
</plist>
`;
}

export function downloadSebConfig(exam: Exam): void {
  const xml = generateSebConfigXml(exam, window.location.origin);
  const blob = new Blob([xml], { type: 'application/seb' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${exam.accessCode}.seb`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
