import type { IScanner, ScanContext } from '../../types/interfaces';
import type { Finding } from '../../types';
import { v4 as uuidv4 } from 'uuid';

export class SensitiveDataScanner implements IScanner {
    id = 'sensitive_data';
    name = 'Sensitive Data Exposure Scanner';
    description = 'Detects PII and sensitive data exposed in the DOM: credit cards (Luhn-validated), SSNs, private IPs, and emails.';
    enabled = true;

    private patterns = [
        {
            name: 'Credit Card (Visa)',
            regex: /\b(4[0-9]{12}(?:[0-9]{3})?)\b/g,
            severity: 'CRITICAL',
            luhnCheck: true,
            description: 'Visa credit card number exposed in page content.'
        },
        {
            name: 'Credit Card (Mastercard)',
            regex: /\b(5[1-5][0-9]{14})\b/g,
            severity: 'CRITICAL',
            luhnCheck: true,
            description: 'Mastercard credit card number exposed in page content.'
        },
        {
            name: 'Credit Card (Amex)',
            regex: /\b(3[47][0-9]{13})\b/g,
            severity: 'CRITICAL',
            luhnCheck: true,
            description: 'American Express credit card number exposed in page content.'
        },
        {
            name: 'Credit Card (Discover)',
            regex: /\b(6(?:011|5[0-9]{2})[0-9]{12})\b/g,
            severity: 'CRITICAL',
            luhnCheck: true,
            description: 'Discover credit card number exposed in page content.'
        },
        {
            name: 'Social Security Number',
            regex: /\b([0-9]{3}-[0-9]{2}-[0-9]{4})\b/g,
            severity: 'CRITICAL',
            luhnCheck: false,
            description: 'US Social Security Number pattern exposed in page content.'
        },
        {
            name: 'Private IPv4 Address',
            regex: /\b(10\.\d{1,3}\.\d{1,3}\.\d{1,3}|172\.(1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3}|192\.168\.\d{1,3}\.\d{1,3})\b/g,
            severity: 'MEDIUM',
            luhnCheck: false,
            description: 'Private/internal IP address exposed, revealing internal network topology.'
        },
        {
            name: 'AWS Account ID',
            regex: /\b(\d{12})\b/g,
            severity: 'LOW',
            luhnCheck: false,
            description: 'Potential AWS Account ID (12-digit number) found.',
            minContext: true // Only flag if near AWS-related keywords
        },
        {
            name: 'Database Connection String',
            regex: /(mongodb(\+srv)?:\/\/[^\s'"]+|postgres(ql)?:\/\/[^\s'"]+|mysql:\/\/[^\s'"]+|redis:\/\/[^\s'"]+)/gi,
            severity: 'CRITICAL',
            luhnCheck: false,
            description: 'Database connection string with potential credentials exposed.'
        }
    ];

    async scan(context: ScanContext): Promise<Finding[]> {
        const findings: Finding[] = [];
        const doc = context.document || document;

        // Get text content to avoid matching in HTML tags/attributes
        const textContent = doc.body?.innerText || '';
        // Also check full HTML for connection strings etc
        const htmlContent = doc.documentElement.outerHTML;

        this.patterns.forEach(pattern => {
            const contentToScan = pattern.name.includes('Database') ? htmlContent : textContent;
            const matches = contentToScan.matchAll(pattern.regex);

            for (const match of matches) {
                const value = match[1] || match[0];

                // Skip false positives for AWS Account IDs
                if (pattern.minContext) {
                    const surrounding = contentToScan.substring(
                        Math.max(0, (match.index || 0) - 100),
                        Math.min(contentToScan.length, (match.index || 0) + 100)
                    );
                    if (!/aws|amazon|arn:|account/i.test(surrounding)) continue;
                }

                // Luhn validation for credit cards
                if (pattern.luhnCheck && !this.luhnValidate(value)) continue;

                // Mask the value for display
                const masked = this.maskValue(value, pattern.name);

                findings.push({
                    id: uuidv4(),
                    type: 'SENSITIVE_DATA',
                    title: `Exposed ${pattern.name}`,
                    description: `${pattern.description}${pattern.luhnCheck ? ' (Luhn-validated)' : ''}`,
                    severity: pattern.severity as any,
                    score: pattern.severity === 'CRITICAL' ? 80 : pattern.severity === 'HIGH' ? 50 : 20,
                    url: context.url,
                    codeSnippet: masked,
                    remediation: '**Fix:**\n- Never expose PII or financial data in client-side HTML.\n- Use server-side masking/tokenization.\n- Ensure sensitive data is only transmitted over encrypted channels and never stored in DOM.',
                    references: ['https://owasp.org/www-project-web-security-testing-guide/latest/4-Web_Application_Security_Testing/11-Client-side_Testing/13-Testing_for_Cross_Origin_Resource_Sharing'],
                    timestamp: Date.now(),
                    visible: true,
                    confidenceScore: pattern.luhnCheck ? 95 : 60,
                    impactScore: pattern.severity === 'CRITICAL' ? 10 : 5,
                    complianceRisk: pattern.severity === 'CRITICAL' ? 3 : 1,
                    validationState: 'PENDING'
                });
            }
        });

        return findings;
    }

    /**
     * Luhn algorithm to validate credit card numbers.
     * Reduces false positives dramatically.
     */
    private luhnValidate(number: string): boolean {
        const digits = number.replace(/\D/g, '');
        if (digits.length < 13 || digits.length > 19) return false;

        let sum = 0;
        let isEven = false;

        for (let i = digits.length - 1; i >= 0; i--) {
            let digit = parseInt(digits[i], 10);

            if (isEven) {
                digit *= 2;
                if (digit > 9) digit -= 9;
            }

            sum += digit;
            isEven = !isEven;
        }

        return sum % 10 === 0;
    }

    /**
     * Mask sensitive values for safe display in findings
     */
    private maskValue(value: string, type: string): string {
        if (type.includes('Credit Card')) {
            return value.slice(0, 4) + ' **** **** ' + value.slice(-4);
        } else if (type.includes('SSN') || type.includes('Social Security')) {
            return '***-**-' + value.slice(-4);
        } else if (type.includes('Database')) {
            // Mask password in connection string
            return value.replace(/:([^@]+)@/, ':****@');
        }
        return value.slice(0, 4) + '****' + value.slice(-4);
    }
}
