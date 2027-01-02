import nodemailer, { Transporter } from "nodemailer";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

let transporter: Transporter | undefined;

const currentDir = path.dirname(fileURLToPath(import.meta.url));
const emailLogoPath = path.resolve(currentDir, "../assets/zestora-logo.png");
const EMAIL_LOGO_CID = "zestora-logo";

const getEmailLogoAttachment = () =>
    fs.existsSync(emailLogoPath)
        ? [
              {
                  filename: "zestora-logo.png",
                  path: emailLogoPath,
                  cid: EMAIL_LOGO_CID,
                  contentDisposition: "inline" as const,
              },
          ]
        : [];

const getEmailLogoHtml = (): string =>
    fs.existsSync(emailLogoPath)
        ? `<img src="cid:${EMAIL_LOGO_CID}" alt="Zestora" width="168" style="display:block;margin:0 auto 14px;height:auto;border:0;max-width:100%;" />`
        : `<p style="margin:0 0 8px;font-family:Georgia,serif;font-size:24px;color:#ffffff;letter-spacing:1px;">Zestora</p>`;

const getTransporter = (): { transporter: Transporter; sender: string } => {
    const sender = process.env.GMAIL_USER?.trim();
    const appPassword = process.env.GMAIL_APP_PASSWORD?.replace(/\s/g, "");

    if (!sender || !appPassword) {
        throw new Error("GMAIL_USER and GMAIL_APP_PASSWORD must be configured to send email.");
    }

    transporter ??= nodemailer.createTransport({
        service: "gmail",
        auth: { user: sender, pass: appPassword },
    });

    return { transporter, sender };
};

export const buildEmailVerificationOtpContent = (name: string, otp: string) => {
    const logoHtml = getEmailLogoHtml();
    const safeName = name.trim() || "Guest";
    const subject = `Verify your Zestora email — Code: ${otp}`;

    const text = [
        `Welcome to Zestora, ${safeName}!`,
        `Your email verification code is: ${otp}`,
        "Enter this 6-digit code on the verification page to activate your account and sign in automatically.",
        "This code expires in 10 minutes and can be used only once.",
        "If you did not create a Zestora account, you can safely ignore this email.",
    ].join("\n\n");

    const html = `
      <div style="font-family:Georgia,'Times New Roman',serif;background:#faf8f5;padding:32px 16px;">
        <div style="max-width:580px;margin:0 auto;background:#ffffff;border:1px solid #e7e2d9;border-radius:16px;overflow:hidden;">
          <div style="background:#1c1917;padding:28px 32px;text-align:center;">
            ${logoHtml}
            <p style="margin:0 0 6px;font-family:Arial,sans-serif;font-size:11px;letter-spacing:3px;text-transform:uppercase;color:#d6b88d;">
              Account Verification
            </p>
            <h1 style="margin:0;font-size:24px;font-weight:400;color:#ffffff;">
              Verify Your Email Address
            </h1>
          </div>
          <div style="padding:32px;font-family:Arial,sans-serif;">
            <p style="margin:0 0 16px;line-height:1.7;color:#333333;font-size:15px;">
              Welcome to Zestora, <strong>${escapeHtml(safeName)}</strong>! Enter the 6-digit code below to activate your account and sign in automatically:
            </p>
            <div style="text-align:center;margin:24px 0;">
              <span style="display:inline-block;padding:14px 28px;background:#faf8f5;border:1px solid #d6b88d;border-radius:12px;font-family:Consolas,Monaco,monospace;font-size:30px;font-weight:700;letter-spacing:10px;color:#1c1917;">
                ${escapeHtml(otp)}
              </span>
            </div>
            <p style="margin:0 0 10px;line-height:1.6;color:#57534e;font-size:13px;text-align:center;">
              This code expires in <strong>10 minutes</strong> and can be used only once.
            </p>
            <p style="margin:0;line-height:1.6;color:#78716c;font-size:12px;text-align:center;">
              If you did not create a Zestora account, you can safely ignore this email.
            </p>
            <div style="margin-top:24px;padding-top:20px;border-top:1px solid #ece7df;font-size:12px;color:#78716c;">
              Warm regards,<br/>
              <strong style="color:#1c1917;">The Zestora Concierge Team</strong>
            </div>
          </div>
        </div>
      </div>
    `;

    return { subject, text, html };
};

export const sendEmailVerificationOtpEmail = async (
    recipient: string,
    name: string,
    otp: string,
): Promise<void> => {
    const { transporter: mailTransporter, sender } = getTransporter();
    const { subject, text, html } = buildEmailVerificationOtpContent(name, otp);
    const attachments = getEmailLogoAttachment();

    await mailTransporter.sendMail({
        from: `"Zestora" <${sender}>`,
        to: recipient,
        subject,
        attachments,
        text,
        html,
    });
};

export interface RestaurantApprovedEmailDetails {
    recipient: string;
    ownerName: string;
    restaurantName: string;
    cuisine?: string;
    location?: string;
    dashboardUrl: string;
    liveUrl: string;
}

export const buildRestaurantApprovedEmailContent = (
    details: RestaurantApprovedEmailDetails,
) => {
    const logoHtml = getEmailLogoHtml();
    const safeOwnerName = details.ownerName.trim() || "Partner";
    const subject = `Approved! ${details.restaurantName} is now live on Zestora`;

    const text = [
        `Congratulations, ${safeOwnerName}!`,
        `Your restaurant "${details.restaurantName}" has been approved by the Zestora team and is now live for diners to discover and reserve tables.`,
        details.cuisine ? `Cuisine: ${details.cuisine}` : "",
        details.location ? `Location: ${details.location}` : "",
        `Open Owner Dashboard: ${details.dashboardUrl}`,
        `View Live Restaurant Page: ${details.liveUrl}`,
        "From your Owner Dashboard, you can manage incoming reservations, update seat capacity and time slots, and respond to guest reviews.",
        "Warm regards,\nThe Zestora Concierge Team",
    ]
        .filter(Boolean)
        .join("\n\n");

    const html = `
      <div style="font-family:Georgia,'Times New Roman',serif;background:#faf8f5;padding:32px 16px;">
        <div style="max-width:580px;margin:0 auto;background:#ffffff;border:1px solid #e7e2d9;border-radius:16px;overflow:hidden;">
          <div style="background:#1c1917;padding:28px 32px;text-align:center;">
            ${logoHtml}
            <p style="margin:0 0 6px;font-family:Arial,sans-serif;font-size:11px;letter-spacing:3px;text-transform:uppercase;color:#d6b88d;">
              Partner Approval
            </p>
            <h1 style="margin:0;font-size:24px;font-weight:400;color:#ffffff;">
              Your Restaurant Is Now Live!
            </h1>
          </div>
          <div style="padding:32px;font-family:Arial,sans-serif;">
            <p style="margin:0 0 16px;line-height:1.7;color:#333333;font-size:15px;">
              Congratulations, <strong>${escapeHtml(safeOwnerName)}</strong>! Your restaurant profile has been reviewed and approved by the Zestora team. Diners can now discover your venue and reserve tables right away.
            </p>
            <div style="margin:20px 0 24px;padding:18px 20px;background:#faf8f5;border:1px solid #ece7df;border-radius:12px;">
              <p style="margin:0 0 6px;font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#8c6a3f;font-weight:700;">
                Approved Venue
              </p>
              <p style="margin:0 0 8px;font-family:Georgia,serif;font-size:20px;color:#1c1917;">
                ${escapeHtml(details.restaurantName)}
              </p>
              ${details.cuisine || details.location ? `<p style="margin:0 0 10px;font-size:13px;color:#57534e;">${escapeHtml([details.cuisine, details.location].filter(Boolean).join(" • "))}</p>` : ""}
              <span style="display:inline-block;padding:4px 10px;border-radius:999px;background:#ecfdf5;border:1px solid #a7f3d0;color:#065f46;font-size:11px;font-weight:700;letter-spacing:1px;text-transform:uppercase;">
                ● Live &amp; Accepting Reservations
              </span>
            </div>
            <div style="text-align:center;margin:24px 0 16px;">
              <a href="${escapeHtml(details.dashboardUrl)}" style="display:inline-block;padding:13px 28px;background:#1c1917;color:#ffffff;text-decoration:none;border-radius:10px;font-size:13px;font-weight:700;letter-spacing:1.2px;text-transform:uppercase;">
                Open Owner Dashboard
              </a>
            </div>
            <p style="margin:0 0 18px;text-align:center;font-size:13px;">
              <a href="${escapeHtml(details.liveUrl)}" style="color:#8c6a3f;font-weight:600;text-decoration:underline;">
                View your live restaurant page &rarr;
              </a>
            </p>
            <p style="margin:0;line-height:1.6;color:#57534e;font-size:13px;">
              From your Owner Dashboard, you can manage live reservations, adjust seat capacity and dining slots, and track verified guest reviews.
            </p>
            <div style="margin-top:24px;padding-top:20px;border-top:1px solid #ece7df;font-size:12px;color:#78716c;">
              Warm regards,<br/>
              <strong style="color:#1c1917;">The Zestora Concierge Team</strong>
            </div>
          </div>
        </div>
      </div>
    `;

    return { subject, text, html };
};

export const sendRestaurantApprovedEmail = async (
    details: RestaurantApprovedEmailDetails,
): Promise<void> => {
    const { transporter: mailTransporter, sender } = getTransporter();
    const { subject, text, html } = buildRestaurantApprovedEmailContent(details);
    const attachments = getEmailLogoAttachment();

    await mailTransporter.sendMail({
        from: `"Zestora" <${sender}>`,
        to: details.recipient,
        subject,
        attachments,
        text,
        html,
    });
};

export interface RestaurantRejectedEmailDetails {
    recipient: string;
    ownerName: string;
    restaurantName: string;
    cuisine?: string;
    location?: string;
    dashboardUrl: string;
}

export const buildRestaurantRejectedEmailContent = (
    details: RestaurantRejectedEmailDetails,
) => {
    const logoHtml = getEmailLogoHtml();
    const safeOwnerName = details.ownerName.trim() || "Partner";
    const subject = `Update required: ${details.restaurantName} listing on Zestora`;

    const text = [
        `Hello ${safeOwnerName},`,
        `Thank you for submitting "${details.restaurantName}" to Zestora. After reviewing your restaurant profile, our team could not approve the listing at this time.`,
        details.cuisine ? `Cuisine: ${details.cuisine}` : "",
        details.location ? `Location: ${details.location}` : "",
        "Please review your venue details, photos, opening hours, and available seating slots in your Owner Dashboard and update your profile for reconsideration.",
        `Open Owner Dashboard: ${details.dashboardUrl}`,
        "Warm regards,\nThe Zestora Concierge Team",
    ]
        .filter(Boolean)
        .join("\n\n");

    const html = `
      <div style="font-family:Georgia,'Times New Roman',serif;background:#faf8f5;padding:32px 16px;">
        <div style="max-width:580px;margin:0 auto;background:#ffffff;border:1px solid #e7e2d9;border-radius:16px;overflow:hidden;">
          <div style="background:#1c1917;padding:28px 32px;text-align:center;">
            ${logoHtml}
            <p style="margin:0 0 6px;font-family:Arial,sans-serif;font-size:11px;letter-spacing:3px;text-transform:uppercase;color:#d6b88d;">
              Listing Review Update
            </p>
            <h1 style="margin:0;font-size:24px;font-weight:400;color:#ffffff;">
              Action Needed on Your Listing
            </h1>
          </div>
          <div style="padding:32px;font-family:Arial,sans-serif;">
            <p style="margin:0 0 16px;line-height:1.7;color:#333333;font-size:15px;">
              Hello <strong>${escapeHtml(safeOwnerName)}</strong>, thank you for submitting your restaurant to Zestora. After reviewing your profile, our team was unable to approve the listing in its current form.
            </p>
            <div style="margin:20px 0 24px;padding:18px 20px;background:#faf8f5;border:1px solid #ece7df;border-radius:12px;">
              <p style="margin:0 0 6px;font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#8c6a3f;font-weight:700;">
                Reviewed Venue
              </p>
              <p style="margin:0 0 8px;font-family:Georgia,serif;font-size:20px;color:#1c1917;">
                ${escapeHtml(details.restaurantName)}
              </p>
              ${details.cuisine || details.location ? `<p style="margin:0 0 10px;font-size:13px;color:#57534e;">${escapeHtml([details.cuisine, details.location].filter(Boolean).join(" • "))}</p>` : ""}
              <span style="display:inline-block;padding:4px 10px;border-radius:999px;background:#fef2f2;border:1px solid #fecaca;color:#991b1b;font-size:11px;font-weight:700;letter-spacing:1px;text-transform:uppercase;">
                ● Not Approved — Updates Needed
              </span>
            </div>
            <p style="margin:0 0 20px;line-height:1.6;color:#57534e;font-size:13px;">
              Please check that your description, address, cover imagery, seating capacity, and dining time slots are complete and accurate, then save your updates from your Owner Dashboard.
            </p>
            <div style="text-align:center;margin:24px 0 16px;">
              <a href="${escapeHtml(details.dashboardUrl)}" style="display:inline-block;padding:13px 28px;background:#1c1917;color:#ffffff;text-decoration:none;border-radius:10px;font-size:13px;font-weight:700;letter-spacing:1.2px;text-transform:uppercase;">
                Review in Owner Dashboard
              </a>
            </div>
            <div style="margin-top:24px;padding-top:20px;border-top:1px solid #ece7df;font-size:12px;color:#78716c;">
              Warm regards,<br/>
              <strong style="color:#1c1917;">The Zestora Concierge Team</strong>
            </div>
          </div>
        </div>
      </div>
    `;

    return { subject, text, html };
};

export const sendRestaurantRejectedEmail = async (
    details: RestaurantRejectedEmailDetails,
): Promise<void> => {
    const { transporter: mailTransporter, sender } = getTransporter();
    const { subject, text, html } = buildRestaurantRejectedEmailContent(details);
    const attachments = getEmailLogoAttachment();

    await mailTransporter.sendMail({
        from: `"Zestora" <${sender}>`,
        to: details.recipient,
        subject,
        attachments,
        text,
        html,
    });
};

export const sendPasswordResetOtpEmail = async (recipient: string, otp: string): Promise<void> => {
    const { transporter: mailTransporter, sender } = getTransporter();

    await mailTransporter.sendMail({
        from: `"Zestora" <${sender}>`,
        to: recipient,
        subject: "Your Zestora password reset code",
        text: [
            "We received a request to reset your Zestora password.",
            `Your verification code is ${otp}.`,
            "This code expires in 10 minutes and can be used only once.",
            "If you did not request this code, you can ignore this email.",
        ].join("\n\n"),
        html: `
          <div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;color:#222">
            <h1 style="font-size:24px">Your Zestora verification code</h1>
            <p>Enter this code in the password reset screen:</p>
            <p>
              <strong style="display:inline-block;padding:12px 20px;background:#f3f4f6;border-radius:6px;font-size:28px;letter-spacing:8px">
                ${otp}
              </strong>
            </p>
            <p>This code expires in 10 minutes and can be used only once.</p>
            <p>If you did not request this code, you can safely ignore this email.</p>
          </div>
        `,
    });
};

const escapeHtml = (value: string): string =>
    value
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");

const formatMessageHtml = (message: string): string =>
    message
        .trim()
        .split(/\n{2,}/)
        .map(
            (paragraph) =>
                `<p style="margin:0 0 16px;line-height:1.7;color:#333333;font-size:15px;">${escapeHtml(paragraph).replace(/\n/g, "<br/>")}</p>`
        )
        .join("");

export const sendNewsletterWelcomeEmail = async (recipient: string): Promise<void> => {
    const { transporter: mailTransporter, sender } = getTransporter();
    const logoHtml = getEmailLogoHtml();
    const attachments = getEmailLogoAttachment();

    await mailTransporter.sendMail({
        from: `"Zestora Culinary Inner Circle" <${sender}>`,
        to: recipient,
        subject: "Welcome to the Zestora Culinary Inner Circle",
        attachments,
        text: [
            "Welcome to the Zestora Culinary Inner Circle!",
            "Thank you for subscribing. You'll now receive first access to newly curated restaurants, seasonal tasting menus, and exclusive dining highlights.",
            "Warm regards,\nThe Zestora Concierge Team",
        ].join("\n\n"),
        html: `
          <div style="font-family:Georgia,'Times New Roman',serif;background:#faf8f5;padding:32px 16px;">
            <div style="max-width:580px;margin:0 auto;background:#ffffff;border:1px solid #e7e2d9;border-radius:16px;overflow:hidden;">
              <div style="background:#1c1917;padding:28px 32px;text-align:center;">
                ${logoHtml}
                <p style="margin:0 0 6px;font-family:Arial,sans-serif;font-size:11px;letter-spacing:3px;text-transform:uppercase;color:#d6b88d;">
                  Culinary Inner Circle
                </p>
                <h1 style="margin:0;font-size:24px;font-weight:400;color:#ffffff;">
                  Welcome to Zestora
                </h1>
              </div>
              <div style="padding:32px;font-family:Arial,sans-serif;">
                <p style="margin:0 0 16px;line-height:1.7;color:#333333;font-size:15px;">
                  Thank you for joining Zestora's private dining newsletter.
                </p>
                <p style="margin:0 0 20px;line-height:1.7;color:#555555;font-size:15px;">
                  You're now on our priority list for curated restaurant openings, seasonal tasting menus, chef collaborations, and handpicked dining recommendations.
                </p>
                <div style="margin-top:24px;padding-top:20px;border-top:1px solid #ece7df;font-size:12px;color:#78716c;">
                  Warm regards,<br/>
                  <strong style="color:#1c1917;">The Zestora Team</strong>
                </div>
              </div>
            </div>
          </div>
        `,
    });
};

export interface BroadcastEmailResult {
    sentCount: number;
    failedEmails: string[];
}

export const sendNewsletterBroadcastEmail = async (
    recipients: string[],
    subject: string,
    message: string
): Promise<BroadcastEmailResult> => {
    const { transporter: mailTransporter, sender } = getTransporter();
    const uniqueRecipients = Array.from(new Set(recipients.map((e) => e.trim().toLowerCase()).filter(Boolean)));
    const safeSubject = subject.trim();
    const bodyHtml = formatMessageHtml(message);
    const logoHtml = getEmailLogoHtml();
    const attachments = getEmailLogoAttachment();

    const html = `
      <div style="font-family:Georgia,'Times New Roman',serif;background:#faf8f5;padding:32px 16px;">
        <div style="max-width:600px;margin:0 auto;background:#ffffff;border:1px solid #e7e2d9;border-radius:16px;overflow:hidden;">
          <div style="background:#1c1917;padding:28px 32px;text-align:center;">
            ${logoHtml}
            <p style="margin:0 0 6px;font-family:Arial,sans-serif;font-size:11px;letter-spacing:3px;text-transform:uppercase;color:#d6b88d;">
              Culinary Inner Circle
            </p>
            <h1 style="margin:0;font-size:24px;font-weight:400;color:#ffffff;">
              ${escapeHtml(safeSubject)}
            </h1>
          </div>
          <div style="padding:32px;font-family:Arial,sans-serif;">
            ${bodyHtml}
            <div style="margin-top:28px;padding-top:20px;border-top:1px solid #ece7df;font-size:12px;color:#78716c;">
              You are receiving this email because you subscribed to the Zestora Culinary Inner Circle.<br/>
              <strong style="color:#1c1917;">Zestora Dining Concierge</strong>
            </div>
          </div>
        </div>
      </div>
    `;

    const batchSize = 25;
    let sentCount = 0;
    const failedEmails: string[] = [];

    for (let i = 0; i < uniqueRecipients.length; i += batchSize) {
        const batch = uniqueRecipients.slice(i, i + batchSize);
        try {
            await mailTransporter.sendMail({
                from: `"Zestora Culinary Inner Circle" <${sender}>`,
                to: sender,
                bcc: batch,
                subject: safeSubject,
                attachments,
                text: `${message.trim()}\n\n--\nZestora • Culinary Inner Circle`,
                html,
            });
            sentCount += batch.length;
        } catch (error) {
            console.error("Failed to send newsletter batch:", error);
            failedEmails.push(...batch);
        }
    }

    return { sentCount, failedEmails };
};

export interface BookingConfirmationEmailParams {
    recipient: string;
    guestName: string;
    bookingId: string;
    restaurantName: string;
    restaurantLocation?: string;
    restaurantAddress?: string;
    date: Date | string;
    time: string;
    guests: number;
    occasion?: string;
    specialRequests?: string;
}

const formatBookingEmailDate = (dateValue: Date | string): string => {
    const parsed = new Date(dateValue);
    if (Number.isNaN(parsed.getTime())) return String(dateValue);
    return parsed.toLocaleDateString("en-US", {
        weekday: "long",
        month: "long",
        day: "numeric",
        year: "numeric",
        timeZone: "UTC",
    });
};

export const buildBookingConfirmationEmailContent = (params: BookingConfirmationEmailParams) => {
    const formattedDate = formatBookingEmailDate(params.date);
    const guestLabel = `${params.guests} ${params.guests === 1 ? "Guest" : "Guests"}`;
    const locationText = params.restaurantAddress || params.restaurantLocation || "";
    const logoHtml = getEmailLogoHtml();
    const subject = `Reservation Confirmed at ${params.restaurantName} (${params.bookingId})`;

    const textLines = [
        `Dear ${params.guestName},`,
        `Your reservation at ${params.restaurantName} is confirmed!`,
        `Reference Code: ${params.bookingId}`,
        `Date: ${formattedDate}`,
        `Time: ${params.time}`,
        `Party Size: ${guestLabel}`,
        ...(locationText ? [`Location: ${locationText}`] : []),
        ...(params.occasion ? [`Occasion: ${params.occasion}`] : []),
        ...(params.specialRequests ? [`Special Requests: ${params.specialRequests}`] : []),
        "Warm regards,\nThe Zestora Concierge Team",
    ];

    const detailRows = [
        { label: "Reference Code", value: params.bookingId, accent: true },
        { label: "Restaurant", value: params.restaurantName },
        ...(locationText ? [{ label: "Location", value: locationText }] : []),
        { label: "Date", value: formattedDate },
        { label: "Time", value: params.time },
        { label: "Party Size", value: guestLabel },
        ...(params.occasion ? [{ label: "Occasion", value: params.occasion }] : []),
        ...(params.specialRequests ? [{ label: "Special Requests", value: params.specialRequests }] : []),
    ]
        .map(
            (row) => `
              <tr>
                <td style="padding:10px 0;border-bottom:1px solid #ece7df;font-size:12px;text-transform:uppercase;letter-spacing:1.2px;color:#78716c;width:38%;vertical-align:top;">
                  ${escapeHtml(row.label)}
                </td>
                <td style="padding:10px 0;border-bottom:1px solid #ece7df;font-size:14px;font-weight:${row.accent ? "700" : "500"};color:${row.accent ? "#775a19" : "#1c1917"};text-align:right;vertical-align:top;">
                  ${escapeHtml(row.value)}
                </td>
              </tr>`
        )
        .join("");

    const html = `
      <div style="font-family:Georgia,'Times New Roman',serif;background:#faf8f5;padding:32px 16px;">
        <div style="max-width:600px;margin:0 auto;background:#ffffff;border:1px solid #e7e2d9;border-radius:16px;overflow:hidden;">
          <div style="background:#1c1917;padding:28px 32px;text-align:center;">
            ${logoHtml}
            <p style="margin:0 0 6px;font-family:Arial,sans-serif;font-size:11px;letter-spacing:3px;text-transform:uppercase;color:#d6b88d;">
              Reservation Confirmed
            </p>
            <h1 style="margin:0;font-size:24px;font-weight:400;color:#ffffff;">
              ${escapeHtml(params.restaurantName)}
            </h1>
          </div>
          <div style="padding:32px;font-family:Arial,sans-serif;">
            <p style="margin:0 0 18px;line-height:1.7;color:#333333;font-size:15px;">
              Dear ${escapeHtml(params.guestName)}, your table has been reserved. We look forward to welcoming you.
            </p>
            <div style="background:#faf8f5;border:1px solid #ece7df;border-radius:12px;padding:16px 20px;margin:20px 0;">
              <table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="border-collapse:collapse;">
                ${detailRows}
              </table>
            </div>
            <div style="margin-top:24px;padding-top:20px;border-top:1px solid #ece7df;font-size:12px;color:#78716c;">
              Warm regards,<br/>
              <strong style="color:#1c1917;">The Zestora Concierge Team</strong>
            </div>
          </div>
        </div>
      </div>
    `;

    return {
        subject,
        text: textLines.join("\n\n"),
        html,
    };
};

export const sendBookingConfirmationEmail = async (
    params: BookingConfirmationEmailParams,
): Promise<void> => {
    const { transporter: mailTransporter, sender } = getTransporter();
    const { subject, text, html } = buildBookingConfirmationEmailContent(params);
    const attachments = getEmailLogoAttachment();

    await mailTransporter.sendMail({
        from: `"Zestora Reservations" <${sender}>`,
        to: params.recipient,
        subject,
        attachments,
        text,
        html,
    });
};

export interface BookingStatusEmailParams {
    recipient: string;
    guestName: string;
    bookingId: string;
    restaurantName: string;
    restaurantSlug?: string;
    date: Date | string;
    time: string;
    guests: number;
    cancelledBy?: "guest" | "restaurant";
}

export const buildBookingCancelledEmailContent = (params: BookingStatusEmailParams) => {
    const formattedDate = formatBookingEmailDate(params.date);
    const guestLabel = `${params.guests} ${params.guests === 1 ? "Guest" : "Guests"}`;
    const logoHtml = getEmailLogoHtml();
    const subject = `Reservation Cancelled at ${params.restaurantName} (${params.bookingId})`;
    const reasonLine =
        params.cancelledBy === "restaurant"
            ? `Your reservation at ${params.restaurantName} has been cancelled by the restaurant.`
            : `Your reservation at ${params.restaurantName} has been cancelled as requested.`;

    const text = [
        `Dear ${params.guestName},`,
        reasonLine,
        `Reference Code: ${params.bookingId}`,
        `Date: ${formattedDate} at ${params.time}`,
        `Party Size: ${guestLabel}`,
        "We hope to welcome you back soon on Zestora.",
        "Warm regards,\nThe Zestora Concierge Team",
    ].join("\n\n");

    const html = `
      <div style="font-family:Georgia,'Times New Roman',serif;background:#faf8f5;padding:32px 16px;">
        <div style="max-width:600px;margin:0 auto;background:#ffffff;border:1px solid #e7e2d9;border-radius:16px;overflow:hidden;">
          <div style="background:#1c1917;padding:28px 32px;text-align:center;">
            ${logoHtml}
            <p style="margin:0 0 6px;font-family:Arial,sans-serif;font-size:11px;letter-spacing:3px;text-transform:uppercase;color:#f87171;">
              Reservation Cancelled
            </p>
            <h1 style="margin:0;font-size:24px;font-weight:400;color:#ffffff;">
              ${escapeHtml(params.restaurantName)}
            </h1>
          </div>
          <div style="padding:32px;font-family:Arial,sans-serif;">
            <p style="margin:0 0 18px;line-height:1.7;color:#333333;font-size:15px;">
              Dear ${escapeHtml(params.guestName)}, ${escapeHtml(reasonLine)}
            </p>
            <div style="background:#faf8f5;border:1px solid #ece7df;border-radius:12px;padding:16px 20px;margin:20px 0;font-size:14px;color:#1c1917;">
              <p style="margin:0 0 8px;"><strong>Reference Code:</strong> <span style="color:#775a19;">${escapeHtml(params.bookingId)}</span></p>
              <p style="margin:0 0 8px;"><strong>Date &amp; Time:</strong> ${escapeHtml(formattedDate)} at ${escapeHtml(params.time)}</p>
              <p style="margin:0;"><strong>Party Size:</strong> ${escapeHtml(guestLabel)}</p>
            </div>
            <p style="margin:18px 0 0;line-height:1.6;color:#78716c;font-size:13px;">
              Your reserved seats have been released. Whenever you're ready, we'd love to help you book your next table.
            </p>
            <div style="margin-top:24px;padding-top:20px;border-top:1px solid #ece7df;font-size:12px;color:#78716c;">
              Warm regards,<br/>
              <strong style="color:#1c1917;">The Zestora Concierge Team</strong>
            </div>
          </div>
        </div>
      </div>
    `;

    return { subject, text, html };
};

export const sendBookingCancelledEmail = async (
    params: BookingStatusEmailParams,
): Promise<void> => {
    const { transporter: mailTransporter, sender } = getTransporter();
    const { subject, text, html } = buildBookingCancelledEmailContent(params);
    const attachments = getEmailLogoAttachment();

    await mailTransporter.sendMail({
        from: `"Zestora Reservations" <${sender}>`,
        to: params.recipient,
        subject,
        attachments,
        text,
        html,
    });
};

export const buildBookingCompletedReviewEmailContent = (
    params: BookingStatusEmailParams & { reviewUrl?: string },
) => {
    const formattedDate = formatBookingEmailDate(params.date);
    const logoHtml = getEmailLogoHtml();
    const subject = `How was your visit to ${params.restaurantName}? Share a Verified Diner Review`;
    const reviewUrl = params.reviewUrl || "";

    const text = [
        `Dear ${params.guestName},`,
        `Thank you for dining at ${params.restaurantName} on ${formattedDate} at ${params.time}.`,
        "Your visit is now marked as completed, unlocking your Verified Diner review badge on Zestora.",
        ...(reviewUrl ? [`Share your experience here: ${reviewUrl}`] : []),
        "Warm regards,\nThe Zestora Concierge Team",
    ].join("\n\n");

    const ctaHtml = reviewUrl
        ? `<div style="text-align:center;margin:26px 0 8px;">
             <a href="${escapeHtml(reviewUrl)}" style="display:inline-block;background:#1c1917;color:#ffffff;text-decoration:none;font-size:12px;font-weight:700;letter-spacing:1.6px;text-transform:uppercase;padding:13px 26px;border-radius:10px;">
               Leave a Verified Review
             </a>
           </div>`
        : "";

    const html = `
      <div style="font-family:Georgia,'Times New Roman',serif;background:#faf8f5;padding:32px 16px;">
        <div style="max-width:600px;margin:0 auto;background:#ffffff;border:1px solid #e7e2d9;border-radius:16px;overflow:hidden;">
          <div style="background:#1c1917;padding:28px 32px;text-align:center;">
            ${logoHtml}
            <p style="margin:0 0 6px;font-family:Arial,sans-serif;font-size:11px;letter-spacing:3px;text-transform:uppercase;color:#d6b88d;">
              Verified Diner Invitation
            </p>
            <h1 style="margin:0;font-size:24px;font-weight:400;color:#ffffff;">
              Thank You for Dining at ${escapeHtml(params.restaurantName)}
            </h1>
          </div>
          <div style="padding:32px;font-family:Arial,sans-serif;">
            <p style="margin:0 0 16px;line-height:1.7;color:#333333;font-size:15px;">
              Dear ${escapeHtml(params.guestName)}, we hope you had a memorable experience on ${escapeHtml(formattedDate)} at ${escapeHtml(params.time)}.
            </p>
            <p style="margin:0 0 18px;line-height:1.7;color:#555555;font-size:14px;">
              Your reservation (<strong style="color:#775a19;">${escapeHtml(params.bookingId)}</strong>) is now complete — you can now share a <strong>Verified Diner</strong> review to help fellow guests discover great tables.
            </p>
            ${ctaHtml}
            <div style="margin-top:24px;padding-top:20px;border-top:1px solid #ece7df;font-size:12px;color:#78716c;">
              Warm regards,<br/>
              <strong style="color:#1c1917;">The Zestora Concierge Team</strong>
            </div>
          </div>
        </div>
      </div>
    `;

    return { subject, text, html };
};

export const sendBookingCompletedReviewEmail = async (
    params: BookingStatusEmailParams & { reviewUrl?: string },
): Promise<void> => {
    const { transporter: mailTransporter, sender } = getTransporter();
    const { subject, text, html } = buildBookingCompletedReviewEmailContent(params);
    const attachments = getEmailLogoAttachment();

    await mailTransporter.sendMail({
        from: `"Zestora Concierge" <${sender}>`,
        to: params.recipient,
        subject,
        attachments,
        text,
        html,
    });
};
