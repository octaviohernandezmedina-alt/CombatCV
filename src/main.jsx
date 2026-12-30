import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';

const baseStyle = document.createElement('style');
baseStyle.id = 'combatcv-base-style';
baseStyle.textContent = `
  html, body, #root {
    margin: 0;
    min-height: 100%;
    background-color: #f4efe4;
    color: #161513;
    font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    -webkit-font-smoothing: antialiased;
  }
`;
if (!document.getElementById('combatcv-base-style')) {
  document.head.prepend(baseStyle);
}

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/service-worker.js').catch(() => {});
  });
}

function mountApp() {
  createRoot(document.getElementById('root')).render(
    <StrictMode>
      <App />
    </StrictMode>
  );
}

if (!window.tailwind) {
  const tailwindScript = document.createElement('script');
  tailwindScript.src = 'https://cdn.tailwindcss.com';
  tailwindScript.onload = mountApp;
  tailwindScript.onerror = mountApp;
  document.head.appendChild(tailwindScript);
} else {
  mountApp();
}
