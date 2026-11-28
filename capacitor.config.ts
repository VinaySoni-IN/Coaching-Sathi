import type { CapacitorConfig } from '@capacitor/cli';

// The Android build wraps the same web bundle the PWA ships, so the APK and the site are one codebase.
// `webDir` is what `vite build` produces; `npx cap sync android` copies it into the native project.
const config: CapacitorConfig = {
  appId: 'com.vinaysoni.coachingsathi',
  appName: 'Coaching Sathi',
  webDir: 'dist',
  // The app is a single page with hash-free routes; the WebView must not intercept them as server paths.
  server: {
    androidScheme: 'https',
  },
  android: {
    backgroundColor: '#0b0b0c',
  },
};

export default config;
