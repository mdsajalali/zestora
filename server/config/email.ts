import nodemailer, { Transporter } from "nodemailer";

let transporter: Transporter | undefined;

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

    await mailTransporter.sendMail({
        from: `"Zestora Culinary Inner Circle" <${sender}>`,
        to: recipient,
        subject: "Welcome to the Zestora Culinary Inner Circle",
        text: [
            "Welcome to the Zestora Culinary Inner Circle!",
            "Thank you for subscribing. You'll now receive first access to newly curated restaurants, seasonal tasting menus, and exclusive dining highlights.",
            "Warm regards,\nThe Zestora Concierge Team",
        ].join("\n\n"),
        html: `
          <div style="font-family:Georgia,'Times New Roman',serif;background:#faf8f5;padding:32px 16px;">
            <div style="max-width:580px;margin:0 auto;background:#ffffff;border:1px solid #e7e2d9;border-radius:16px;overflow:hidden;">
              <div style="background:#1c1917;padding:28px 32px;text-align:center;">
                <p style="margin:0 0 6px;font-family:Arial,sans-serif;font-size:11px;letter-spacing:3px;text-transform:uppercase;color:#d6b88d;">
                  Zestora Concierge
                </p>
                <h1 style="margin:0;font-size:26px;font-weight:400;color:#ffffff;">
                  Welcome to the Culinary Inner Circle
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

    const html = `
      <div style="font-family:Georgia,'Times New Roman',serif;background:#faf8f5;padding:32px 16px;">
        <div style="max-width:600px;margin:0 auto;background:#ffffff;border:1px solid #e7e2d9;border-radius:16px;overflow:hidden;">
          <div style="background:#1c1917;padding:28px 32px;text-align:center;">
            <p style="margin:0 0 6px;font-family:Arial,sans-serif;font-size:11px;letter-spacing:3px;text-transform:uppercase;color:#d6b88d;">
              Zestora • Culinary Inner Circle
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
