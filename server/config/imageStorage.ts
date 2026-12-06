import { mkdir, writeFile } from "node:fs/promises";
import { dirname, extname, resolve } from "node:path";
import { randomUUID } from "node:crypto";
import { fileURLToPath } from "node:url";

export const uploadsDirectory = resolve(
    dirname(fileURLToPath(import.meta.url)),
    "../uploads",
);

const allowedExtensions: Record<string, string> = {
    "image/jpeg": ".jpg",
    "image/png": ".png",
    "image/webp": ".webp",
    "image/gif": ".gif",
};

export const saveRestaurantImage = async (
    file: Express.Multer.File,
    requestHost: string,
    protocol: string,
): Promise<string> => {
    const extension = allowedExtensions[file.mimetype] || extname(file.originalname).toLowerCase();
    if (!allowedExtensions[file.mimetype] || ![".jpg", ".jpeg", ".png", ".webp", ".gif"].includes(extension)) {
        throw new Error("Unsupported image type. Use JPG, PNG, WEBP, or GIF.");
    }

    const filename = `${randomUUID()}${extension}`;
    const filePath = resolve(uploadsDirectory, filename);
    await mkdir(dirname(filePath), { recursive: true });
    await writeFile(filePath, file.buffer);

    const backendUrl = process.env.BACKEND_URL?.trim().replace(/\/+$/, "");
    const baseUrl = backendUrl || `${protocol}://${requestHost}`;

    return `${baseUrl}/uploads/${filename}`;
};
