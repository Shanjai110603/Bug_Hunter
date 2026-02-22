import '@testing-library/jest-dom';
import { vi } from 'vitest';

// Mock Chrome API
global.chrome = {
    runtime: {
        sendMessage: vi.fn(),
        onMessage: {
            addListener: vi.fn(),
        }
    },
    storage: {
        local: {
            get: vi.fn(),
            set: vi.fn(),
        },
        sync: {
            get: vi.fn(),
            set: vi.fn(),
        }
    },
    tabs: {
        query: vi.fn(),
        sendMessage: vi.fn(),
    }
} as any;

// Mock Fetch
global.fetch = vi.fn();
