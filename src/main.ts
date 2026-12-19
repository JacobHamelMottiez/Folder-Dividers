import { Notice, Plugin } from 'obsidian';
import type { WorkspaceLeaf } from 'obsidian';
import { key, place, readDividers, relocate } from './dividers';
import type { Anchor, Divider } from './dividers';
import { Explorer } from './explorer';
import { DividerSettings, LabelEditor, PositionPicker } from './ui';

export default class FolderDividers extends Plugin {
    items: Divider[] = [];
    menuAnchor: Anchor | null = null;
    private panes = new Map<WorkspaceLeaf, Explorer>();
    private tab!: DividerSettings;
    private writes = Promise.resolve();
    private disposed = false;

    async onload() {
        this.items = readDividers(await this.loadData());
        if (this.disposed) return;
        this.tab = new DividerSettings(this.app, this);
        this.addSettingTab(this.tab);
        this.addCommand({ id: 'add-divider', name: 'Add divider', callback: () => this.pick() });

        const { vault, workspace } = this.app;
        this.registerEvent(workspace.on('file-menu', (menu, file, source) => {
            if (!file || file.path === '/') return;
            let anchor: Anchor = { group: '', path: file.path };
            if (source === 'virtual-folder-groups') {
                const focused = this.menuAnchor;
                this.menuAnchor = null;
                if (!focused?.group || focused.path !== file.path) return;
                anchor = focused;
            }
            const existing = this.items.find(item => key(anchor) === key(item));
            menu.addItem(item => item.setSection('folder-dividers')
                .setTitle(existing ? 'Remove divider above' : 'Add divider above')
                .setIcon(existing ? 'minus-circle' : 'separator-horizontal')
                .onClick(() => existing ? this.remove(existing) : this.put(anchor)));
        }));

        workspace.onLayoutReady(() => {
            if (this.disposed) return;
            this.syncPanes();
            this.registerEvent(workspace.on('layout-change', () => this.syncPanes()));
            this.registerEvent(workspace.on('active-leaf-change', () => this.syncPanes()));
            this.registerEvent(vault.on('rename', (file, oldPath) => {
                if (relocate(this.items, oldPath, file.path)) this.save();
            }));
            this.registerEvent(vault.on('delete', file => {
                if (relocate(this.items, file.path)) this.save();
            }));
        });
    }

    onunload() {
        this.disposed = true;
        for (const pane of this.panes.values()) pane.destroy();
        this.panes.clear();
    }

    private syncPanes() {
        const leaves = new Set(this.app.workspace.getLeavesOfType('file-explorer'));
        for (const [leaf, pane] of this.panes) {
            if (!leaves.has(leaf) || pane.root !== leaf.view.containerEl) {
                pane.destroy();
                this.panes.delete(leaf);
            }
        }
        for (const leaf of leaves) {
            if (leaf.isDeferred || this.panes.has(leaf)) continue;
            this.panes.set(leaf, new Explorer(this, leaf.view.containerEl));
        }
    }

    visibleGroups() {
        return Array.from(this.panes.values()).flatMap(pane => pane.groupRows());
    }

    pick(item?: Divider) {
        new PositionPicker(this, item).open();
    }

    edit(item: Divider) {
        new LabelEditor(this, item).open();
    }

    put(anchor: Anchor, item?: Divider) {
        if (item && key(item) === key(anchor)) return;
        if (!place(this.items, anchor, item)) {
            new Notice('There is already a divider here.');
            return;
        }
        this.save();
    }

    remove(item: Divider) {
        this.items = this.items.filter(other => other !== item);
        this.save();
    }

    save() {
        if (this.disposed) return;
        for (const pane of this.panes.values()) pane.schedule();
        this.tab.refresh();
        // Keep each pending write independent even on web views without structuredClone.
        const snapshot = { dividers: this.items.map(item => ({ ...item })) };
        this.writes = this.writes.then(() => this.saveData(snapshot)).catch(error => {
            console.error('Folder Dividers: save failed', error);
            new Notice('Could not save folder dividers.');
        });
    }
}
