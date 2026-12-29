import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';

const style = document.createElement('style');
style.textContent = `
  body { margin: 0; font-family: system-ui, -apple-system, sans-serif; background: #f8fafc; color: #0f172a; }
  main { max-width: 900px; margin: 0 auto; padding: 36px 20px; }
  header { display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; flex-wrap: wrap; margin-bottom: 24px; }
  h1 { margin: 0; font-size: 32px; }
  nav { display: flex; gap: 8px; flex-wrap: wrap; margin-bottom: 24px; }
  nav button { padding: 8px 14px; border-radius: 8px; border: 1px solid #cbd5e1; background: #fff; cursor: pointer; font-weight: 500; }
  section { background: #fff; border: 1px solid #e2e8f0; border-radius: 12px; padding: 24px; }
  section > div { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 14px; }
  section span { border: 1px solid #cbd5e1; background: #f8fafc; border-radius: 8px; padding: 6px 12px; font-size: 14px; }
`;
document.head.appendChild(style);

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>
);
