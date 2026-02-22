import type { Finding } from '../../types';

export type ExportFormat = 'JSON' | 'CSV' | 'SARIF';

export const ExportService = {
    download(findings: Finding[], format: ExportFormat) {
        let content = '';
        let mime = 'text/plain';
        let ext = 'txt';

        switch (format) {
            case 'JSON':
                content = JSON.stringify(findings, null, 2);
                mime = 'application/json';
                ext = 'json';
                break;
            case 'CSV':
                content = this.toCSV(findings);
                mime = 'text/csv';
                ext = 'csv';
                break;
            case 'SARIF':
                content = this.toSARIF(findings);
                mime = 'application/json';
                ext = 'sarif';
                break;
        }

        const blob = new Blob([content], { type: mime });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `bug-hunter-report-${Date.now()}.${ext}`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    },

    toCSV(findings: Finding[]): string {
        const headers = ['Type', 'Severity', 'Title', 'URL', 'Description', 'Snippet', 'Timestamp'];
        const rows = findings.map(f => [
            f.type,
            f.severity,
            `"${f.title.replace(/"/g, '""')}"`,
            `"${f.url}"`,
            `"${f.description.replace(/"/g, '""')}"`,
            `"${(f.codeSnippet || '').replace(/"/g, '""').replace(/\n/g, ' ')}"`, // Sanitize snippet
            new Date(f.timestamp).toISOString()
        ]);
        return [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    },

    toSARIF(findings: Finding[]): string {
        const rules = Array.from(new Set(findings.map(f => f.type))).map(type => ({
            id: type,
            shortDescription: { text: `Finding of type ${type}` }
        }));

        return JSON.stringify({
            $schema: "https://schemastore.azurewebsites.net/schemas/json/sarif-2.1.0-rtm.5.json",
            version: "2.1.0",
            runs: [{
                tool: {
                    driver: {
                        name: "Bug Hunter",
                        rules: rules
                    }
                },
                results: findings.map(f => ({
                    ruleId: f.type,
                    level: f.severity === 'CRITICAL' || f.severity === 'HIGH' ? 'error' : 'warning',
                    message: { text: f.title + ": " + f.description },
                    locations: [{
                        physicalLocation: {
                            artifactLocation: { uri: f.url },
                            region: {
                                snippet: { text: f.codeSnippet || "" }
                            }
                        }
                    }]
                }))
            }]
        }, null, 2);
    }
};
