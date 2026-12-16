/** Who may see a route or a link. Routes and links share this rule; the router re-exports it. */
export type AccessRule = 'public' | 'authenticated' | 'admin' | 'teamManager';

/** One link in a configurable link list, such as the footer. */
export interface LinkItem<LabelKey extends string = string> {
  /** Stable id, used as the {#each} key and in tests. */
  id: string;
  labelKey: LabelKey;
  /** Internal route ("/about") or absolute URL for external links. */
  href: string;
  /** Opens in a new tab with rel="noopener noreferrer". */
  external?: boolean;
  /** Optional grouping for a future multi-column layout, e.g. 'info' | 'legal' | 'support'. */
  group?: string;
  /** Hidden unless the user matches this rule; the same rule type as routes. */
  access?: AccessRule;
  /** Only shown when this feature flag is enabled (fails closed). */
  featureFlag?: string;
  /** Look of the link; defaults to 'footer'. 'highlight' is the outlined pill of the support link. */
  variant?: 'footer' | 'highlight';
}
