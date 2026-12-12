/** Give input and rendering a turn without adding a fixed waiting period. */
export function yieldToBrowser(): Promise<void> {
    return new Promise(resolve => {
        const channel = new MessageChannel();
        channel.port1.onmessage = () => {
            channel.port1.close();
            channel.port2.close();
            resolve();
        };
        channel.port2.postMessage(null);
    });
}

/** Wait for a paint opportunity after a DOM update; cancel pending frames when obsolete. */
export function afterNextPaint(signal: AbortSignal): Promise<void> {
    return new Promise((resolve, reject) => {
        if (signal.aborted) { reject(signal.reason); return; }
        let frame = 0;
        const cancel = () => {
            cancelAnimationFrame(frame);
            reject(signal.reason);
        };
        signal.addEventListener('abort', cancel, { once: true });
        frame = requestAnimationFrame(() => {
            frame = requestAnimationFrame(() => {
                signal.removeEventListener('abort', cancel);
                resolve();
            });
        });
    });
}
