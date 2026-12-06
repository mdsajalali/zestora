import { randomUUID } from "node:crypto";
import { dirname, extname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { v2 as cloudinary } from "cloudinary";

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

let cloudinaryConfigured = false;

const configureCloudinary = (): void => {
    if (cloudinaryConfigured) return;

    const cloudinaryUrl = process.env.CLOUDINARY_URL?.trim();
    if (!cloudinaryUrl?.startsWith("cloudinary://")) {
        throw new Error("CLOUDINARY_URL must be a Cloudinary URL beginning with cloudinary://.");
    }

    process.env.CLOUDINARY_URL = cloudinaryUrl;
    const config = cloudinary.config(true);
    if (!config.cloud_name || !config.api_key || !config.api_secret) {
        throw new Error("CLOUDINARY_URL is missing the Cloudinary cloud name or API credentials.");
    }

    cloudinary.config({ secure: true });
    cloudinaryConfigured = true;
};

const uploadImageBuffer = async (
    buffer: Buffer,
    folder: string,
    publicId: string,
): Promise<string> => {
    configureCloudinary();

    return new Promise((resolveUpload, rejectUpload) => {
        const uploadStream = cloudinary.uploader.upload_stream(
            {
                folder,
                public_id: publicId,
                resource_type: "image",
                overwrite: true,
            },
            (error, result) => {
                if (error) {
                    const providerError = error as Error & { http_code?: number };
                    console.error("Cloudinary upload failed:", {
                        status: providerError.http_code,
                        name: providerError.name,
                        message: providerError.message,
                    });
                    if (providerError.http_code === 403) {
                        rejectUpload(new Error(
                            "Cloudinary denied the upload (HTTP 403). Verify CLOUDINARY_URL on this server, the Cloudinary account status, and upload permissions.",
                        ));
                        return;
                    }
                    rejectUpload(error);
                    return;
                }
                if (!result?.secure_url) {
                    rejectUpload(new Error("Cloudinary did not return a secure image URL."));
                    return;
                }
                resolveUpload(result.secure_url);
            },
        );
        uploadStream.end(buffer);
    });
};

export const isSupportedImageType = (mimeType: string): boolean =>
    Boolean(allowedExtensions[mimeType]);

const validateImageFile = (file: Express.Multer.File): void => {
    const extension = allowedExtensions[file.mimetype] || extname(file.originalname).toLowerCase();
    if (!isSupportedImageType(file.mimetype) || ![".jpg", ".jpeg", ".png", ".webp", ".gif"].includes(extension)) {
        throw new Error("Unsupported image type. Use JPG, PNG, WEBP, or GIF.");
    }
};

export const uploadRestaurantImageBuffer = async (
    buffer: Buffer,
    publicId: string,
): Promise<string> => uploadImageBuffer(buffer, "zestora/restaurants", publicId);

export const saveRestaurantImage = async (
    file: Express.Multer.File,
): Promise<string> => {
    validateImageFile(file);
    return uploadRestaurantImageBuffer(file.buffer, randomUUID());
};

export const saveUserProfileImage = async (
    file: Express.Multer.File,
    userId: string,
): Promise<string> => {
    validateImageFile(file);
    return uploadImageBuffer(file.buffer, "zestora/users", userId);
};
