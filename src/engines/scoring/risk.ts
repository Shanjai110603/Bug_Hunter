import type { Finding } from '../../types';

export class ScoringService {
    /**
     * Calculates the final risk score for a finding based on:
     * - Base Severity (CRITICAL, HIGH, MEDIUM, LOW, INFO)
     * - Confidence Score (0-100)
     * - Impact Score (0-10)
     * 
     * Algorithm:
     * 1. Base Score = Severity Map (Critical=10, High=8, etc.)
     * 2. Impact Factor = Impact Score / 5 (scales from 0 to 2x)
     * 3. Confidence Factor = Confidence Score / 100
     * 
     * Final Score = (Base Score * 10) * Impact Factor * Confidence Factor
     * Max possible ~200 (Critical * 2x impact * 1.0 confidence)
     */
    static calculateScore(finding: Finding): number {
        const severityMap: Record<string, number> = {
            'CRITICAL': 10,
            'HIGH': 7,
            'MEDIUM': 4,
            'LOW': 2,
            'INFO': 0
        };

        const baseScore = severityMap[finding.severity] || 0;

        // Impact factor: 0-10 scale. 5 is neutral (1x). 10 is 2x. 0 is 0x.
        // We want impact to generally boost score if high, or reduce if low.
        // Let's say: 
        // 0-2: Minor annoyance
        // 3-5: Standard issue
        // 6-8: Significant business impact
        // 9-10: Catastrophic

        // Let's normalize impact so it doesn't crush the score too much unless it's really 0.
        // Impact 5 -> 1.0 multiplier
        // Impact 10 -> 1.5 multiplier
        // Impact 0 -> 0.5 multiplier
        const impactMultiplier = 0.5 + (finding.impactScore / 10);

        // Confidence: Direct percentage multiplier.
        // If we contain "Pending" verification state, maybe reduce slightly?
        // No, confidence score handles that.
        const confidenceMultiplier = finding.confidenceScore / 100;

        let finalScore = (baseScore * 10) * impactMultiplier * confidenceMultiplier;

        // Compliance Bonus?
        // If compliance risk is high (3), prevent score from being too low.
        if (finding.complianceRisk >= 3 && finalScore < 20) {
            finalScore = 20; // Minimum score for high compliance risk
        }

        return Math.round(finalScore);
    }

    /**
     * Re-calculates scores for all findings in place (useful for updates/migrations)
     */
    static recalculateAll(findings: Finding[]): Finding[] {
        return findings.map(f => ({
            ...f,
            score: this.calculateScore(f)
        }));
    }
}
