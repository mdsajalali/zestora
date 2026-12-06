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
