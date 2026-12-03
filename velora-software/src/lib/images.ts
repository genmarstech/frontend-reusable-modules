// Logos are shown a few hundred pixels wide at most, but owners often pick a
// photo straight off their phone (4-12 MB). Uploading that over a mobile
// connection is what made "Create business" time out, so the image is scaled
// down in the browser first. The server scales it again as a backstop.

const LOGO_MAX_SIDE = 512;
const KEEP_AS_IS_BYTES = 300 * 1024;

function loadImage(file: File): Promise<HTMLImageElement> {
    return new Promise((resolve, reject) => {
        const url = URL.createObjectURL(file);
        const img = new Image();
        img.onload = () => {
            URL.revokeObjectURL(url);
            resolve(img);
        };
        img.onerror = () => {
            URL.revokeObjectURL(url);
            reject(new Error("Could not read this image."));
        };
        img.src = url;
    });
}

export function shrinkLogo(file: File): Promise<File> {
    return shrinkImage(file, LOGO_MAX_SIDE, KEEP_AS_IS_BYTES, true);
}

/**
 * Work photos are shown up to full screen, so they keep more pixels than a logo. Always
 * re-encoded (when the browser can), which also drops the camera's location data; the
 * server re-encodes again as a backstop.
 */
export function shrinkPhoto(file: File): Promise<File> {
    return shrinkImage(file, 2000, 0, false);
}

async function shrinkImage(file: File, maxSide: number, keepBytes: number, allowAlpha: boolean): Promise<File> {
    if (file.type === "image/svg+xml" || file.type === "image/gif") return file;
    try {
        const img = await loadImage(file);
        const longest = Math.max(img.naturalWidth, img.naturalHeight);
        if (longest <= maxSide && file.size <= keepBytes) return file;

        const scale = Math.min(1, maxSide / longest);
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
        canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
        const ctx = canvas.getContext("2d");
        if (!ctx) return file;
        ctx.imageSmoothingQuality = "high";
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

        // PNG and WebP may be transparent; photos become JPEG.
        const keepAlpha = allowAlpha && (file.type === "image/png" || file.type === "image/webp");
        const type = keepAlpha ? "image/png" : "image/jpeg";
        if (!keepAlpha) {
            // Transparent areas become white, not black, in a JPEG.
            ctx.globalCompositeOperation = "destination-over";
            ctx.fillStyle = "#fff";
            ctx.fillRect(0, 0, canvas.width, canvas.height);
        }
        const blob = await new Promise<Blob | null>((resolve) =>
            canvas.toBlob(resolve, type, 0.85)
        );
        if (!blob || blob.size >= file.size) return file;

        const stem = file.name.replace(/\.[^.]+$/, "") || "photo";
        return new File([blob], `${stem}.${keepAlpha ? "png" : "jpg"}`, { type });
    } catch {
        return file;
    }
}
