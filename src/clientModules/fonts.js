// Self-hosted web fonts. Webpack bundles these files into /assets, so pages
// make no requests to Google Fonts and the CSP can keep font-src to 'self'.
import '@fontsource/space-grotesk/400.css';
import '@fontsource/space-grotesk/500.css';
import '@fontsource/space-grotesk/700.css';
import '@fontsource/jetbrains-mono/400.css';
import '@fontsource/jetbrains-mono/600.css';
