// Runtime template loader — merges the static catalog (TEMPLATES) with
// admin-added custom templates from the DB, and filters out hidden builtins.
//
// The static catalog is the source of truth for the ~40 built-in designs
// (HTML is large; lives in code for performance). Admins can:
//   • create new custom templates (stored in `invitation_templates` collection)
//   • toggle visibility of any builtin via `invitation_template_overrides`
//
// Use this module everywhere instead of importing TEMPLATES directly when
// you need the *visible* list available to the user app.
import { apiFetch } from "@/src/auth";
import { TEMPLATES, type InvitationTemplate } from "@/src/data/templates";

export { CATEGORY_META, TEMPLATES, type InvitationTemplate, type TemplateCategory } from "@/src/data/templates";

type RuntimeResponse = { custom: InvitationTemplate[]; disabled_builtins: string[] };

let cache: { templates: InvitationTemplate[]; at: number } | null = null;
const TTL = 60_000; // 1 minute

export async function loadTemplates(force = false): Promise<InvitationTemplate[]> {
  if (!force && cache && Date.now() - cache.at < TTL) return cache.templates;
  let custom: InvitationTemplate[] = [];
  let disabledIds: string[] = [];
  try {
    const r = await apiFetch<RuntimeResponse>("/templates/runtime");
    custom = (r.custom || []).filter((t) => t && t.html);
    disabledIds = r.disabled_builtins || [];
  } catch {
    // Network/auth failure → fallback to builtin only
  }
  const disabledSet = new Set(disabledIds);
  const visibleBuiltins = TEMPLATES.filter((t) => !disabledSet.has(t.id));
  // Custom templates appear first so newest additions are surfaced.
  const merged = [...custom, ...visibleBuiltins];
  cache = { templates: merged, at: Date.now() };
  return merged;
}

export async function getTemplateAsync(id: string): Promise<InvitationTemplate | undefined> {
  const list = await loadTemplates();
  return list.find((t) => t.id === id);
}

export function clearTemplatesCache() {
  cache = null;
}
