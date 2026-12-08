/**
 * Undo a leftover page zoom on phones (iPhone Safari zooms in on a small form field, and pinch
 * zoom stays on in a single-page app), so a window that opens next fits the screen and its
 * buttons are in reach. A brief maximum-scale=1 snaps Safari back to 100%; the original viewport
 * tag comes straight back, so people can still pinch to zoom afterwards.
 */
export function resetPageZoom(): void {
    const scale = window.visualViewport?.scale ?? 1;
    if (scale <= 1.01) return;
    const meta = document.querySelector<HTMLMetaElement>('meta[name="viewport"]');
    if (!meta) return;
    const original = meta.content;
    if (/maximum-scale/.test(original)) return;
    meta.content = `${original}, maximum-scale=1`;
    window.setTimeout(() => {
        meta.content = original;
    }, 400);
}
