import type { Finding } from '../../types';
import { FindingCard } from './FindingCard';
import { Eye } from 'lucide-react';

interface FindingListProps {
    findings: Finding[];
    userMode: 'BEGINNER' | 'PRO';
}

export const FindingList = ({ findings, userMode }: FindingListProps) => {
    if (findings.length === 0) {
        return (
            <div className="text-center text-gray-500 mt-20 flex flex-col items-center">
                <div className="bg-white/5 p-6 rounded-full mb-4">
                    <Eye size={48} className="opacity-20" />
                </div>
                <h3 className="font-bold text-gray-300 mb-1">No Threats Found</h3>
                <p className="text-xs max-w-[200px]">Bug Hunter is gathering network traffic and analyzing the DOM.</p>
            </div>
        );
    }

    // Sort: Critical/High first, then by timestamp
    const sorted = [...findings].sort((a, b) => {
        const severityScore = (s: string) => {
            if (s === 'CRITICAL') return 4;
            if (s === 'HIGH') return 3;
            if (s === 'MEDIUM') return 2;
            return 1;
        };
        const scoreDiff = severityScore(b.severity) - severityScore(a.severity);
        if (scoreDiff !== 0) return scoreDiff;
        return b.timestamp - a.timestamp;
    });

    return (
        <div className="space-y-1 pb-4">
            {sorted.map(f => (
                <FindingCard key={f.id} finding={f} userMode={userMode} />
            ))}
        </div>
    );
};
