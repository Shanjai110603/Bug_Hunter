import type { IScanner, ScanContext } from '../../types/interfaces';
import type { Finding } from '../../types';
import { v4 as uuidv4 } from 'uuid';

export class ConsoleErrorScanner implements IScanner {
    id = 'console_errors';
    name = 'Console Error Listener';
    version = '1.0.0';
    description = 'Captures runtime JavaScript errors and exceptions';
    enabled = true;

    async scan(context: ScanContext): Promise<Finding[]> {
        // This scanner is unique: it injects a script to listen for errors activey
        // The findings are reported asynchronously via window.postMessage -> ContentScript

        const scriptContent = `
            window.addEventListener('error', (event) => {
                window.postMessage({
                    type: 'BH_CONSOLE_ERROR',
                    payload: {
                        message: event.message,
                        filename: event.filename,
                        lineno: event.lineno,
                        colno: event.colno,
                        stack: event.error ? event.error.stack : ''
                    }
                }, '*');
            });
            console.log("Bug Hunter: Console Monitor Active");
        `;

        const script = document.createElement('script');
        script.textContent = scriptContent;
        (document.head || document.documentElement).appendChild(script);
        script.remove();

        // We also listen for the message here to bridge it to our findings format
        // However, since scan() returns Promise<Finding[]>, this pattern is tricky for *active* monitoring.
        // For now, we will just return an informational finding that monitoring is active.
        // Real-time errors should be handled by a global listener in content/index.ts.

        // Let's set up the listener here *temporarily* or rely on the main content script?
        // Better: The content script should listen for 'BH_CONSOLE_ERROR' always.
        // See 'content/index.ts' plan.

        return [{
            id: uuidv4(),
            type: 'INFO',
            title: 'Console Monitoring Active',
            description: 'Runtime error listener injected. Errors will appear as they occur.',
            severity: 'INFO',
            score: 0,
            url: context.url,
            timestamp: Date.now(),
            visible: true,
            confidenceScore: 100,
            impactScore: 0,
            complianceRisk: 0,
            validationState: 'PENDING'
        }];
    }
}
