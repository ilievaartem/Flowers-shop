import { ScrollViewStyleReset, useServerDocumentContext } from 'expo-router/html';
import type { PropsWithChildren } from 'react';

/** The static HTML shell around every web page. Runs only in Node at build time. */
export default function Html({ children }: PropsWithChildren) {
  // Styles, scripts and per-page head tags collected by Expo Router while rendering.
  const { bodyAttributes, bodyNodes, htmlAttributes, headNodes } = useServerDocumentContext();
  return (
    <html lang="en" {...htmlAttributes}>
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
        <meta name="theme-color" content="#F5F6F1" />
        <meta property="og:type" content="website" />
        <meta property="og:site_name" content="Anthology" />
        <ScrollViewStyleReset />
        <style dangerouslySetInnerHTML={{ __html: css }} />
        {headNodes}
      </head>
      <body {...bodyAttributes}>
        {children}
        {bodyNodes}
      </body>
    </html>
  );
}

// Pages are pre-rendered at desktop width, so phones wait for the first client layout.
const css = `
html, body { background: #F5F6F1; -webkit-font-smoothing: antialiased; }
body { overscroll-behavior-y: none; }
:focus-visible { outline: 2px solid #A63D5F; outline-offset: 3px; }
input:focus-visible, textarea:focus-visible { outline: none; }
::selection { background: #EFC9D3; }
@media (max-width: 819px) {
  html:not(.ready) #root { visibility: hidden; }
}
@media (prefers-reduced-motion: reduce) {
  * { transition-duration: 0.01ms !important; }
}
`;
