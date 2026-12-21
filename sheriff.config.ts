import { noDependencies } from '@sheriff-arch/sheriff-core';

const tag = (name: string) => [name];

const featureDeps = ['ui', 'shared', 'services', 'stores', 'data', 'types', 'i18n'];

export const sheriffConfig = {
  // The app starts in SvelteKit's client hooks; the routes are reached through .svelte files,
  // which the ESLint rules below check.
  entryFile: 'src/hooks.client.ts',
  // Modules are only the folders below. Deep imports inside the project are allowed,
  // so folders with their own index.ts are no separate (untagged) modules.
  enableBarrelLess: true,
  autoTagging: false,
  // Sheriff cannot resolve .svelte files, so these imports are skipped here.
  // eslint.config.js adds restrictions for deep .svelte imports instead.
  ignoreFileExtensions: (defaults: string[]) => [...defaults, 'svelte'],
  modules: {
    'src/features/about': tag('about'),
    'src/features/calendar': tag('calendar'),
    'src/features/admin': tag('admin'),
    'src/features/auth': tag('auth'),
    'src/features/bug-report': tag('bug-report'),
    'src/features/guide': tag('guide'),
    'src/features/legal': tag('legal'),
    'src/features/my-events': tag('my-events'),
    'src/features/news': tag('news'),
    'src/features/profile': tag('profile'),
    'src/features/team-manager': tag('team-manager'),
    'src/libs/ui': tag('ui'),
    'src/libs/core/services': tag('services'),
    'src/libs/core/stores': tag('stores'),
    'src/shared': tag('shared'),
    'src/shared/utils': tag('shared'),
    'src/layout': tag('layout'),
    'src/data': tag('data'),
    'src/types': tag('types'),
    'src/config': tag('config'),
    'src/routes': tag('routes'),
    'src/i18n': tag('i18n'),
    // Pure code the app shares with the edge functions, such as the iCal generator.
    'supabase/functions/_shared': tag('edge-shared'),
  },
  depRules: {
    // src/hooks.client.ts and src/hooks.server.ts: app start (language included), update checks,
    // built HTML.
    root: ['stores', 'shared', 'layout', 'i18n'],
    about: featureDeps,
    calendar: featureDeps,
    // The admin dashboard embeds team-manager's TeamMemberManager.
    admin: [...featureDeps, 'bug-report', 'team-manager'],
    auth: featureDeps,
    'bug-report': [...featureDeps],
    guide: featureDeps,
    legal: featureDeps,
    'my-events': featureDeps,
    news: featureDeps,
    profile: [...featureDeps, 'config'],
    'team-manager': featureDeps,
    // shared/DocumentUpload and its parsers talk to supabase.
    shared: ['shared', 'ui', 'stores', 'services', 'data', 'types', 'i18n', 'config', 'edge-shared'],
    layout: ['shared', 'ui', 'services', 'stores', 'types', 'config', 'i18n'],
    ui: ['types', 'shared'],
    services: ['data', 'types'],
    // The update store compares the bundled APP_VERSION with the published release.
    stores: ['services', 'shared', 'types', 'data', 'config'],
    data: ['types'],
    types: noDependencies,
    // Static app configuration; type-only imports of link types and translation keys.
    config: ['types', 'i18n'],
    // One folder per page (SvelteKit): each renders a feature page inside the layout.
    // version.json reads the release definition from config.
    // services: build-time loads of public data (news).
    // i18n: the addresses per language of prerendered pages.
    routes: ['layout', 'shared', 'types', 'config', 'services', 'i18n', 'about', 'admin', 'auth', 'bug-report', 'calendar', 'guide', 'legal', 'my-events', 'news', 'profile', 'team-manager'],
    i18n: noDependencies,
    'edge-shared': noDependencies,
  },
};
