import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { ErrorBoundary, FirebaseAuthProvider } from './contexts/FirebaseAuthContext.tsx';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    <FirebaseAuthProvider>
      <App />
    </FirebaseAuthProvider>
  </ErrorBoundary>
);
