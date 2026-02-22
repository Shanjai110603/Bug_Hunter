import { MSG_RESCAN } from '../../types';
import { StorageService } from '../../services/storage';

export class TabManager {
    static init() {
        chrome.tabs.onUpdated.addListener((_tabId, changeInfo, tab) => {
            if (changeInfo.status === 'complete' && tab.url && this.isValidTarget(tab.url)) {
                StorageService.addEvent('PAGE_LOAD', `Page Loaded: ${tab.title}`, tab.url);
            }
        });
    }
    static async getAllTabs(): Promise<chrome.tabs.Tab[]> {
        return chrome.tabs.query({});
    }

    static async scanAllTabs(): Promise<number> {
        const tabs = await this.getAllTabs();
        let scannedCount = 0;

        for (const tab of tabs) {
            if (tab.id && tab.url && this.isValidTarget(tab.url)) {
                try {
                    await chrome.tabs.sendMessage(tab.id, { type: MSG_RESCAN });
                    scannedCount++;
                } catch (e) {
                    console.warn(`Could not scan tab ${tab.id}:`, e);
                }
            }
        }
        return scannedCount;
    }

    private static isValidTarget(url: string): boolean {
        return url.startsWith('http') && !url.includes('chrome://');
    }
}
