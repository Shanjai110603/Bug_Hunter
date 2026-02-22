import { SettingsService } from '../../services/settings';
import type { Finding } from '../../types';

export interface AIResponse {
    risk_analysis: string;
    false_positive_check: string;
    explanation: string;
    fix: string;
    root_cause?: string;
    privacy_impact?: string;
    verification_steps?: string;
}

export class AIService {
    static async analyze(finding: Finding): Promise<AIResponse> {
        const settings = await SettingsService.get();
        const config = settings.aiConfig;

        if (!config.apiKey && config.provider !== 'LOCAL') {
            throw new Error(`API Key required for ${config.provider}`);
        }

        const prompt = `
        You are a Senior Bug Bounty Hunter and Security Engineer. Analyze this finding:
        
        Title: ${finding.title}
        Type: ${finding.type}
        Severity: ${finding.severity}
        Description: ${finding.description}
        URL: ${finding.url}
        Snippet: \`${finding.codeSnippet || 'N/A'}\`
        
        Task:
        1. VALIDATE: Is this likely a valid vulnerability or a false positive? Explain "false_positive_check" (Yes/No + short reason).
        2. ANALYZE: Provide a "risk_analysis" explaining the real-world impact.
        3. ROOT CAUSE: What is the technical "root_cause" (e.g. Missing Input Validation, Exposed API)?
        4. PRIVACY: What is the "privacy_impact" (PiI leakage, Tracking)?
        5. VERIFY: Provide safe "verification_steps" for manual confirmation.
        6. EXPLAIN: A concise "explanation" for the user.
        7. REMEDIATE: Provide a "fix" (code correction or config change).
        
        Respond in valid JSON only:
        {
            "false_positive_check": "...",
            "risk_analysis": "...",
            "root_cause": "...",
            "privacy_impact": "...",
            "verification_steps": "...",
            "explanation": "...",
            "fix": "..."
        }
        `;

        return this.callProvider(config, prompt);
    }

    private static async callProvider(config: any, prompt: string): Promise<AIResponse> {
        try {
            if (config.provider === 'GEMINI') {
                return await this.callGemini(config.apiKey!, prompt);
            } else if (config.provider === 'OPENAI') {
                const model = config.modelName || 'gpt-3.5-turbo';
                return await this.callOpenAI(config.apiKey!, prompt, model);
            } else {
                return await this.callLocal(config.localUrl!, config.modelName!, prompt);
            }
        } catch (e: any) {
            console.error("AI Service Error:", e);
            throw new Error(e.message || "Failed to contact AI provider");
        }
    }

    static async remediate(vulnerability: string, code: string): Promise<AIResponse> {
        // Legacy wrapper to maintain compatibility if called elsewhere
        return this.analyze({
            title: vulnerability,
            codeSnippet: code,
            description: vulnerability,
            type: 'INFO',
            severity: 'MEDIUM',
            url: 'ADHOC',
            id: 'temp',
            timestamp: Date.now(),
            visible: true,
            // Defaults for ad-hoc analysis
            confidenceScore: 0,
            impactScore: 0,
            complianceRisk: 0,
            validationState: 'PENDING'
        } as Finding);
    }

    private static async callGemini(key: string, prompt: string): Promise<AIResponse> {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${key}`;
        const response = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                contents: [{ parts: [{ text: prompt }] }]
            })
        });

        if (!response.ok) throw new Error(`Gemini Error: ${response.statusText}`);

        const data = await response.json();
        const text = data.candidates?.[0]?.content?.parts?.[0]?.text || "{}";
        return this.parseJSON(text);
    }

    private static async callOpenAI(key: string, prompt: string, model: string = 'gpt-3.5-turbo'): Promise<AIResponse> {
        const response = await fetch('https://api.openai.com/v1/chat/completions', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${key}`
            },
            body: JSON.stringify({
                model: model,
                messages: [{ role: 'user', content: prompt }],
                temperature: 0.1
            })
        });

        if (!response.ok) throw new Error(`OpenAI Error: ${response.statusText}`);

        const data = await response.json();
        return this.parseJSON(data.choices[0].message.content);
    }

    private static async callLocal(url: string, model: string, prompt: string): Promise<AIResponse> {
        // Assume Ollama/OpenAI-compatible format
        const response = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                model: model || 'llama2',
                messages: [{ role: 'user', content: prompt }],
                stream: false
            })
        });

        if (!response.ok) throw new Error(`Local AI Error: ${response.statusText}`);

        const data = await response.json();
        // Handle different local backends (Ollama uses .message.content, others might differ)
        const content = data.choices?.[0]?.message?.content || data.response;
        return this.parseJSON(content);
    }

    private static parseJSON(text: string): AIResponse {
        try {
            // Strip markdown code blocks if AI wraps output
            const clean = text.replace(/```json/g, '').replace(/```/g, '').trim();
            return JSON.parse(clean);
        } catch (e) {
            console.warn("AI returned malformed JSON, returning raw text", text);
            return {
                explanation: text,
                fix: "// Could not parse AI fix format.",
                risk_analysis: "Parsing Error",
                false_positive_check: "Unknown"
            };
        }
    }
}
