import type { Finding, AppState, AppEvent, AppEventType } from '../../types';
import { ScoringService } from '../../engines/scoring/risk';
import { v4 as uuidv4 } from 'uuid';

const STORAGE_KEY = 'bug_hunter_state';

const ACTION_BADGE_BG_COLOR = '#ef4444'; // Red-500

export const StorageService = {
    async getState(): Promise<AppState> {
        const result = await chrome.storage.local.get(STORAGE_KEY);
        return (result[STORAGE_KEY] as AppState) || {
            findings: [],
            riskScore: {
                total: 0,
                details: { xss: 0, api: 0, secrets: 0, idor: 0, misc: 0 }
            },
            isScanning: false,
            ignoredDomains: [],

            customRules: [],
            events: []
        };
    },

    async saveState(state: AppState): Promise<void> {
        await chrome.storage.local.set({ [STORAGE_KEY]: state });
    },

    async updateFinding(updatedFinding: Finding): Promise<void> {
        const state = await this.getState();
        const index = state.findings.findIndex(f => f.id === updatedFinding.id);
        if (index !== -1) {
            state.findings[index] = updatedFinding;
            await this.saveState(state);
        }
    },



    async addEvent(type: AppEventType, description: string, url: string = '', data?: any): Promise<void> {
        const state = await this.getState();

        const event: AppEvent = {
            id: uuidv4(),
            type,
            timestamp: Date.now(),
            url,
            description,
            data
        };

        // Cap events to prevent storage explosion (e.g. 1000 events)
        if (state.events.length >= 1000) {
            state.events.splice(0, 100);
        }

        state.events.push(event);
        await this.saveState(state);
    },

    async addFinding(finding: Finding): Promise<void> {
        const state = await this.getState();

        // 1. Misuse Prevention: Cap total findings to prevent memory crash / spam
        if (state.findings.length >= 500) {
            if (state.findings.length === 500) {
                // Add a system warning once
                const warning: Finding = {
                    ...finding,
                    id: 'system-overflow-warning',
                    type: 'INFO',
                    title: 'Scan Limit Reached',
                    description: 'To prevent performance degradation, new findings are being dropped. Please clear results or narrow scope.',
                    severity: 'INFO',
                    score: 0,
                    confidenceScore: 100,
                    impactScore: 0,
                    complianceRisk: 0,
                    validationState: 'VALIDATED'
                };
                state.findings.push(warning);
                await this.saveState(state);
            }
            return;
        }

        // Calculate/Update Score before saving
        finding.score = ScoringService.calculateScore(finding);

        state.findings.push(finding);
        state.riskScore.total += finding.score;

        // Auto-log event for finding
        const event: AppEvent = {
            id: uuidv4(),
            type: 'FINDING',
            timestamp: Date.now(),
            url: finding.url,
            description: `Finding detected: ${finding.title}`,
            data: { findingId: finding.id, severity: finding.severity }
        };
        state.events.push(event);
        // Ensure cap for events too within this flow
        if (state.events.length >= 1000) state.events.splice(0, 100);

        await this.saveState(state);
        await this.updateBadge(state.findings.length);
    },

    async clearFindings(): Promise<void> {
        const state = await this.getState();
        state.findings = [];
        state.riskScore.total = 0;
        state.riskScore.details = { xss: 0, api: 0, secrets: 0, idor: 0, misc: 0 };
        await this.saveState(state);
        await this.updateBadge(0);
    },

    async updateBadge(count: number) {
        if (count > 0) {
            await chrome.action.setBadgeText({ text: count.toString() });
            await chrome.action.setBadgeBackgroundColor({ color: ACTION_BADGE_BG_COLOR });
        } else {
            await chrome.action.setBadgeText({ text: '' });
        }
    }
};
