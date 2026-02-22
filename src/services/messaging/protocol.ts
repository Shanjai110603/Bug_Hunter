import type { MessageEnvelope } from '../../types';

type MessageHandler = (payload: any, sender: chrome.runtime.MessageSender) => void | Promise<any>;

export const Messaging = {
    send(type: string, payload?: any): Promise<any> {
        return chrome.runtime.sendMessage({ type, payload });
    },

    listen(type: string, handler: MessageHandler) {
        chrome.runtime.onMessage.addListener((message: MessageEnvelope, sender, sendResponse) => {
            if (message.type === type) {
                const result = handler(message.payload, sender);
                if (result instanceof Promise) {
                    result.then(sendResponse);
                    return true; // Keep channel open
                } else {
                    sendResponse(result);
                }
            }
            return false; // Type requirement to return boolean or undefined
        });
    }
};
