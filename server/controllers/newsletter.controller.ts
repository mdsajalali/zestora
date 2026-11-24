import { Request, Response } from "express";
import { Subscriber } from "../models/subscriber.model.js";
import { AuthRequest } from "../middlewares/auth.middleware.js";
import { Resend } from "resend";

export const subscribeNewsletter = async (req: Request, res: Response): Promise<void> => {
    try {
        const email = String(req.body.email ?? "").trim().toLowerCase();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            res.status(400).json({ message: "Please enter a valid email address" });
            return;
        }

        const existing = await Subscriber.findOne({ email });
        if (existing) {
            if (!existing.active) {
                existing.active = true;
                existing.subscribedAt = new Date();
                await existing.save();
            }
            res.status(200).json({
                message: "You are already part of the Culinary Inner Circle",
                alreadySubscribed: true,
            });
            return;
        }

        await Subscriber.create({ email });
        res.status(201).json({
            message: "Welcome to the Culinary Inner Circle",
            alreadySubscribed: false,
        });
    } catch (error: any) {
        if (error?.code === 11000) {
            res.status(200).json({
                message: "You are already part of the Culinary Inner Circle",
                alreadySubscribed: true,
            });
            return;
        }
        res.status(400).json({ message: error.message });
    }
};

export const getSubscribers = async (
    req: AuthRequest,
    res: Response,
): Promise<void> => {
    try {
        const subscribers = await Subscriber.find({}).sort({ subscribedAt: -1 });
        res.json(subscribers);
    } catch (error: any) {
        res.status(400).json({ message: error.message });
    }
};

export const unsubscribeSubscriber = async (
    req: AuthRequest,
    res: Response,
): Promise<void> => {
    try {
        const subscriber = await Subscriber.findById(req.params.id);
        if (!subscriber) {
            res.status(404).json({ message: "Subscriber not found" });
            return;
        }
        subscriber.active = false;
        await subscriber.save();
        res.json({ message: "Subscriber unsubscribed" });
    } catch (error: any) {
        res.status(400).json({ message: error.message });
    }
};

export const unsubscribeByToken = async (
    req: Request,
    res: Response,
): Promise<void> => {
    try {
        const subscriber = await Subscriber.findOne({
            unsubscribeToken: req.params.token,
        }).select("+unsubscribeToken");
        if (!subscriber) {
            res.status(404).json({ message: "Unsubscribe link is invalid or has expired" });
            return;
        }
        subscriber.active = false;
        await subscriber.save();
        res.json({ message: "You have been unsubscribed from Zestora dining updates" });
    } catch (error: any) {
        res.status(400).json({ message: error.message });
    }
};

const escapeHtml = (value: string): string =>
    value.replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");

export const sendNewsletterCampaign = async (
    req: AuthRequest,
    res: Response,
): Promise<void> => {
    try {
        const subject = String(req.body.subject ?? "").trim();
        const title = String(req.body.title ?? "").trim();
        const message = String(req.body.message ?? "").trim();
        if (subject.length < 3 || title.length < 2 || message.length < 10) {
            res.status(400).json({
                message: "Subject, offer title, and offer message are required",
            });
            return;
        }

        const apiKey = process.env.RESEND_API_KEY;
        if (!apiKey) {
            res.status(503).json({
                message: "Email provider is not configured. Set RESEND_API_KEY on the server.",
            });
            return;
        }

        const subscribers = await Subscriber.find({ active: true }).select("email unsubscribeToken");
        if (!subscribers.length) {
            res.status(400).json({ message: "There are no active subscribers" });
            return;
        }

        const resend = new Resend(apiKey);
        const from = process.env.EMAIL_FROM || "Zestora <onboarding@resend.dev>";
        const clientUrl = (process.env.CLIENT_URL || "http://localhost:4200").replace(/\/$/, "");
        const html = `
            <div style="margin:0;padding:32px;background:#f6f5f2;font-family:Arial,sans-serif;color:#1a1c1c;">
              <div style="max-width:620px;margin:auto;background:#ffffff;border:1px solid #e3e1dc;border-radius:16px;overflow:hidden;">
                <div style="padding:28px 32px;border-bottom:1px solid #eeeae3;">
                  <h1 style="margin:0;font-family:Georgia,serif;font-size:28px;">Zestora</h1>
                </div>
                <div style="padding:32px;">
                  <p style="margin:0 0 10px;font-size:12px;text-transform:uppercase;letter-spacing:2px;color:#775a19;">Culinary Offer</p>
                  <h2 style="margin:0 0 16px;font-family:Georgia,serif;font-size:32px;">${escapeHtml(title)}</h2>
                  <p style="margin:0;color:#555;line-height:1.8;">${escapeHtml(message).replace(/\n/g, "<br />")}</p>
                  <a href="${process.env.CLIENT_URL || "http://localhost:4200"}/restaurants" style="display:inline-block;margin-top:24px;padding:13px 22px;border-radius:8px;background:#111;color:#fff;text-decoration:none;font-size:12px;font-weight:bold;text-transform:uppercase;letter-spacing:1px;">Explore Restaurants</a>
                  <p style="margin:28px 0 0;padding-top:18px;border-top:1px solid #eee;color:#777;font-size:12px;">
                    <a href="${escapeHtml(clientUrl)}/newsletter/unsubscribe/{{unsubscribeToken}}" style="color:#775a19;">Unsubscribe</a>
                  </p>
                </div>
              </div>
            </div>
        `;

        let sent = 0;
        let failed = 0;
        const providerErrors: { email: string; message: string }[] = [];
        for (const subscriber of subscribers) {
            const subscriberHtml = html.replace(
                "{{unsubscribeToken}}",
                encodeURIComponent(subscriber.unsubscribeToken),
            );
            const result = await resend.emails.send({
                from,
                to: subscriber.email,
                subject,
                html: subscriberHtml,
            });
            if (result.error) {
                failed += 1;
                providerErrors.push({
                    email: subscriber.email,
                    message: result.error.message || "Email provider rejected the recipient",
                });
                console.error("Resend delivery rejected:", {
                    email: subscriber.email,
                    message: result.error.message,
                    statusCode: result.error.statusCode,
                });
            }
            else sent += 1;
        }

        res.json({
            message: `Offer campaign completed. ${sent} sent, ${failed} failed.`,
            sent,
            failed,
            providerErrors,
        });
    } catch (error: any) {
        res.status(400).json({ message: error.message });
    }
};
