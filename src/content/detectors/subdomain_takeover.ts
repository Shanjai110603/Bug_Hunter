import type { IScanner, ScanContext } from '../../types/interfaces';
import type { Finding } from '../../types';
import { Rules } from '../../config/rules';
import { v4 as uuidv4 } from 'uuid';

export class SubdomainTakeoverScanner implements IScanner {
    id = 'subdomain_takeover';
    name = 'Subdomain Takeover Scanner';
    description = 'Detects subdomain takeover indicators by scanning for cloud provider error pages and broken external references.';
    enabled = true;

    async scan(context: ScanContext): Promise<Finding[]> {
        const findings: Finding[] = [];
        const doc = context.document || document;
        const html = doc.documentElement.outerHTML;

        // 1. Check page content for cloud provider takeover signatures
        Rules.SubdomainTakeover.forEach(rule => {
            if (rule.regex.test(html)) {
                findings.push({
                    id: uuidv4(),
                    type: 'SUBDOMAIN_TAKEOVER',
                    title: `Subdomain Takeover: ${rule.name} Signature`,
                    description: `Page content matches ${rule.name} unclaimed/error signature. If this domain is a CNAME pointing to ${rule.name}, it may be vulnerable to subdomain takeover. An attacker could claim the resource and serve malicious content on your domain.`,
                    severity: 'CRITICAL',
                    score: 90,
                    url: context.url,
                    remediation: `**Fix:**\n- Remove the DNS CNAME record if the service is no longer used.\n- Reclaim the resource on ${rule.name}.\n- Monitor DNS records for dangling CNAMEs.`,
                    references: ['https://owasp.org/www-project-web-security-testing-guide/latest/4-Web_Application_Security_Testing/02-Configuration_and_Deployment_Management_Testing/10-Test_for_Subdomain_Takeover'],
                    timestamp: Date.now(),
                    visible: true,
                    confidenceScore: 85,
                    impactScore: 9,
                    complianceRisk: 3,
                    validationState: 'PENDING'
                });
            }
        });

        // 2. Check for broken external resource references (scripts, images, stylesheets)
        const externalResources = Array.from(doc.querySelectorAll(
            'script[src], link[href][rel="stylesheet"], img[src]'
        ));

        const brokenDomains = new Set<string>();

        externalResources.forEach(el => {
            const src = el.getAttribute('src') || el.getAttribute('href') || '';
            try {
                const resourceUrl = new URL(src, context.url);
                const currentDomain = new URL(context.url).hostname;

                // Only flag if the resource is on a different subdomain of the same base domain
                // or on known platforms
                if (resourceUrl.hostname !== currentDomain) {
                    const knownPlatforms = [
                        'github.io', 'herokuapp.com', 'azurewebsites.net',
                        's3.amazonaws.com', 'cloudfront.net', 'netlify.app',
                        'surge.sh', 'firebaseapp.com', 'pantheonsite.io',
                        'shopifycloud.com', 'tumblr.com', 'wordpress.com',
                        'fastly.net', 'ghost.io'
                    ];

                    const isKnownPlatform = knownPlatforms.some(p => resourceUrl.hostname.endsWith(p));
                    if (isKnownPlatform && !brokenDomains.has(resourceUrl.hostname)) {
                        brokenDomains.add(resourceUrl.hostname);
                        findings.push({
                            id: uuidv4(),
                            type: 'SUBDOMAIN_TAKEOVER',
                            title: `External Resource on Takeover-Prone Platform`,
                            description: `Page loads a resource from ${resourceUrl.hostname} which is hosted on a platform known for subdomain takeover risk. If this resource becomes unclaimed, an attacker could serve malicious content.`,
                            severity: 'LOW',
                            score: 10,
                            url: context.url,
                            codeSnippet: el.outerHTML.slice(0, 200),
                            timestamp: Date.now(),
                            visible: true,
                            confidenceScore: 30,
                            impactScore: 3,
                            complianceRisk: 0,
                            validationState: 'PENDING'
                        });
                    }
                }
            } catch { /* invalid URL, skip */ }
        });

        return findings;
    }
}
