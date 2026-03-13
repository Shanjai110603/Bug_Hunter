export type Severity = 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW' | 'INFO';

export type FindingType =
    | 'DOM_XSS'
    | 'API_EXPOSURE'
    | 'IDOR'
    | 'DEBUG_INFO'
    | 'SNIPER_FUZZ'
    | 'PRIVACY_TRACKER'
    | 'PRIVACY_COOKIE'
    | 'FRAMEWORK'
    | 'HEADER_MISSING'
    | 'STORAGE_RISK'
    | 'INFO'
    | 'VULN_LIB'
    | 'JWT_ISSUE'
    | 'COMMENT_INTEL'
    | 'REFLECTION'
    | 'CLOUD_LEAK'
    | 'SOURCEMAP'
    | 'SECRET'
    | 'JS_RISK'
    | 'CUSTOM_RULE'
    | 'OPEN_REDIRECT'
    | 'CORS_MISCONFIG'
    | 'POSTMESSAGE'
    | 'PROTOTYPE_POLLUTION'
    | 'SSRF_INDICATOR'
    | 'CRLF'
    | 'PATH_TRAVERSAL'
    | 'CLICKJACK'
    | 'SUBDOMAIN_TAKEOVER'
    | 'SENSITIVE_DATA'
    | 'GRAPHQL_ENDPOINT';

export interface CustomRule {
    id: string;
    name: string;
    regex: string; // Stored as string, compiled at runtime
    severity: Severity;
    description: string;
    enabled: boolean;
}

export interface Finding {
    id: string;
    type: FindingType;
    title: string;
    description: string;
    severity: Severity;
    score: number;
    url: string;
    codeSnippet?: string;
    source?: string; // e.g., "location.href"
    sink?: string;   // e.g., "innerHTML"
    timestamp: number;
    visible: boolean; // For "mark as false positive" (hidden=false)
    remediation?: string; // Markdown advice
    references?: string[]; // OWASP/CVE links
    poc?: string; // Generated Proof of Concept payload/URL

    // New Fields for Bug Hunter Extension Expansion
    confidenceScore: number; // 0-100
    impactScore: number; // 0-10
    complianceRisk: number; // 0-3
    validationState: 'PENDING' | 'VALIDATED' | 'REJECTED';
    sessionUuid?: string; // Optional for migration, but required for new findings
}

export interface RiskScore {
    total: number;
    details: {
        xss: number;
        api: number;
        secrets: number;
        idor: number;
        misc: number;
    };
}

export interface AppState {
    findings: Finding[];
    riskScore: RiskScore;
    isScanning: boolean;
    ignoredDomains: string[];
    customRules: CustomRule[];
    events: AppEvent[]; // Timeline
}

export const MSG_ADD_FINDING = 'ADD_FINDING';
export const MSG_GET_FINDINGS = 'GET_FINDINGS';
export const MSG_CLEAR_FINDINGS = 'CLEAR_FINDINGS';
export const MSG_RESCAN = 'MSG_RESCAN';
export const MSG_BATCH_SCAN = 'MSG_BATCH_SCAN';
export const MSG_SNIPER_SCAN = 'SNIPER_SCAN';
export const MSG_GET_REQUESTS = 'GET_REQUESTS';
export const MSG_UPDATE_SCOPE = 'UPDATE_SCOPE';

export interface NetworkRequest {
    id: string;
    method: string;
    url: string;
    requestHeaders?: chrome.webRequest.HttpHeader[];
    requestBody?: any;
    timestamp: number;
}

// Timeline / Session Events
export type AppEventType = 'PAGE_LOAD' | 'NETWORK_REQ' | 'FINDING' | 'USER_ACTION' | 'COOKIE_CHANGE';

export interface AppEvent {
    id: string;
    type: AppEventType;
    timestamp: number;
    url: string;
    description: string;
    data?: any; // Context specific data (e.g. Finding object, NetworkRequest object)
}

export interface MessageEnvelope {
    type: string;
    payload?: any;
}
