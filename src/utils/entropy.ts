/**
 * Utility for calculating Shannon Entropy of strings.
 * Used to detect high-entropy strings which are likely to be API keys, tokens, or encrypted/hashed data.
 */
export const Entropy = {
    /**
     * Calculates the Shannon Entropy of a string.
     * @param str The string to analyze
     * @returns The entropy score (typically 0-8 for ASCII)
     */
    calculate(str: string): number {
        if (!str) return 0;

        const frequencies = new Map<string, number>();
        for (const char of str) {
            frequencies.set(char, (frequencies.get(char) || 0) + 1);
        }

        let entropy = 0;
        const len = str.length;

        for (const count of frequencies.values()) {
            const p = count / len;
            entropy -= p * Math.log2(p);
        }

        return entropy;
    },

    /**
     * Checks if a string looks like a random token based on length, charset, and entropy.
     * @param str The string to check
     * @param minEntropy Threshold (default 3.5 for standard alphanum keys)
     */
    isHighEntropy(str: string, minEntropy = 3.5): boolean {
        if (str.length < 8) return false; // Too short to be reliable
        // Filter out common low-entropy patterns (e.g., repeated chars)
        if (/^([a-z0-9])\1+$/i.test(str)) return false;

        return this.calculate(str) >= minEntropy;
    }
};
