// Requirement: GA4 page analytics for the deployed web app.
// Approach: app.html loads gtag.js, and this bundled module queues the setup
//   calls, so no inline script is needed (same pattern as dm-website).
// Alternatives: the inline Google snippet — Rejected, it would break under a
//   `script-src 'self'` CSP.
export const GA_MEASUREMENT_ID = 'G-567WQNPK7T';

export function initAnalytics(): void {
  window.dataLayer = window.dataLayer || [];
  window.gtag = function () {
    // gtag.js only treats `arguments` objects as commands and ignores arrays.
    // eslint-disable-next-line prefer-rest-params
    window.dataLayer.push(arguments);
  };
  window.gtag('js', new Date());
  window.gtag('config', GA_MEASUREMENT_ID);
}
