/**
 * DeepDOM Utility
 * Recursively traverses the DOM including Shadow Roots to find all elements.
 */
export const DeepDOM = {
    /**
     * recurses through a root node and its children, diving into shadowRoots.
     * @param root The starting node (usually document.body)
     * @returns Array of all elements found
     */
    getAllElements(root: Element | Document, depth: number = 0, maxDepth: number = 20): Element[] {
        if (depth > maxDepth) return [];
        const allElements: Element[] = [];

        const walker = document.createTreeWalker(
            root,
            NodeFilter.SHOW_ELEMENT,
            {
                acceptNode: (_node) => {
                    // We want to visit everything, but custom logic could go here
                    return NodeFilter.FILTER_ACCEPT;
                }
            }
        );

        let currentNode = walker.nextNode();
        while (currentNode) {
            const element = currentNode as Element;
            allElements.push(element);

            // Check for Shadow Root
            if (element.shadowRoot) {
                // Determine mode (open/closed). We can only access 'open' usually, 
                // but if we are running as an extension content script injected at document_start,
                // we might sometimes have more access depending on context (though usually 'closed' is blocked).
                // Improvements: Hook Element.prototype.attachShadow to capture closed roots (advanced).

                const shadowElements = this.getAllElements(element.shadowRoot as unknown as Element, depth + 1, maxDepth); // casting for recursion
                allElements.push(...shadowElements);
            }

            currentNode = walker.nextNode();
        }

        return allElements;
    },

    /**
     * Similar to getAllElements but tailored for script tags specifically
     */
    getAllScripts(root: Element | Document = document): HTMLScriptElement[] {
        const elements = this.getAllElements(root);
        return elements.filter(el => el.tagName.toLowerCase() === 'script') as HTMLScriptElement[];
    }
};
