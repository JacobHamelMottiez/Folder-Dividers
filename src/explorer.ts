import { setIcon, setTooltip } from 'obsidian';
import { key } from './dividers';
import type { Anchor, Divider } from './dividers';
import type FolderDividers from './main';
import { showMenu } from './ui';

const nativeRows = '.nav-files-container .nav-folder-title[data-path], .nav-files-container .nav-file-title[data-path]';
const groupRows = '.vfg-panel .vfg-heading, .vfg-panel .vfg-line';
const selector = nativeRows + ', ' + groupRows;

function position(row: HTMLElement): Anchor | null {
    const group = row.closest('.vfg-section')
        ?.querySelector<HTMLElement>('.vfg-heading [data-vfg-focus]')?.dataset.vfgFocus;
    if (group) {
        if (row.matches('.vfg-heading')) return { group, path: '' };
        const path = row.querySelector<HTMLElement>(':scope > [data-vfg-folder]')?.dataset.vfgFolder;
        return path && path !== '/' ? { group, path } : null;
    }
    const path = row.dataset.path;
    return path && path !== '/' ? { path, group: '' } : null;
}

export class Explorer {
    private observer: MutationObserver;
    private add: HTMLButtonElement;
    private frame = 0;
    private cancelDrag?: () => void;
    private lines = new Set<HTMLButtonElement>();

    constructor(private plugin: FolderDividers, readonly root: HTMLElement) {
        this.add = root.ownerDocument.createElement('button');
        this.add.type = 'button';
        this.add.className = 'clickable-icon nav-action-button fd-add';
        this.add.setAttribute('aria-label', 'Add divider');
        setIcon(this.add, 'separator-horizontal');
        setTooltip(this.add, 'Add divider');
        this.add.onclick = () => plugin.pick();
        root.addEventListener('contextmenu', this.captureRow, true);
        root.addEventListener('click', this.captureRow, true);
        this.observer = new MutationObserver(() => this.schedule());
        this.render();
    }

    private captureRow = (event: MouseEvent) => {
        // Folder Groups opens the same menu on right-click and via its options button.
        // Remember a position instead of retaining DOM nodes across pane changes.
        const row = (event.target as Element).closest?.<HTMLElement>(groupRows);
        this.plugin.menuAnchor = row ? position(row) : null;
    };

    groupRows() {
        const result = [];
        for (const row of this.root.querySelectorAll<HTMLElement>(groupRows)) {
            const anchor = position(row);
            if (!anchor) continue;
            const name = row.closest('.vfg-section')?.querySelector('.vfg-heading .vfg-label')?.textContent;
            result.push({ ...anchor, name: [name, anchor.path].filter(Boolean).join(' / ') });
        }
        return result;
    }

    schedule() {
        if (!this.frame) this.frame = this.root.win.requestAnimationFrame(() => this.render());
    }

    private render() {
        this.frame = 0;
        this.observer.disconnect();
        const bar = this.root.querySelector('.nav-header .nav-buttons-container');
        if (bar && this.add.parentElement !== bar) bar.appendChild(this.add);

        // Keep Obsidian's virtual list intact. Each native divider lives inside
        // the item it decorates, so removing a recycled row removes its line.
        const pending = new Map(this.plugin.items.map(item => [key(item), item]));
        const stale = this.lines;
        this.lines = new Set();
        if (pending.size) {
            for (const row of this.root.querySelectorAll<HTMLElement>(selector)) {
                const anchor = position(row);
                if (!anchor) continue;
                const id = key(anchor);
                const item = pending.get(id);
                if (!item) continue;
                pending.delete(id);
                let button = row.previousElementSibling as HTMLButtonElement | null;
                if (!button || !stale.has(button) || button.dataset.fdId !== item.id) {
                    button = this.line(item);
                    row.before(button);
                }
                stale.delete(button);
                this.lines.add(button);
                if (button.textContent !== item.label) button.textContent = item.label;
                const name = item.label || 'Divider above ' + (anchor.path || row.querySelector('.vfg-label')?.textContent);
                button.setAttribute('aria-label', name);
                button.title = name;
                if (!pending.size) break;
            }
        }
        for (const node of stale) node.remove();
        this.observer.observe(this.root, { childList: true, subtree: true, attributes: true,
            attributeFilter: ['data-path', 'data-vfg-folder', 'data-vfg-focus'] });
    }

    private line(item: Divider): HTMLButtonElement {
        const button = this.root.ownerDocument.createElement('button');
        button.className = 'fd-line fd-line-' + item.id;
        button.type = 'button';
        button.dataset.fdId = item.id;
        let dragged = false;
        button.onpointerdown = event => {
            if (event.button !== 0 || !event.isPrimary) return;
            dragged = false;
            this.startDrag(event, button, item, () => { dragged = true; });
        };
        button.onclick = event => {
            event.stopPropagation();
            if (!dragged || event.detail === 0) showMenu(this.plugin, item, button);
        };
        button.oncontextmenu = event => {
            event.preventDefault();
            event.stopPropagation();
            showMenu(this.plugin, item, button);
        };
        return button;
    }

    // Use a pointer gesture for lines to keep them out of native file drag/drop.
    private startDrag(start: PointerEvent, button: HTMLButtonElement, item: Divider, onDrag: () => void) {
        this.cancelDrag?.();
        start.stopPropagation();
        const doc = this.root.ownerDocument;
        let target: HTMLElement | null = null;
        let moving = false;
        const move = (event: PointerEvent) => {
            if (event.pointerId !== start.pointerId) return;
            if (!moving) {
                if (Math.hypot(event.clientX - start.clientX, event.clientY - start.clientY) < 5) return;
                moving = true;
                onDrag();
                button.addClass('fd-moving');
            }
            const over = doc.elementFromPoint(event.clientX, event.clientY);
            const row = over?.closest<HTMLElement>(selector);
            target?.removeClass('fd-target');
            target = row && this.root.contains(row) && position(row) ? row : null;
            target?.addClass('fd-target');
            const scroll = over?.closest<HTMLElement>('.nav-files-container, .vfg-groups');
            if (scroll && this.root.contains(scroll)) {
                const bounds = scroll.getBoundingClientRect();
                if (event.clientY < bounds.top + 18) scroll.scrollTop -= 12;
                if (event.clientY > bounds.bottom - 18) scroll.scrollTop += 12;
            }
        };
        const finish = () => {
            target?.removeClass('fd-target');
            button.removeClass('fd-moving');
            doc.removeEventListener('pointermove', move, true);
            doc.removeEventListener('pointerup', drop, true);
            doc.removeEventListener('pointercancel', finish, true);
            doc.removeEventListener('keydown', escape, true);
            this.root.win.removeEventListener('blur', finish);
            this.cancelDrag = undefined;
        };
        const drop = (event: PointerEvent) => {
            if (event.pointerId !== start.pointerId) return;
            if (moving) move(event);
            const next = target && position(target);
            finish();
            if (next) this.plugin.put(next, item);
        };
        const escape = (event: KeyboardEvent) => {
            if (event.key === 'Escape') finish();
        };
        this.cancelDrag = finish;
        doc.addEventListener('pointermove', move, true);
        doc.addEventListener('pointerup', drop, true);
        doc.addEventListener('pointercancel', finish, true);
        doc.addEventListener('keydown', escape, true);
        this.root.win.addEventListener('blur', finish);
    }

    destroy() {
        this.observer.disconnect();
        this.cancelDrag?.();
        this.root.removeEventListener('contextmenu', this.captureRow, true);
        this.root.removeEventListener('click', this.captureRow, true);
        this.root.win.cancelAnimationFrame(this.frame);
        this.add.remove();
        for (const line of this.lines) line.remove();
        this.lines.clear();
    }
}
