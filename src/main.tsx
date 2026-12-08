import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { initRuntimeSecurityGuard } from './security/runtimeGuard.ts';
import './index.css';

try {
  initRuntimeSecurityGuard();
} catch {
  // Continue boot even if browser restricts observer APIs
}

declare global {
  interface Window {
    __IAH_APP_MOUNTED__?: boolean;
    __IAH_VITE_DEV__?: boolean;
  }
}

const rootEl = document.getElementById('root');
if (rootEl) {
  try {
    createRoot(rootEl).render(
      <StrictMode>
        <ErrorBoundary>
          <App />
        </ErrorBoundary>
      </StrictMode>
    );
    window.__IAH_APP_MOUNTED__ = true;
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to start application';
    rootEl.textContent = `inDrive AsaanHub (IAH) failed to initialize: ${message}`;
  }
}
