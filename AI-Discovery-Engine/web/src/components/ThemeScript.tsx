import Script from "next/script";

/** Runs before paint so galactic dark mode does not flash light first. */
export function ThemeScript() {
  return (
    <Script id="ade-theme-boot" strategy="beforeInteractive">{`(function(){try{var t=localStorage.getItem('ade-theme');var d=t==='dark'||(t!=='light'&&window.matchMedia('(prefers-color-scheme: dark)').matches);if(d)document.documentElement.classList.add('dark');}catch(e){}})();`}</Script>
  );
}
