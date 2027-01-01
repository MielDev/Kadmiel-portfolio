import { Injectable, Inject, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Observable, catchError, finalize, map, of, BehaviorSubject, Subject } from 'rxjs';
import { environment } from '../../environments/environment';
import { ApiResponse } from '../models/api-response.model';

export type AnalyticsEventType =
  | 'pageview'
  | 'section_view'
  | 'click'
  | 'contact_submit'
  | 'contact_success'
  | 'contact_error';

export interface TrackPayload {
  consent_analytics: boolean;
  event_type: string | null;
  page: string | null;
  path: string | null;
  source: string | null;
  referrer: string | null;
  utm_source: string | null;
  utm_medium: string | null;
  utm_campaign: string | null;
  utm_content: string | null;
  utm_term: string | null;
  country: string | null;
  device: string | null;
  session_id: string | null;
}

/**
 * Rien n'est envoyé (API ou Google) tant que le visiteur n'a pas accepté.
 *
 * SSR-safe: every browser API (localStorage, window, document, navigator, crypto)
 * is guarded by `isPlatformBrowser`. On the server, `track()` is a no-op so the
 * prerender step doesn't crash and doesn't pollute analytics with bot hits.
 */
@Injectable({
  providedIn: 'root',
})
export class AnalyticsService {
  private readonly storageKey = 'analytics_consent';
  private readonly consentDateKey = 'analytics_consent_date';
  private readonly sessionKey = 'analytics_session_id';
  private readonly consentMaxAgeMs = 182 * 24 * 60 * 60 * 1000; // choix redemandé après 6 mois
  private readonly gtmId = 'GTM-M4F2TWKB';
  private readonly apiUrl = `${environment.apiUrl}/analytics/track`;
  private readonly forgetUrl = `${environment.apiUrl}/analytics/forget`;
  private readonly statsUrl = `${environment.apiUrl}/analytics/stats`;
  private readonly overviewUrl = `${environment.apiUrl}/analytics/overview`;
  private readonly dailyUrl = `${environment.apiUrl}/analytics/daily`;
  private readonly sourcesUrl = `${environment.apiUrl}/analytics/sources`;
  private readonly countriesUrl = `${environment.apiUrl}/analytics/countries`;
  private readonly devicesUrl = `${environment.apiUrl}/analytics/devices`;
  private readonly browsersUrl = `${environment.apiUrl}/analytics/browsers`;
  private readonly topPagesUrl = `${environment.apiUrl}/analytics/top-pages`;
  private readonly eventsUrl = `${environment.apiUrl}/analytics/recent-events`;
  private readonly realtimeUrl = `${environment.apiUrl}/analytics/realtime`;
  private readonly hourlyUrl = `${environment.apiUrl}/analytics/hourly`;

  private lastTrackedEvent: { type: string; path: string; time: number } | null = null;
  private consentSubject: BehaviorSubject<boolean | null>;
  private readonly openPreferencesSubject = new Subject<void>();
  readonly openPreferences$ = this.openPreferencesSubject.asObservable();
  private gtmLoaded = false;
  private readonly isBrowser: boolean;

  constructor(private http: HttpClient, @Inject(PLATFORM_ID) platformId: Object) {
    this.isBrowser = isPlatformBrowser(platformId);
    const initialConsent = this.getInitialConsent();
    this.consentSubject = new BehaviorSubject<boolean | null>(initialConsent);
    if (initialConsent) this.loadGoogleTagManager();
  }

  private getInitialConsent(): boolean | null {
    if (!this.isBrowser) return null;
    const v = localStorage.getItem(this.storageKey);
    const date = Number(localStorage.getItem(this.consentDateKey));
    // Choix trop ancien, ou donné avant l'information complète (sans date) : on redemande.
    if (!date || Date.now() - date > this.consentMaxAgeMs) {
      [this.storageKey, this.consentDateKey, this.sessionKey].forEach((k) => localStorage.removeItem(k));
      return null;
    }
    if (v === 'true') return true;
    if (v === 'false') return false;
    return null;
  }

  getConsent$(): Observable<boolean | null> {
    return this.consentSubject.asObservable();
  }

  getConsent(): boolean {
    return this.consentSubject.value === true;
  }

  openPreferences(): void {
    this.openPreferencesSubject.next();
  }

  setConsent(consent: boolean): void {
    const previous = this.consentSubject.value;
    if (this.isBrowser) {
      localStorage.setItem(this.storageKey, String(consent));
      localStorage.setItem(this.consentDateKey, String(Date.now()));
    }
    this.consentSubject.next(consent);

    if (consent && previous !== true) {
      this.loadGoogleTagManager();
      this.track('pageview').subscribe();
    } else if (!consent) {
      this.forgetVisitor();
    }
  }

  /** Retrait de l'accord : efface l'identifiant, les visites liées et les cookies Google. */
  private forgetVisitor(): void {
    if (!this.isBrowser) return;

    const sessionId = localStorage.getItem(this.sessionKey);
    localStorage.removeItem(this.sessionKey);
    this.deleteGoogleCookies();

    // Un script déjà chargé ne peut pas être retiré : seul un rechargement l'arrête.
    const reloadIfNeeded = () => {
      if (!this.gtmLoaded) return;
      this.deleteGoogleCookies();
      window.location.reload();
    };

    if (!sessionId) {
      reloadIfNeeded();
      return;
    }
    this.http
      .post(this.forgetUrl, { session_id: sessionId })
      .pipe(finalize(reloadIfNeeded))
      .subscribe({ error: (error) => this.logAnalyticsError('Failed to forget visitor', error) });
  }

  track(eventType: AnalyticsEventType | string, partial: Partial<TrackPayload> = {}): Observable<boolean> {
    // No-op during SSR / prerender. Real users will track on hydration.
    if (!this.isBrowser) return of(false);

    // Sans accord, aucune statistique n'est envoyée.
    if (!this.getConsent()) return of(false);

    const url = new URL(window.location.href);
    const device = this.getDeviceType();

    const strOrNull = (v: unknown): string | null => {
      if (typeof v !== 'string') return null;
      const s = v.trim();
      return s ? s : null;
    };

    const referrer = strOrNull(partial.referrer) ?? strOrNull(document.referrer);
    const utmSource = strOrNull(partial.utm_source) ?? strOrNull(url.searchParams.get('utm_source'));
    const computedSource =
      strOrNull(partial.source) ?? utmSource ?? this.tryGetHostname(referrer) ?? 'direct';

    const payload: TrackPayload = {
      consent_analytics: true,
      event_type: strOrNull(eventType) ?? String(eventType),
      page: strOrNull(partial.page) ?? strOrNull(url.pathname),
      path: strOrNull(partial.path) ?? strOrNull(url.pathname + url.hash),
      source: computedSource,
      referrer,
      utm_source: utmSource,
      utm_medium: strOrNull(partial.utm_medium) ?? strOrNull(url.searchParams.get('utm_medium')),
      utm_campaign: strOrNull(partial.utm_campaign) ?? strOrNull(url.searchParams.get('utm_campaign')),
      utm_content: strOrNull(partial.utm_content) ?? strOrNull(url.searchParams.get('utm_content')),
      utm_term: strOrNull(partial.utm_term) ?? strOrNull(url.searchParams.get('utm_term')),
      country: strOrNull(partial.country),
      device: strOrNull(partial.device) ?? strOrNull(device),
      session_id: partial.session_id ?? this.getSessionId(),
    };

    const now = Date.now();
    if (
      this.lastTrackedEvent &&
      this.lastTrackedEvent.type === payload.event_type &&
      this.lastTrackedEvent.path === payload.path &&
      now - this.lastTrackedEvent.time < 500
    ) {
      return of(true);
    }
    this.lastTrackedEvent = { type: payload.event_type || '', path: payload.path || '', time: now };

    return this.http.post<{ success: boolean }>(this.apiUrl, payload).pipe(
      map(() => true),
      catchError((error) => {
        this.logAnalyticsError(`Failed to track: ${payload.event_type}`, error);
        return of(false);
      })
    );
  }

  getStats(): Observable<any> {
    return this.http.get<ApiResponse<any>>(this.statsUrl).pipe(
      map((response) => (response.success ? response.data : null)),
      catchError((error) => {
        this.logAnalyticsError('Failed to fetch stats', error);
        return of(null);
      })
    );
  }

  getOverview(range?: string): Observable<any> {
    const url = range ? `${this.overviewUrl}?range=${range}` : this.overviewUrl;
    return this.http.get<ApiResponse<any>>(url).pipe(
      map((response) => (response.success ? response.data : null)),
      catchError((error) => {
        this.logAnalyticsError('Failed to fetch overview', error);
        return of(null);
      })
    );
  }

  getDailyStats(range?: string): Observable<any[]> {
    const url = range ? `${this.dailyUrl}?range=${range}` : this.dailyUrl;
    return this.http.get<ApiResponse<any[]>>(url).pipe(
      map((response) => (response.success ? response.data : [])),
      catchError((error) => {
        this.logAnalyticsError('Failed to fetch daily stats', error);
        return of([]);
      })
    );
  }

  getSources(range?: string): Observable<any[]> {
    const url = range ? `${this.sourcesUrl}?range=${range}` : this.sourcesUrl;
    return this.http.get<ApiResponse<any[]>>(url).pipe(
      map((response) => (response.success ? response.data : [])),
      catchError((error) => {
        this.logAnalyticsError('Failed to fetch sources', error);
        return of([]);
      })
    );
  }

  getCountries(range?: string): Observable<any[]> {
    const url = range ? `${this.countriesUrl}?range=${range}` : this.countriesUrl;
    return this.http.get<ApiResponse<any[]>>(url).pipe(
      map((response) => (response.success ? response.data : [])),
      catchError((error) => {
        this.logAnalyticsError('Failed to fetch countries', error);
        return of([]);
      })
    );
  }

  getDevices(range?: string): Observable<any[]> {
    const url = range ? `${this.devicesUrl}?range=${range}` : this.devicesUrl;
    return this.http.get<ApiResponse<any[]>>(url).pipe(
      map((response) => (response.success ? response.data : [])),
      catchError((error) => {
        this.logAnalyticsError('Failed to fetch devices', error);
        return of([]);
      })
    );
  }

  getBrowsers(range?: string): Observable<any[]> {
    const url = range ? `${this.browsersUrl}?range=${range}` : this.browsersUrl;
    return this.http.get<ApiResponse<any[]>>(url).pipe(
      map((response) => (response.success ? response.data : [])),
      catchError((error) => {
        this.logAnalyticsError('Failed to fetch browsers', error);
        return of([]);
      })
    );
  }

  getTopPages(range?: string): Observable<any[]> {
    const url = range ? `${this.topPagesUrl}?range=${range}` : this.topPagesUrl;
    return this.http.get<ApiResponse<any[]>>(url).pipe(
      map((response) => (response.success ? response.data : [])),
      catchError((error) => {
        this.logAnalyticsError('Failed to fetch top pages', error);
        return of([]);
      })
    );
  }

  getRecentEvents(limit = 20): Observable<any[]> {
    return this.http.get<ApiResponse<any[]>>(`${this.eventsUrl}?limit=${limit}`).pipe(
      map((response) => (response.success ? response.data : [])),
      catchError((error) => {
        this.logAnalyticsError('Failed to fetch recent events', error);
        return of([]);
      })
    );
  }

  getRealtime(minutes = 5): Observable<any> {
    return this.http.get<ApiResponse<any>>(`${this.realtimeUrl}?minutes=${minutes}`).pipe(
      map((response) => (response.success ? response.data : { activeVisitors: 0, pages: [] })),
      catchError((error) => {
        this.logAnalyticsError('Failed to fetch realtime stats', error);
        return of({ activeVisitors: 0, pages: [] });
      })
    );
  }

  getHourlyStats(range?: string): Observable<any[]> {
    const url = range ? `${this.hourlyUrl}?range=${range}` : this.hourlyUrl;
    return this.http.get<ApiResponse<any[]>>(url).pipe(
      map((response) => (response.success ? response.data : [])),
      catchError((error) => {
        this.logAnalyticsError('Failed to fetch hourly stats', error);
        return of([]);
      })
    );
  }

  private tryGetHostname(url: string | null): string | null {
    if (!url) return null;
    try {
      return new URL(url).hostname || null;
    } catch {
      return null;
    }
  }

  private getDeviceType(): string {
    if (!this.isBrowser) return 'desktop';
    if (window.matchMedia('(max-width: 768px)').matches) return 'mobile';
    if (window.matchMedia('(max-width: 1024px)').matches) return 'tablet';
    return 'desktop';
  }

  private getSessionId(): string {
    if (!this.isBrowser) return '';
    const existing = localStorage.getItem(this.sessionKey);
    if (existing) return existing;
    const id = this.generateId();
    localStorage.setItem(this.sessionKey, id);
    return id;
  }

  private loadGoogleTagManager(): void {
    if (!this.isBrowser || this.gtmLoaded) return;
    this.gtmLoaded = true;

    const w = window as Window & { dataLayer?: unknown[] };
    const dataLayer = (w.dataLayer = w.dataLayer || []);
    // Google attend l'objet `arguments`, pas un tableau.
    function gtag(..._args: unknown[]): void {
      dataLayer.push(arguments);
    }

    gtag('consent', 'default', {
      analytics_storage: 'granted',
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied',
    });
    dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });

    const script = document.createElement('script');
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtm.js?id=${this.gtmId}`;
    document.head.appendChild(script);
  }

  private deleteGoogleCookies(): void {
    const host = window.location.hostname;
    const domains = ['', `; domain=${host}`, `; domain=.${host.split('.').slice(-2).join('.')}`];
    document.cookie
      .split(';')
      .map((c) => c.split('=')[0].trim())
      .filter((name) => /^_g(a|id|at)/.test(name))
      .forEach((name) =>
        domains.forEach((d) => (document.cookie = `${name}=; Max-Age=0; path=/${d}`))
      );
  }

  private generateId(): string {
    const buf = new Uint8Array(16);
    crypto.getRandomValues(buf);
    return Array.from(buf)
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }

  private logAnalyticsError(message: string, error: unknown): void {
    if (!environment.production) {
      console.warn(`[Analytics] ${message}`, error);
    }
  }
}
