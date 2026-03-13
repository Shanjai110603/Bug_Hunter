import type { IScanner, ScanContext } from '../../types/interfaces';
import type { Finding } from '../../types';
import { v4 as uuidv4 } from 'uuid';

export class GraphQLScanner implements IScanner {
    id = 'graphql_hunter';
    name = 'GraphQL Hunter';
    description = 'Detects if the target is running a GraphQL API by scanning for common endpoints and traces in the DOM/JS.';
    enabled = true;

    async scan(context: ScanContext): Promise<Finding[]> {
        const findings: Finding[] = [];
        const endpoints = new Set<string>();

        // 1. Look for GraphQL config traces in JS variables (Apollo, Relay)
        if (context.document) {
            const scripts = Array.from(context.document.scripts);
            for (const script of scripts) {
                const src = script.src;
                if (src && (src.includes('apollo') || src.includes('graphql') || src.includes('relay'))) {
                    endpoints.add('Detected via script name: ' + src);
                }
            }

            // 2. Look for hardcoded common /graphql endpoints in page source
            const html = context.document.documentElement.innerHTML;
            const commonPaths = ['/graphql', '/api/graphql', '/v1/graphql', '/v2/graphql', '/grapqhl-api'];
            
            for (const path of commonPaths) {
                if (html.includes(`"${path}"`) || html.includes(`'${path}'`) || html.includes(`\`${path}\``)) {
                    endpoints.add(path);
                }
            }
        }

        if (endpoints.size > 0) {
            findings.push({
                id: uuidv4(),
                type: 'GRAPHQL_ENDPOINT',
                title: 'GraphQL API Detected',
                description: `Found traces of GraphQL implementations or endpoints: ${Array.from(endpoints).join(', ')}. Use the GraphQL Auto-Pwn tool to attempt schema introspection.`,
                severity: 'INFO',
                score: 20,
                url: context.url,
                codeSnippet: Array.from(endpoints).join('\n'),
                timestamp: Date.now(),
                visible: true,
                confidenceScore: 80,
                impactScore: 4,
                complianceRisk: 0,
                validationState: 'PENDING'
            });
        }

        return findings;
    }
}
