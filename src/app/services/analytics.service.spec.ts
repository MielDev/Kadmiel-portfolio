import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { AnalyticsService } from './analytics.service';

const gtmScripts = () => document.querySelectorAll('script[src*="googletagmanager"]').length;

describe('AnalyticsService (consentement)', () => {
  let http: HttpTestingController;

  const create = () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
    return TestBed.inject(AnalyticsService);
  };

  beforeEach(() => {
    localStorage.clear();
    document.querySelectorAll('script[src*="googletagmanager"]').forEach((s) => s.remove());
    window.matchMedia ??= (() => ({ matches: false })) as unknown as typeof window.matchMedia;
  });

  afterEach(() => http.verify());

  it("n'envoie et ne charge rien sans accord", () => {
    const service = create();
    service.track('pageview').subscribe();
    service.setConsent(false);
    service.track('pageview').subscribe();

    http.expectNone(() => true);
    expect(gtmScripts()).toBe(0);
    expect(localStorage.getItem('analytics_session_id')).toBeNull();
  });

  it("mesure la visite et charge Google après l'accord, sans données de l'appareil", () => {
    const service = create();
    service.setConsent(true);

    const { body } = http.expectOne((r) => r.url.endsWith('/analytics/track')).request;
    expect(body.consent_analytics).toBe(true);
    expect(body.session_id).toMatch(/^[a-f0-9]{32}$/);
    expect(Object.keys(body)).not.toContain('screen_width');
    expect(Object.keys(body)).not.toContain('timezone');
    expect(gtmScripts()).toBe(1);
  });

  it('redemande un choix trop ancien ou sans date', () => {
    localStorage.setItem('analytics_consent', 'true');
    localStorage.setItem('analytics_consent_date', String(Date.now() - 200 * 24 * 3600 * 1000));
    const service = create();

    expect(service.getConsent()).toBe(false);
    expect(localStorage.getItem('analytics_consent')).toBeNull();
    expect(gtmScripts()).toBe(0);
  });
});
