export interface Anchor {
    // No group means a native explorer row. An empty path means the group heading.
    group: string;
    path: string;
}

export interface Divider extends Anchor {
    id: string;
    label: string;
}

export function key(anchor: Anchor): string {
    return JSON.stringify([anchor.group, anchor.path]);
}

function newId(): string {
    if (crypto.randomUUID) return crypto.randomUUID();
    // Some mobile web views expose random bytes without randomUUID().
    return Array.from(crypto.getRandomValues(new Uint8Array(16)),
        byte => byte.toString(16).padStart(2, '0')).join('');
}

function isSavedAnchor(value: unknown): value is Anchor & { id?: unknown; label?: unknown } {
    return typeof value === 'object' && value !== null
        && 'path' in value && typeof value.path === 'string'
        && 'group' in value && typeof value.group === 'string'
        && value.path !== '/' && (value.group !== '' || value.path !== '');
}

export function readDividers(data: unknown): Divider[] {
    const entries = (data as { dividers?: unknown } | null)?.dividers;
    if (!Array.isArray(entries)) return [];
    const seen = new Set<string>();
    const ids = new Set<string>();
    const items: Divider[] = [];
    for (const entry of entries) {
        if (!isSavedAnchor(entry) || seen.has(key(entry))) continue;
        seen.add(key(entry));
        const id = typeof entry.id === 'string' && /^[a-z0-9-]+$/i.test(entry.id) && !ids.has(entry.id)
            ? entry.id : newId();
        ids.add(id);
        items.push({ id, path: entry.path, group: entry.group,
            label: typeof entry.label === 'string' ? entry.label.trim() : '' });
    }
    return items;
}

export function place(items: Divider[], anchor: Anchor, moving?: Divider) {
    if ((!anchor.group && !anchor.path) || anchor.path === '/') return false;
    if (items.some(item => key(item) === key(anchor))) return false;
    if (moving) {
        if (!items.includes(moving)) return false;
        moving.path = anchor.path;
        moving.group = anchor.group;
    } else {
        items.push({ id: newId(), path: anchor.path, group: anchor.group, label: '' });
    }
    return true;
}

export function relocate(items: Divider[], oldPath: string, nextPath?: string): boolean {
    let changed = false;
    for (let i = items.length - 1; i >= 0; i--) {
        const item = items[i]!;
        if (item.path !== oldPath && !item.path.startsWith(oldPath + '/')) continue;
        const path = nextPath && nextPath + item.path.slice(oldPath.length);
        if (path && !items.some(other => other !== item && other.group === item.group && other.path === path)) {
            item.path = path;
        } else {
            items.splice(i, 1);
        }
        changed = true;
    }
    return changed;
}
