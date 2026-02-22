import { StorageService } from '../services/storage';
import { ScopeManager } from '../services/scope/scopeManager';
import { Messaging } from '../services/messaging/protocol';
import { MSG_ADD_FINDING, MSG_BATCH_SCAN, MSG_SNIPER_SCAN, MSG_GET_REQUESTS, type Finding } from '../types';
import { NetworkMonitor } from './network';
import { HeaderAnalyzer } from '../engines/security/headers';
import { APIDiscovery } from '../engines/security/api_discovery';
import { SourceMapScanner } from '../engines/security/sourcemaps';
import { TabManager } from '../services/scope/tab_manager';
import { NetworkLogger } from '../engines/security/network_logger';
import { PrivacyMonitor } from '../engines/privacy/monitor'; // Import

console.log("Bug Hunter: Background Service Worker Loaded");

// Initialize Modules
ScopeManager.init().then(() => console.log("ScopeManager Initialized"));
NetworkLogger.init();
TabManager.init(); // Listen for Page Loads
NetworkMonitor.init(); // Legacy or Keep? We might replace with modular APIDiscovery.

// Initialize Passive Scanners
const headerAnalyzer = new HeaderAnalyzer();
const apiDiscovery = new APIDiscovery();
const sourceMapScanner = new SourceMapScanner();
const privacyMonitor = new PrivacyMonitor(); // Init

const handleFinding = async (finding: Finding) => {
    // Optional: Check settings before adding
    await StorageService.addFinding(finding);
};

// Start Passive Listeners
// Start Passive Listeners
// Note: These internal methods now check ScopeManager.isAllowed()
headerAnalyzer.start(handleFinding);
apiDiscovery.start(handleFinding);
sourceMapScanner.start(handleFinding);
privacyMonitor.start(handleFinding); // Start

Messaging.listen(MSG_ADD_FINDING, async (finding: Finding) => {
    console.log("Received content finding:", finding);
    await StorageService.addFinding(finding);
    return { success: true };
});

Messaging.listen(MSG_BATCH_SCAN, async () => {
    console.log("Starting Batch Scan...");
    const count = await TabManager.scanAllTabs();
    return { scanned: count };
});

Messaging.listen(MSG_GET_REQUESTS, async () => {
    return NetworkLogger.getRequests();
});

// Setup Context Menu
chrome.runtime.onInstalled.addListener(() => {
    console.log("Bug Hunter installed");
    StorageService.clearFindings();

    chrome.contextMenus.create({
        id: "sniper_scan",
        title: "🎯 Sniper Scan",
        contexts: ["editable"]
    });
});

chrome.contextMenus.onClicked.addListener((info, tab) => {
    if (info.menuItemId === "sniper_scan" && tab?.id) {
        chrome.tabs.sendMessage(tab.id, {
            type: MSG_SNIPER_SCAN,
            targetId: (info as any).targetElementId
        });
    }
});
