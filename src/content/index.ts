import { ScannerRegistry } from '../engines/registry';
import { ScopeManager } from '../services/scope/scopeManager';
import { SecretsScanner } from './detectors/secrets';
import { TechStackScanner } from './detectors/tech_stack';
import { DOMXSSScanner } from './detectors/dom_xss';
import { JSAnalyzer } from './detectors/js_analysis';
import { IDORScanner } from './detectors/idor';
import { StorageScanner } from './detectors/storage';
import { LibraryScanner } from './detectors/libraries';
import { JWTScanner } from './detectors/jwt';
import { CommentScanner } from './detectors/comments';
import { DebugScanner } from './detectors/debug';
import { ReflectionScanner } from './detectors/reflection';
import { CloudScanner } from './detectors/cloud';
import { LinkHealthScanner } from './detectors/link_health';
import { ConsoleErrorScanner } from './detectors/console_errors';
import { FormQAScanner } from './detectors/forms';
import { ContentQAScanner } from './detectors/content_qa';
import { CustomRuleScanner } from './detectors/custom_rules';
import { Sniper } from './detectors/sniper';
import { Messaging } from '../services/messaging/protocol';
import { MSG_ADD_FINDING, MSG_RESCAN, MSG_SNIPER_SCAN } from '../types';
import { StoragePrivacyScanner } from './detectors/storage_privacy';
import { FingerprintScanner } from './detectors/fingerprint';

// New Vulnerability Detectors
import { OpenRedirectScanner } from './detectors/open_redirect';
import { CORSScanner } from './detectors/cors';
import { PostMessageScanner } from './detectors/postmessage';
import { PrototypePollutionScanner } from './detectors/prototype_pollution';
import { SSRFScanner } from './detectors/ssrf';
import { CRLFScanner } from './detectors/crlf';
import { PathTraversalScanner } from './detectors/path_traversal';
import { ClickjackScanner } from './detectors/clickjack';
import { SubdomainTakeoverScanner } from './detectors/subdomain_takeover';
import { SensitiveDataScanner } from './detectors/sensitive_data';
import { GraphQLScanner } from './detectors/graphql';

console.log("Bug Hunter: Content Script Loaded");

// 1. Register Scanners (Original)
ScannerRegistry.register(new SecretsScanner());
ScannerRegistry.register(new TechStackScanner());
ScannerRegistry.register(new DOMXSSScanner());
ScannerRegistry.register(new JSAnalyzer());
ScannerRegistry.register(new IDORScanner());
ScannerRegistry.register(new StorageScanner());
ScannerRegistry.register(new LibraryScanner());
ScannerRegistry.register(new JWTScanner());
ScannerRegistry.register(new CommentScanner());
ScannerRegistry.register(new DebugScanner());
ScannerRegistry.register(new ReflectionScanner());
ScannerRegistry.register(new CloudScanner());
ScannerRegistry.register(new LinkHealthScanner());
ScannerRegistry.register(new ConsoleErrorScanner());
ScannerRegistry.register(new FormQAScanner());
ScannerRegistry.register(new ContentQAScanner());
ScannerRegistry.register(new CustomRuleScanner());
ScannerRegistry.register(new StoragePrivacyScanner());
ScannerRegistry.register(new FingerprintScanner());

// 2. Register New Vulnerability Detectors
ScannerRegistry.register(new OpenRedirectScanner());
ScannerRegistry.register(new CORSScanner());
ScannerRegistry.register(new PostMessageScanner());
ScannerRegistry.register(new PrototypePollutionScanner());
ScannerRegistry.register(new SSRFScanner());
ScannerRegistry.register(new CRLFScanner());
ScannerRegistry.register(new PathTraversalScanner());
ScannerRegistry.register(new ClickjackScanner());
ScannerRegistry.register(new SubdomainTakeoverScanner());
ScannerRegistry.register(new SensitiveDataScanner());
ScannerRegistry.register(new GraphQLScanner());

// 2. Run Scanners on Idle (Check Scope First)
const runScans = async () => {
    // Initialize Scope
    await ScopeManager.init();

    if (!ScopeManager.isAllowed(window.location.href)) {
        console.log("Bug Hunter: Target out of scope. Scanning paused.");
        return;
    }

    const context = {
        url: window.location.href,
        origin: window.location.origin,
        document: document
    };

    const findings = await ScannerRegistry.runAll(context);

    // Send all findings to background
    findings.forEach(finding => {
        Messaging.send(MSG_ADD_FINDING, finding);
    });
};

// Wait for idle to avoid performance impact on load
window.requestIdleCallback(() => {
    // We already moved scope init inside runScans, so just call it.
    runScans();
});


// Listener for manual rescan from popup
Messaging.listen(MSG_RESCAN, () => {
    console.log("Manual Rescan Triggered");
    runScans();
});

Messaging.listen(MSG_SNIPER_SCAN, (data: any) => {
    Sniper.scanInput(data.targetId);
});
