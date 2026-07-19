export interface SourceEntry {
  code: string;
  name: string;
  path: string;
  category: string;
  configure: string[];
  enabled_by_default?: boolean;
  upstream?: string;
  upstreams?: Record<string, string>;
  examples?: string[];
  notes?: string[];
}
