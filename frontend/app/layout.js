import './globals.css';
import Providers from '@/components/Providers';
import ChatWidget from '@/components/ChatWidget';

export const metadata = {
  title: { default: 'EcoCycle – Smart Waste Collection & Recycling', template: '%s | EcoCycle' },
  description: 'Request waste pickups, pay by actual weight and track how your waste is recycled. EcoCycle makes recycling simple for households and businesses.',
  icons: { icon: '/favicon.svg' },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" data-theme="ecocycle" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: "try{var t=localStorage.getItem('ecocycle-theme');if(t==='ecocycle-dark'||t==='ecocycle')document.documentElement.dataset.theme=t}catch(e){}" }} />
      </head>
      <body className="flex min-h-screen flex-col">
        <Providers>{children}</Providers>
        <ChatWidget />
      </body>
    </html>
  );
}
