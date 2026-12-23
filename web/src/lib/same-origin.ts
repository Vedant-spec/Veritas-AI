// Did a state-changing request come from our own pages? This is the CSRF check.
export function isOwnOrigin(headers: Headers, appUrl: string, trustFetchSite: boolean) {
  if (headers.get("origin") === new URL(appUrl).origin) return true;
  // GitHub Codespaces' port forwarding rewrites Origin. Browsers set Sec-Fetch-Site themselves and page
  // scripts cannot forge it, so "same-origin" is equally good evidence. Enabled only where needed.
  return trustFetchSite && headers.get("sec-fetch-site") === "same-origin";
}
