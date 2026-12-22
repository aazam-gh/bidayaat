import Script from 'next/script';
import AppLoading from './app-loading';

export default function HomePage() {
  return (
    <>
      <div id="app">
        <AppLoading />
      </div>
      <Script src={(process.env.NEXT_PUBLIC_BIDAYAAT_ASSET_ROOT || '') + '/bidayaat-app.js'} type="module" strategy="afterInteractive" />
    </>
  );
}
