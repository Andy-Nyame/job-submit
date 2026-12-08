import type { SVGProps } from "react";

export function AppMark({ className, ...props }: SVGProps<SVGSVGElement>) {
  return (
    <svg className={className} fill="none" viewBox="0 0 48 48" aria-hidden="true" {...props}>
      <path d="M8 10.5c6-2.7 11.3-2.2 16 1.6v26c-4.7-3.8-10-4.3-16-1.6v-26Z" fill="currentColor" opacity=".2" />
      <path d="M40 10.5c-6-2.7-11.3-2.2-16 1.6v26c4.7-3.8 10-4.3 16-1.6v-26Z" fill="currentColor" opacity=".38" />
      <path d="M8 10.5c6-2.7 11.3-2.2 16 1.6 4.7-3.8 10-4.3 16-1.6v26c-6-2.7-11.3-2.2-16 1.6-4.7-3.8-10-4.3-16-1.6v-26Z" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" />
      <path d="m27.5 25 3.2 3.2 7-7.4" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" />
    </svg>
  );
}

export function MenuIcon(props: SVGProps<SVGSVGElement>) {
  return <svg fill="none" viewBox="0 0 24 24" aria-hidden="true" {...props}><path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" strokeLinecap="round" strokeWidth="1.8" /></svg>;
}

export function MoonIcon(props: SVGProps<SVGSVGElement>) {
  return <svg fill="none" viewBox="0 0 24 24" aria-hidden="true" {...props}><path d="M20 15.2A8.1 8.1 0 0 1 8.8 4a8.1 8.1 0 1 0 11.2 11.2Z" stroke="currentColor" strokeLinejoin="round" strokeWidth="1.8" /></svg>;
}

export function UploadIcon(props: SVGProps<SVGSVGElement>) {
  return <svg fill="none" viewBox="0 0 24 24" aria-hidden="true" {...props}><path d="M12 16V4m0 0L7.5 8.5M12 4l4.5 4.5M5 14.5v4A1.5 1.5 0 0 0 6.5 20h11a1.5 1.5 0 0 0 1.5-1.5v-4" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" /></svg>;
}

export function GoogleIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" {...props}>
      <path fill="#4285F4" d="M21.6 12.23c0-.71-.06-1.4-.18-2.07H12v3.92h5.38a4.6 4.6 0 0 1-2 3.02v2.55h3.24c1.9-1.75 2.98-4.32 2.98-7.42Z" />
      <path fill="#34A853" d="M12 22c2.7 0 4.98-.9 6.63-2.35l-3.24-2.55c-.9.6-2.05.96-3.39.96-2.61 0-4.82-1.77-5.61-4.14H3.04v2.63A10 10 0 0 0 12 22Z" />
      <path fill="#FBBC05" d="M6.39 13.92A6.02 6.02 0 0 1 6.07 12c0-.67.12-1.32.32-1.92V7.45H3.04A10 10 0 0 0 2 12c0 1.61.38 3.14 1.04 4.55l3.35-2.63Z" />
      <path fill="#EA4335" d="M12 5.94c1.47 0 2.79.51 3.83 1.5l2.87-2.88A9.64 9.64 0 0 0 12 2a10 10 0 0 0-8.96 5.45l3.35 2.63C7.18 7.71 9.39 5.94 12 5.94Z" />
    </svg>
  );
}
