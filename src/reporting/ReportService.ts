import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { AppState, Finding } from '../types';

export class ReportService {
    static generatePDF(state: AppState) {
        const doc = new jsPDF();
        // Title
        doc.setFontSize(22);
        doc.setTextColor(40, 40, 40);
        doc.text("Bug Hunter - Security Report", 14, 20);

        // Metadata
        doc.setFontSize(10);
        doc.setTextColor(100, 100, 100);
        doc.text(`Generated: ${new Date().toLocaleString()}`, 14, 28);
        doc.text(`Risk Score: ${state.riskScore.total}`, 14, 34);

        // Summary Table
        const riskData = [
            ['Total Findings', state.findings.length.toString()],
            ['Critical/High', state.findings.filter(f => f.severity === 'CRITICAL' || f.severity === 'HIGH').length.toString()],
            ['Medium', state.findings.filter(f => f.severity === 'MEDIUM').length.toString()],
            ['Low/Info', state.findings.filter(f => f.severity === 'LOW' || f.severity === 'INFO').length.toString()],
        ];

        autoTable(doc, {
            startY: 45,
            head: [['Metric', 'Count']],
            body: riskData,
            theme: 'grid',
            headStyles: { fillColor: [66, 66, 66] },
        });

        // Findings Details
        doc.setFontSize(16);
        doc.setTextColor(40, 40, 40);
        doc.text("Detailed Findings", 14, (doc as any).lastAutoTable.finalY + 15);

        const findingRows = state.findings.map((f: Finding) => [
            f.severity,
            f.type,
            f.title.substring(0, 50) + (f.title.length > 50 ? '...' : ''),
            f.description.substring(0, 80) + (f.description.length > 80 ? '...' : '')
        ]);

        autoTable(doc, {
            startY: (doc as any).lastAutoTable.finalY + 20,
            head: [['Severity', 'Type', 'Title', 'Description']],
            body: findingRows,
            theme: 'striped',
            headStyles: { fillColor: [80, 80, 200] },
            columnStyles: {
                0: { fontStyle: 'bold', cellWidth: 25 },
                3: { cellWidth: 'auto' }
            },
            didParseCell: (data) => {
                if (data.section === 'body' && data.column.index === 0) {
                    const sev = data.cell.raw as string;
                    if (sev === 'CRITICAL') data.cell.styles.textColor = [200, 0, 0];
                    if (sev === 'HIGH') data.cell.styles.textColor = [200, 100, 0];
                    if (sev === 'MEDIUM') data.cell.styles.textColor = [200, 200, 0];
                }
            }
        });

        doc.save(`bug_hunter_report_${Date.now()}.pdf`);
    }

    static generateJSON(state: AppState) {
        const data = JSON.stringify(state.findings, null, 2);
        this.downloadFile(data, `bug_hunter_findings_${Date.now()}.json`, 'application/json');
    }

    static generateMarkdown(state: AppState) {
        let md = `# Bug Hunter Security Report\n\n`;
        md += `**Date:** ${new Date().toLocaleString()}\n`;
        md += `**Total Stats:** ${state.riskScore.total} Risk Score | ${state.findings.length} Findings\n\n`;

        md += `## Executive Summary\n`;
        md += `| Severity | Count |\n|---|---|\n`;
        md += `| Critical/High | ${state.findings.filter(f => f.severity === 'CRITICAL' || f.severity === 'HIGH').length} |\n`;
        md += `| Medium | ${state.findings.filter(f => f.severity === 'MEDIUM').length} |\n`;
        md += `| Low/Info | ${state.findings.filter(f => f.severity === 'LOW' || f.severity === 'INFO').length} |\n\n`;

        md += `## Detailed Findings\n\n`;
        state.findings.forEach(f => {
            md += `### [${f.severity}] ${f.title}\n`;
            md += `**Type:** ${f.type}\n\n`;
            md += `**URL:** ${f.url}\n\n`;
            md += `**Description:**\n${f.description}\n\n`;
            if (f.codeSnippet) {
                md += `**Snippet:**\n\`\`\`javascript\n${f.codeSnippet}\n\`\`\`\n\n`;
            }
            if (f.remediation) {
                md += `**Remediation:**\n${f.remediation}\n\n`;
            }
            md += `---\n\n`;
        });

        this.downloadFile(md, `bug_hunter_report_${Date.now()}.md`, 'text/markdown');
    }

    static generateSARIF(state: AppState) {
        const sarif = {
            "$schema": "https://raw.githubusercontent.com/oasis-tcs/sarif-spec/master/Schemata/sarif-schema-2.1.0.json",
            "version": "2.1.0",
            "runs": [{
                "tool": {
                    "driver": {
                        "name": "Bug Hunter",
                        "version": "1.0.0",
                        "rules": [] as any[]
                    }
                },
                "results": [] as any[]
            }]
        };

        const rulesMap = new Map();

        state.findings.forEach(f => {
            // Add rule if not exists
            if (!rulesMap.has(f.type)) {
                rulesMap.set(f.type, {
                    id: f.type,
                    name: f.type,
                    shortDescription: { text: f.type }
                });
                sarif.runs[0].tool.driver.rules.push(rulesMap.get(f.type));
            }

            // Add result
            sarif.runs[0].results.push({
                ruleId: f.type,
                level: this.mapSeverityToSarif(f.severity),
                message: { text: f.title + ": " + f.description },
                locations: [{
                    physicalLocation: {
                        artifactLocation: { uri: f.url },
                        region: { snippet: { text: f.codeSnippet || "" } }
                    }
                }]
            });
        });

        const data = JSON.stringify(sarif, null, 2);
        this.downloadFile(data, `bug_hunter_${Date.now()}.sarif`, 'application/json');
    }

    private static mapSeverityToSarif(severity: string): string {
        switch (severity) {
            case 'CRITICAL':
            case 'HIGH': return 'error';
            case 'MEDIUM': return 'warning';
            default: return 'note';
        }
    }

    private static downloadFile(content: string, filename: string, type: string) {
        const blob = new Blob([content], { type });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }
}
