export class IntegrationService {
    static async sendWebhook(url: string, payload: any): Promise<boolean> {
        if (!url || !url.startsWith('http')) return false;

        try {
            const response = await fetch(url, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });
            return response.ok;
        } catch (e) {
            console.error("Webhook failed", e);
            return false;
        }
    }

    static formatSlackPayload(findings: any[]) {
        const highSev = findings.filter(f => f.severity === 'HIGH' || f.severity === 'CRITICAL');
        if (highSev.length === 0) return null;

        return {
            text: `🚨 **Bug Hunter Alert** 🚨\nFound ${highSev.length} critical vulnerabilities on ${findings[0]?.url}`,
            attachments: highSev.map(f => ({
                color: f.severity === 'CRITICAL' ? '#ff0000' : '#ffa500',
                title: f.title,
                text: f.description,
                footer: "Bug Hunter Plugin"
            }))
        };
    }
}
