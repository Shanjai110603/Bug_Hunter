import { POLYGLOTS } from '../../config/payloads';
import { Messaging } from '../../services/messaging/protocol';
import { MSG_ADD_FINDING } from '../../types';
import { v4 as uuidv4 } from 'uuid';

export class Sniper {
    static async scanInput(targetId?: number | string) {
        console.log("Sniper: Scanning target", targetId);

        let target: HTMLElement | null = null;

        // Strategy 1: Chrome Context Menu ID (if supported)
        if (targetId) {
            // Note: targetId from context menu is internal Chrome ID, not DOM ID. 
            // Chrome doesn't expose a direct way to map this back to DOM element easily in all versions.
            // Often, we rely on 'document.activeElement' (right-click usually focuses).
        }

        // Strategy 2: Active Element
        if (!target && document.activeElement &&
            (document.activeElement.tagName === 'INPUT' || document.activeElement.tagName === 'TEXTAREA')) {
            target = document.activeElement as HTMLElement;
        }

        if (!target) {
            console.warn("Sniper: No editable target found active.");
            alert("Bug Hunter: Please right-click inside an input field.");
            return;
        }

        const initialValue = (target as HTMLInputElement).value;
        console.log("Sniper: Injecting payloads...");

        for (const payload of POLYGLOTS) {
            // 1. Inject
            (target as HTMLInputElement).value = payload;

            // 2. Trigger Events
            target.dispatchEvent(new Event('input', { bubbles: true }));
            target.dispatchEvent(new Event('change', { bubbles: true }));

            // 3. Check for immediate reflection (simple check)
            // Wait a tick
            await new Promise(r => setTimeout(r, 50));

            // Check if payload executes (hard to catch alert() unless we hooked it, which we didn't fully).
            // But we can check if it broke DOM structure or reflected in a dangerous way active in DOM.
            // For MVP active scan: We just inject.
            // Real detection requires a 'Reflected Input' scanner to pick it up, which is passive.

            // However, we can self-report "Payload Injected" so user knows it happened.
        }

        // Restore
        (target as HTMLInputElement).value = initialValue;

        Messaging.send(MSG_ADD_FINDING, {
            id: uuidv4(),
            type: 'SNIPER_FUZZ',
            title: 'Sniper Injection Complete',
            description: `Injected ${POLYGLOTS.length} payloads into input. Check console/alerts for execution.`,
            severity: 'INFO',
            score: 0,
            url: window.location.href,
            timestamp: Date.now(),
            visible: true,
            confidenceScore: 100,
            impactScore: 0,
            complianceRisk: 0,
            validationState: 'PENDING'
        });
    }
}
