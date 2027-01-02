export type Platform = 'ios' | 'android' | 'desktop'

export interface Browser {
  platform: Platform
  /** What to call it in a sentence, such as "Chrome" or "Instagram". */
  name: string
  /** A browser inside another app. These cannot add anything to a home screen. */
  inApp: boolean
  /** Safari on an iPhone or iPad, the browser that installs web apps there. */
  safari: boolean
}

const IN_APP: [RegExp, string][] = [
  [/Instagram/, 'Instagram'],
  [/FBAN|FBAV|FB_IAB/, 'Facebook'],
  [/LinkedInApp/, 'LinkedIn'],
  [/Twitter/, 'X'],
  [/musical_ly|BytedanceWebview|TikTok/, 'TikTok'],
  [/Snapchat/, 'Snapchat'],
  [/Pinterest/, 'Pinterest'],
  [/WhatsApp/, 'WhatsApp'],
  [/Line\//, 'LINE'],
  [/GSA\//, 'the Google app'],
]

const IOS_BROWSERS: [RegExp, string][] = [
  [/CriOS/, 'Chrome'],
  [/FxiOS/, 'Firefox'],
  [/EdgiOS/, 'Edge'],
  [/OPiOS|OPT\//, 'Opera'],
  [/DuckDuckGo/, 'DuckDuckGo'],
]

const ANDROID_BROWSERS: [RegExp, string][] = [
  [/SamsungBrowser/, 'Samsung Internet'],
  [/EdgA/, 'Edge'],
  [/Firefox/, 'Firefox'],
  [/OPR\//, 'Opera'],
  [/Chrome/, 'Chrome'],
]

const match = (list: [RegExp, string][], ua: string) => list.find(([re]) => re.test(ua))?.[1]

/** iPadOS reports itself as a Mac, so touch points are what separate the two. */
export function detectBrowser(ua = navigator.userAgent, touchPoints = navigator.maxTouchPoints): Browser {
  const app = match(IN_APP, ua)
  if (/iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && touchPoints > 1)) {
    const other = match(IOS_BROWSERS, ua)
    // Every real browser on iOS says Safari/ in its user agent. A web view inside an app does not.
    const webView = !/Safari\//.test(ua)
    const inApp = !!app || webView
    return { platform: 'ios', name: app ?? other ?? (webView ? 'this app' : 'Safari'), inApp, safari: !inApp && !other }
  }
  if (/Android/.test(ua)) {
    const inApp = !!app || /; wv\)/.test(ua)
    return { platform: 'android', name: app ?? (inApp ? 'this app' : match(ANDROID_BROWSERS, ua) ?? 'this browser'), inApp, safari: false }
  }
  return { platform: 'desktop', name: 'this browser', inApp: false, safari: false }
}

/**
 * Safari deletes what a site saved after seven days of use with no visit to
 * that site. An installed app is exempt. This is true for Safari on a Mac too.
 */
export function isSafari(ua = navigator.userAgent, touchPoints = navigator.maxTouchPoints): boolean {
  const browser = detectBrowser(ua, touchPoints)
  if (browser.platform === 'ios') return browser.safari
  return browser.platform === 'desktop' && /Safari\//.test(ua) && !/Chrom(e|ium)\/|Edg\/|OPR\//.test(ua)
}

/**
 * A link that opens a page in Safari from another browser or from inside an app.
 * Apple does not document it. It works on iOS 17 and later and does nothing on
 * iOS 16, so always offer copying the link next to it.
 */
export const safariLink = (url: string) => `x-safari-${url}`

/** A link that hands a page to Chrome from inside an Android app. */
export function chromeLink(url: string): string {
  const { host, pathname } = new URL(url)
  return `intent://${host}${pathname}#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=${encodeURIComponent(url)};end`
}
