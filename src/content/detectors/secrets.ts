import type { IScanner, ScanContext } from '../../types/interfaces';
import type { Finding } from '../../types';
import { v4 as uuidv4 } from 'uuid';

export class SecretsScanner implements IScanner {
    id = 'secrets';
    name = 'Secrets & Tokens Scanner';
    description = 'Scans the DOM and scripts for exposed API keys, tokens, secrets, and credentials from 25+ providers.';
    enabled = true;

    private patterns = [
        // Cloud Providers
        { name: 'AWS Access Key', regex: /AKIA[0-9A-Z]{16}/g, severity: 'CRITICAL' },
        { name: 'AWS Secret Key', regex: /aws_secret_access_key\s*[:=]\s*['"]?([A-Za-z0-9/+=]{40})['"]?/gi, severity: 'CRITICAL' },
        { name: 'Google API Key', regex: /AIza[0-9A-Za-z-_]{35}/g, severity: 'HIGH' },
        { name: 'Google OAuth Secret', regex: /GOCSPX-[a-zA-Z0-9_-]{28}/g, severity: 'CRITICAL' },
        { name: 'Azure Storage Key', regex: /AccountKey=[A-Za-z0-9+/=]{88}/g, severity: 'CRITICAL' },
        { name: 'DigitalOcean Token', regex: /dop_v1_[a-f0-9]{64}/g, severity: 'CRITICAL' },
        { name: 'Firebase API Key', regex: /AIza[0-9A-Za-z\\-_]{35}/g, severity: 'HIGH' },

        // Payment
        { name: 'Stripe Publishable Key', regex: /pk_(live|test)_[0-9a-zA-Z]{24,}/g, severity: 'HIGH' },
        { name: 'Stripe Secret Key', regex: /sk_(live|test)_[0-9a-zA-Z]{24,}/g, severity: 'CRITICAL' },
        { name: 'Square Access Token', regex: /sq0atp-[0-9A-Za-z_-]{22}/g, severity: 'CRITICAL' },
        { name: 'Shopify Access Token', regex: /shpat_[a-fA-F0-9]{32}/g, severity: 'CRITICAL' },

        // Version Control & CI/CD
        { name: 'GitHub Token', regex: /gh[pousr]_[A-Za-z0-9_]{36,}/g, severity: 'CRITICAL' },
        { name: 'GitLab Token', regex: /glpat-[0-9a-zA-Z_-]{20}/g, severity: 'CRITICAL' },
        { name: 'NPM Token', regex: /npm_[A-Za-z0-9]{36}/g, severity: 'CRITICAL' },

        // Communication
        { name: 'Slack Bot Token', regex: /xoxb-[0-9]{10,}-[0-9a-zA-Z]{24,}/g, severity: 'CRITICAL' },
        { name: 'Slack User Token', regex: /xoxp-[0-9]{10,}-[0-9a-zA-Z]{24,}/g, severity: 'HIGH' },
        { name: 'Slack Webhook', regex: /hooks\.slack\.com\/services\/T[A-Z0-9]+\/B[A-Z0-9]+\/[a-zA-Z0-9]+/g, severity: 'HIGH' },
        { name: 'Discord Bot Token', regex: /[MN][A-Za-z\d]{23,}\.[\w-]{6}\.[\w-]{27}/g, severity: 'CRITICAL' },
        { name: 'Discord Webhook', regex: /discord(?:app)?\.com\/api\/webhooks\/[0-9]+\/[A-Za-z0-9_-]+/g, severity: 'HIGH' },
        { name: 'Telegram Bot Token', regex: /[0-9]{8,10}:[a-zA-Z0-9_-]{35}/g, severity: 'CRITICAL' },

        // Email Services
        { name: 'Twilio API Key', regex: /SK[0-9a-fA-F]{32}/g, severity: 'HIGH' },
        { name: 'Twilio Account SID', regex: /AC[a-zA-Z0-9]{32}/g, severity: 'MEDIUM' },
        { name: 'SendGrid API Key', regex: /SG\.[a-zA-Z0-9_-]{22}\.[a-zA-Z0-9_-]{43}/g, severity: 'CRITICAL' },
        { name: 'Mailgun API Key', regex: /key-[0-9a-zA-Z]{32}/g, severity: 'CRITICAL' },
        { name: 'Mailchimp API Key', regex: /[0-9a-f]{32}-us[0-9]{1,2}/g, severity: 'HIGH' },

        // Social
        { name: 'Facebook Access Token', regex: /EAACEdEose0cBA[0-9A-Za-z]+/g, severity: 'HIGH' },
        { name: 'Twitter Bearer Token', regex: /AAAAAAAAAAAAAAAAAAAAA[A-Za-z0-9%]+/g, severity: 'HIGH' },

        // Database
        { name: 'MongoDB URI', regex: /mongodb(\+srv)?:\/\/[^\s'"<>]+/g, severity: 'CRITICAL' },
        { name: 'PostgreSQL URI', regex: /postgres(ql)?:\/\/[^\s'"<>]+/g, severity: 'CRITICAL' },
        { name: 'MySQL URI', regex: /mysql:\/\/[^\s'"<>]+/g, severity: 'CRITICAL' },
        { name: 'Redis URI', regex: /redis:\/\/[^\s'"<>]+/g, severity: 'HIGH' },

        // Crypto/Keys
        { name: 'Private Key Block', regex: /-----BEGIN (RSA |EC |DSA |OPENSSH )?PRIVATE KEY-----/g, severity: 'CRITICAL' },
        { name: 'Generic API Key', regex: /api_key\s*[:=]\s*['"]([a-zA-Z0-9]{20,})['"]?/gi, severity: 'MEDIUM' },
        { name: 'Generic Secret', regex: /(secret|password|passwd|pwd)\s*[:=]\s*['"]([^'"]{8,})['"]?/gi, severity: 'MEDIUM' },
        { name: 'Bearer Token', regex: /Bearer\s+[a-zA-Z0-9_-]{20,}/g, severity: 'HIGH' },

        // SaaS
        { name: 'Heroku API Key', regex: /heroku.*[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}/gi, severity: 'HIGH' },
        { name: 'Supabase Key', regex: /eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/g, severity: 'HIGH' },
        { name: 'Cloudflare API Token', regex: /[a-f0-9]{40}/g, severity: 'LOW' } // Broad, low confidence
    ];

    async scan(context: ScanContext): Promise<Finding[]> {
        const findings: Finding[] = [];
        const content = document.documentElement.outerHTML;

        // Skip very large pages to avoid freezing
        const scanContent = content.length > 500000 ? content.slice(0, 500000) : content;

        this.patterns.forEach(pattern => {
            const matches = scanContent.matchAll(pattern.regex);
            for (const match of matches) {
                const fullMatch = match[0];

                // Skip very short matches (likely false positives)
                if (fullMatch.length < 10 && pattern.severity !== 'CRITICAL') continue;

                // Mask the secret for display
                const masked = fullMatch.length > 12
                    ? fullMatch.substring(0, 6) + '****' + fullMatch.substring(fullMatch.length - 4)
                    : fullMatch.substring(0, 4) + '****';

                findings.push({
                    id: uuidv4(),
                    type: 'SECRET',
                    title: 'Exposed ' + pattern.name,
                    description: 'Found potential ' + pattern.name + ' in page source. Exposed secrets in client-side code can be harvested by anyone viewing the page.',
                    severity: pattern.severity as any,
                    score: pattern.severity === 'CRITICAL' ? 90 : pattern.severity === 'HIGH' ? 60 : 30,
                    url: context.url,
                    codeSnippet: masked,
                    timestamp: Date.now(),
                    visible: true,
                    confidenceScore: pattern.severity === 'LOW' ? 30 : 85,
                    impactScore: pattern.severity === 'CRITICAL' ? 10 : 7,
                    complianceRisk: 3,
                    validationState: 'PENDING',
                    remediation: 'Rotate this credential immediately. Never hardcode secrets in client-side code. Use environment variables or a secrets manager.'
                });
            }
        });

        return findings;
    }
}
