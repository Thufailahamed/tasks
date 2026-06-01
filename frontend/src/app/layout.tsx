import './globals.css';
import './canvas.css';
import './marketing.css';
import './auth.css';
import './enterprise.css';
import { AuthProvider } from '../context/auth.context';
import { WebSocketProvider } from '../context/websocket.context';
import InteractiveBackground from './components/InteractiveBackground';

export const metadata = {
  title: 'Synapsole | Work Management',
  description: 'Enterprise task and user management for modern teams.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      </head>
      <body className="dot-grid-surface">
        <InteractiveBackground />
        <div className="site-content">
          <AuthProvider>
            <WebSocketProvider>
              {children}
            </WebSocketProvider>
          </AuthProvider>
        </div>
      </body>
    </html>
  );
}
