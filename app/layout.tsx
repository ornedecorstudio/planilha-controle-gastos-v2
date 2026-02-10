import './globals.css'
import Sidebar from '@/components/Sidebar'
import { ToastProvider } from '@/components/Toast'

export const metadata = {
  title: 'ORNE - Categorizador de Faturas',
  description: 'Categorização automática de faturas com IA',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <head>
        <meta charSet="utf-8" />
      </head>
      <body className="bg-neutral-50 min-h-screen">
        <ToastProvider>
          <div className="flex min-h-screen">
            <Sidebar />
            <div className="flex-1 flex flex-col min-h-screen min-w-0">
              <main className="flex-1 w-full max-w-7xl mx-auto px-4 md:px-6 py-6">
                {children}
              </main>
              <footer className="border-t border-neutral-200 bg-white mt-auto">
                <div className="max-w-7xl mx-auto px-4 md:px-6 py-4 text-center text-sm text-neutral-400">
                  ORNE Decor Studio - Sistema de Controle de Despesas
                </div>
              </footer>
            </div>
          </div>
        </ToastProvider>
      </body>
    </html>
  )
}
