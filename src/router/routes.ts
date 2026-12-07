import type { Component } from 'svelte';
import CalendarView from '@features/calendar/CalendarView.svelte';

export type AccessRule = 'public' | 'authenticated' | 'admin' | 'teamManager';

export interface RouteMeta {
  title: string;
  description: string;
}

export type PageLoader = () => Promise<{ default: Component<any> }>;

export interface RouteDefinition {
  path: string;
  /** Loads the page; every page except the calendar is its own chunk, downloaded on first visit. */
  load: PageLoader;
  access?: AccessRule;
  /** Loads the page rendered when the access rule fails. */
  loadFallback?: PageLoader;
  meta?: RouteMeta;
  /** Route is matched as a prefix (e.g. /news/:slug). */
  prefix?: boolean;
}

export const routes: RouteDefinition[] = [
  {
    path: '/',
    // The landing page stays in the main bundle so its first render waits for no extra request.
    load: () => Promise.resolve({ default: CalendarView }),
    meta: {
      title: 'BMX Kalender - BMX events, races and competitions in Belgium',
      description:
        'Discover upcoming BMX races, cups and shows across Belgium. Browse the shared calendar by date, club or type, build a personal schedule and export it to your calendar app.',
    },
  },
  {
    path: '/my-events',
    load: () => import('@features/my-events/MyEventsPage.svelte'),
    meta: {
      title: 'Create my BMX calendar - BMX Kalender',
      description:
        'Build a personal BMX season calendar: pick your races, export to Apple, Google or Outlook, and never miss a registration deadline.',
    },
  },
  { path: '/login', load: () => import('@features/auth/LoginPage.svelte') },
  { path: '/register', load: () => import('@features/auth/RegisterPage.svelte') },
  { path: '/forgot-password', load: () => import('@features/auth/ForgotPasswordPage.svelte') },
  { path: '/reset-password', load: () => import('@features/auth/ResetPasswordPage.svelte') },
  {
    path: '/admin/login',
    load: () => import('@features/admin/Login.svelte'),
  },
  {
    path: '/admin',
    load: () => import('@features/admin/AdminDashboard.svelte'),
    access: 'admin',
    loadFallback: () => import('@features/admin/Login.svelte'),
  },
  {
    path: '/profile',
    load: () => import('@features/profile/ProfilePage.svelte'),
    access: 'authenticated',
    loadFallback: () => import('@features/auth/LoginPage.svelte'),
  },
  {
    path: '/team-manager',
    load: () => import('@features/team-manager/TeamManagerDashboard.svelte'),
    access: 'teamManager',
    loadFallback: () => import('@features/auth/LoginPage.svelte'),
  },
  { path: '/report-bug', load: () => import('@features/bug-report/BugReportPage.svelte') },
  {
    path: '/about',
    load: () => import('@features/about/AboutPage.svelte'),
    meta: {
      title: 'About - BMX Kalender',
      description: 'Learn about BMX Kalender, a community project for Belgian BMX events.',
    },
  },
  {
    path: '/guide',
    load: () => import('@features/guide/GuidePage.svelte'),
    meta: {
      title: 'BMX Racing Guide - BMX Kalender',
      description:
        'A complete beginner guide to BMX racing in Belgium: event types, categories, registration, equipment, and useful links.',
    },
  },
  {
    path: '/faq',
    load: () => import('@features/guide/FaqPage.svelte'),
    meta: {
      title: 'BMX Racing FAQ - BMX Kalender',
      description:
        'Frequently asked questions about BMX racing in Belgium: age requirements, costs, licensing, race format, and rankings.',
    },
  },
  {
    path: '/race-day',
    load: () => import('@features/guide/RaceDayPage.svelte'),
    meta: {
      title: 'Race Day Checklist - BMX Kalender',
      description:
        'Everything you need for a BMX race day: preparation checklist, race format, nutrition tips, and weather advice.',
    },
  },
  {
    path: '/tracks',
    load: () => import('@features/guide/TracksPage.svelte'),
    meta: {
      title: 'BMX Tracks in Belgium - BMX Kalender',
      description:
        'Discover BMX tracks across Belgium: locations, track features, and club information for over 15 circuits.',
    },
  },
  {
    path: '/news',
    load: () => import('@features/news/NewsPage.svelte'),
    meta: {
      title: 'News & Updates - BMX Kalender',
      description:
        'Stay up to date with the latest features, improvements, and announcements from BMX Kalender.',
    },
  },
  {
    path: '/events/:id',
    load: () => import('@features/calendar/EventDetailPage.svelte'),
    prefix: true,
  },
  {
    path: '/news/:slug',
    load: () => import('@features/news/NewsArticlePage.svelte'),
    prefix: true,
  },
  {
    path: '/get-in-touch',
    load: () => import('@features/about/GetInTouchPage.svelte'),
    meta: {
      title: 'Get in touch - BMX Kalender',
      description: 'Contact the BMX Kalender team for questions, feedback or partnerships.',
    },
  },
  {
    path: '/privacy-policy',
    load: () => import('@features/legal/PrivacyPolicyPage.svelte'),
    meta: {
      title: 'Privacy Policy - BMX Kalender',
      description: 'How BMX Kalender handles your personal data, cookies and advertising.',
    },
  },
  {
    path: '/terms',
    load: () => import('@features/legal/TermsPage.svelte'),
    meta: {
      title: 'Terms of Service - BMX Kalender',
      description: 'The terms and conditions for using BMX Kalender.',
    },
  },
];

// Routes that are utility/auth screens with no publisher content.
// AdSense must not serve ads on these pages.
const NO_AD_ROUTES = new Set([
  '/login',
  '/register',
  '/forgot-password',
  '/reset-password',
  '/profile',
  '/my-events',
  '/team-manager',
  '/admin',
  '/admin/login',
]);

// News article pages have no publisher content for ads
const NO_AD_ROUTE_PREFIXES = ['/news/'];

export function shouldSuppressAds(path: string): boolean {
  return (
    NO_AD_ROUTES.has(path) || NO_AD_ROUTE_PREFIXES.some((p) => path.startsWith(p))
  );
}

export function findRoute(path: string): RouteDefinition | undefined {
  return (
    routes.find((r) => r.prefix && path.startsWith(r.path.replace(/\/:.*$/, '/'))) ??
    routes.find((r) => r.path === path)
  );
}

export function isAccessGranted(
  access: AccessRule | undefined,
  user: { role?: string | null; managedTeams?: string[] | { id: string }[] } | null,
): boolean {
  if (!access || access === 'public') return true;
  if (!user) return false;
  switch (access) {
    case 'authenticated':
      return true;
    case 'admin':
      return user.role === 'admin';
    case 'teamManager':
      return user.role === 'admin' || (user.managedTeams?.length ?? 0) > 0;
  }
}
