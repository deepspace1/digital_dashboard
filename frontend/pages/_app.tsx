import '../styles/globals.css'
import type { AppProps } from 'next/app'
import { PlatformProvider } from '../lib/usePlatform'

export default function MyApp({ Component, pageProps }: AppProps) {
  return (
    <PlatformProvider>
      <Component {...pageProps} />
    </PlatformProvider>
  )
}
