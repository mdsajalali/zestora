import { Request, Response } from "express";
import mongoose from "mongoose";
import { NewsletterSubscriber } from "../models/newsletter.model.js";
import { NewsletterCampaign } from "../models/newsletter-campaign.model.js";
import { AuthRequest } from "../middlewares/auth.middleware.js";
import {
    sendNewsletterBroadcastEmail,
    sendNewsletterWelcomeEmail,
} from "../config/email.js";
import { buildPaginationMeta, parsePagination } from "../utils/pagination.js";

const EMAIL_REGEX = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)+$/;

const isValidEmail = (value: unknown): value is string => {
    if (typeof value !== "string") return false;
    const trimmed = value.trim();
    return trimmed.length > 0 && trimmed.length <= 254 && EMAIL_REGEX.test(trimmed);
};

const escapeRegex = (value: string): string =>
    value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Public: Subscribe to Culinary Inner Circle newsletter
// POST /api/newsletter/subscribe
export const subscribeNewsletter = async (req: Request, res: Response): Promise<void> => {
    try {
        const rawEmail = req.body?.email;
        if (!isValidEmail(rawEmail)) {
            res.status(400).json({ message: "Please enter a valid email address." });
            return;
        }

        const email = rawEmail.trim().toLowerCase();

        const existing = await NewsletterSubscriber.findOne({ email }).lean();
        if (existing) {
            res.status(409).json({
                message: "This email is already subscribed to the Culinary Inner Circle.",
            });
            return;
        }

        const subscriber = await NewsletterSubscriber.create({
            email,
            status: "active",
            subscribedAt: new Date(),
        });

        let emailSent = false;
        try {
            await sendNewsletterWelcomeEmail(email);
            emailSent = true;
        } catch (mailError) {
            console.error("Newsletter welcome email failed:", mailError);
        }

        res.status(201).json({
            message: emailSent
                ? `Welcome to the Culinary Inner Circle! A confirmation email has been sent to ${email}.`
                : `Welcome to the Culinary Inner Circle! ${email} has been subscribed.`,
            data: {
                _id: subscriber._id,
                email: subscriber.email,
                status: subscriber.status,
                subscribedAt: subscriber.subscribedAt,
                emailSent,
            },
        });
    } catch (error: any) {
        if (error?.code === 11000) {
            res.status(409).json({
                message: "This email is already subscribed to the Culinary Inner Circle.",
            });
            return;
        }
        console.error("Newsletter subscribe error:", error);
        res.status(500).json({ message: "Unable to complete subscription right now. Please try again." });
    }
};

// Admin: Get paginated list of newsletter subscribers
// GET /api/admin/newsletter
export const getNewsletterSubscribers = async (req: Request, res: Response): Promise<void> => {
    try {
        const paginationParams = parsePagination(req.query as Record<string, unknown>, 10, 50, true);
        const search = typeof req.query.search === "string" ? req.query.search.trim() : "";

        const filter: Record<string, unknown> = {};
        if (search) {
            filter.email = { $regex: escapeRegex(search), $options: "i" };
        }

        const total = await NewsletterSubscriber.countDocuments(filter);
        const subscribers = await NewsletterSubscriber.find(filter)
            .sort({ subscribedAt: -1, createdAt: -1 })
            .skip(paginationParams.skip)
            .limit(paginationParams.limit)
            .lean();

        const pagination = buildPaginationMeta(
            paginationParams.page,
            paginationParams.limit,
            total,
            subscribers.length
        );

        res.json({
            data: {
                subscribers,
                pagination,
            },
        });
    } catch (error: any) {
        console.error("Get newsletter subscribers error:", error);
        res.status(500).json({ message: "Failed to load newsletter subscribers." });
    }
};

// Admin: Remove a subscriber
// DELETE /api/admin/newsletter/:id
export const deleteNewsletterSubscriber = async (req: Request, res: Response): Promise<void> => {
    try {
        const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
        if (!id || !mongoose.Types.ObjectId.isValid(id)) {
            res.status(400).json({ message: "Invalid subscriber ID." });
            return;
        }

        const deleted = await NewsletterSubscriber.findByIdAndDelete(id);
        if (!deleted) {
            res.status(404).json({ message: "Subscriber not found." });
            return;
        }

        res.json({ message: "Subscriber removed successfully." });
    } catch (error: any) {
        console.error("Delete newsletter subscriber error:", error);
        res.status(500).json({ message: "Failed to remove subscriber." });
    }
};

// Admin: Send newsletter campaign email to all or selected subscribers
// POST /api/admin/newsletter/send
export const sendNewsletterCampaign = async (req: Request, res: Response): Promise<void> => {
    try {
        const rawSubject = req.body?.subject;
        const rawMessage = req.body?.message;
        const sendToAll = Boolean(req.body?.sendToAll);
        const recipientIds = Array.isArray(req.body?.recipientIds) ? req.body.recipientIds : [];

        if (typeof rawSubject !== "string" || !rawSubject.trim()) {
            res.status(400).json({ message: "Email subject is required." });
            return;
        }
        if (rawSubject.trim().length > 160) {
            res.status(400).json({ message: "Email subject must be 160 characters or fewer." });
            return;
        }
        if (typeof rawMessage !== "string" || !rawMessage.trim()) {
            res.status(400).json({ message: "Newsletter message content is required." });
            return;
        }
        if (rawMessage.trim().length > 10000) {
            res.status(400).json({ message: "Newsletter message is too long." });
            return;
        }

        let targetSubscribers: { email: string }[] = [];

        if (sendToAll) {
            targetSubscribers = await NewsletterSubscriber.find({ status: "active" })
                .select("email")
                .lean();
        } else {
            const validIds = recipientIds.filter(
                (id: unknown): id is string => typeof id === "string" && mongoose.Types.ObjectId.isValid(id)
            );
            if (validIds.length === 0) {
                res.status(400).json({ message: "Select at least one subscriber or choose All Subscribers." });
                return;
            }
            targetSubscribers = await NewsletterSubscriber.find({
                _id: { $in: validIds },
                status: "active",
            })
                .select("email")
                .lean();
        }

        const validEmails = targetSubscribers
            .map((item) => item.email)
            .filter((email) => isValidEmail(email));

        if (validEmails.length === 0) {
            res.status(400).json({ message: "No valid active subscribers found to send this email." });
            return;
        }

        const { sentCount, failedEmails } = await sendNewsletterBroadcastEmail(
            validEmails,
            rawSubject.trim(),
            rawMessage.trim()
        );

        if (sentCount === 0) {
            res.status(502).json({
                message: "Unable to deliver emails via Gmail. Please verify GMAIL_USER and GMAIL_APP_PASSWORD.",
            });
            return;
        }

        const totalRecipients = validEmails.length;
        const failedCount = failedEmails.length;
        const failedSet = new Set(failedEmails.map((e) => e.toLowerCase()));
        const deliveredEmails = validEmails.filter((e) => !failedSet.has(e.toLowerCase()));

        const campaign = await NewsletterCampaign.create({
            subject: rawSubject.trim(),
            message: rawMessage.trim(),
            target: sendToAll ? "all" : "selected",
            recipients: deliveredEmails,
            failedRecipients: failedEmails,
            sentCount,
            failedCount,
            totalRecipients,
            sentBy: (req as AuthRequest).user?._id,
            sentAt: new Date(),
        });

        const summaryMessage =
            failedCount > 0
                ? `Newsletter sent to ${sentCount} of ${totalRecipients} subscribers (${failedCount} failed).`
                : `Newsletter sent successfully to ${sentCount} ${sentCount === 1 ? "subscriber" : "subscribers"}.`;

        res.json({
            message: summaryMessage,
            data: {
                sentCount,
                failedCount,
                totalRecipients,
                campaign,
            },
        });
    } catch (error: any) {
        console.error("Send newsletter campaign error:", error);
        res.status(500).json({
            message: error?.message || "Failed to send newsletter emails.",
        });
    }
};

// Admin: Get paginated history of sent newsletter campaigns
// GET /api/admin/newsletter/campaigns
export const getNewsletterCampaigns = async (req: Request, res: Response): Promise<void> => {
    try {
        const paginationParams = parsePagination(req.query as Record<string, unknown>, 5, 50, true);
        const total = await NewsletterCampaign.countDocuments({});
        const campaigns = await NewsletterCampaign.find({})
            .populate("sentBy", "name email")
            .sort({ sentAt: -1, _id: -1 })
            .skip(paginationParams.skip)
            .limit(paginationParams.limit)
            .lean();

        const pagination = buildPaginationMeta(
            paginationParams.page,
            paginationParams.limit,
            total,
            campaigns.length
        );

        res.json({
            data: {
                campaigns,
                pagination,
            },
        });
    } catch (error: any) {
        console.error("Get newsletter campaigns error:", error);
        res.status(500).json({ message: "Failed to load newsletter send history." });
    }
};
