import type { AppEvent } from '../../types';
import { Clock, Globe, ShieldAlert, Activity, Cookie } from 'lucide-react';

interface TimelineProps {
    events: AppEvent[];
}

export const Timeline = ({ events }: TimelineProps) => {
    // Sort events by timestamp descending (newest first)
    const sortedEvents = [...events].sort((a, b) => b.timestamp - a.timestamp);

    const getIcon = (type: string) => {
        switch (type) {
            case 'PAGE_LOAD': return <Globe size={14} className="text-blue-400" />;
            case 'FINDING': return <ShieldAlert size={14} className="text-rose-400" />;
            case 'NETWORK_REQ': return <Activity size={14} className="text-gray-400" />;
            case 'COOKIE_CHANGE': return <Cookie size={14} className="text-orange-400" />;
            default: return <Clock size={14} className="text-gray-400" />;
        }
    };

    const getColors = (type: string) => {
        switch (type) {
            case 'PAGE_LOAD': return 'border-blue-500/30 bg-blue-500/5';
            case 'FINDING': return 'border-rose-500/30 bg-rose-500/5';
            case 'COOKIE_CHANGE': return 'border-orange-500/30 bg-orange-500/5';
            default: return 'border-gray-500/30 bg-gray-500/5';
        }
    };

    if (events.length === 0) {
        return (
            <div className="text-center p-8 text-gray-500">
                <Activity size={32} className="mx-auto mb-2 opacity-50" />
                <p className="text-sm">No events recorded properly yet.</p>
                <p className="text-xs opacity-60">Browse some pages to populate the timeline.</p>
            </div>
        );
    }

    return (
        <div className="space-y-3 p-1">
            {sortedEvents.map((event) => (
                <div key={event.id} className={`relative pl-4 border-l-2 ${getColors(event.type).split(' ')[0]} transition-all hover:bg-white/5 rounded-r p-2`}>
                    {/* Time */}
                    <span className="absolute -left-[5px] top-3 w-2.5 h-2.5 rounded-full bg-gray-800 border-2 border-gray-600"></span>

                    <div className="flex justify-between items-start mb-1">
                        <div className="flex items-center gap-2">
                            {getIcon(event.type)}
                            <span className="text-xs font-bold text-gray-200 uppercase tracking-wide">{event.type.replace('_', ' ')}</span>
                        </div>
                        <span className="text-[10px] font-mono text-gray-500">{new Date(event.timestamp).toLocaleTimeString()}</span>
                    </div>

                    <p className="text-xs text-gray-300 leading-snug">{event.description}</p>

                    {event.url && (
                        <div className="mt-1 text-[10px] text-gray-500 font-mono truncate max-w-xs" title={event.url}>
                            {event.url}
                        </div>
                    )}

                    {event.type === 'FINDING' && event.data?.severity && (
                        <div className="mt-1">
                            <span className={`text-[9px] px-1.5 py-0.5 rounded border ${event.data.severity === 'CRITICAL' ? 'text-rose-300 border-rose-900 bg-rose-900/20' :
                                event.data.severity === 'HIGH' ? 'text-orange-300 border-orange-900 bg-orange-900/20' :
                                    'text-blue-300 border-blue-900 bg-blue-900/20'
                                }`}>
                                {event.data.severity}
                            </span>
                        </div>
                    )}
                </div>
            ))}
        </div>
    );
};
