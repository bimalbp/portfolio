import "server-only";
import { SESv2Client, SendEmailCommand } from "@aws-sdk/client-sesv2";

// Sends through Amazon SES when EMAIL_FROM is set; otherwise logs to the console (local dev).

export const OWNER_EMAIL = process.env.OWNER_EMAIL ?? "bimal.paul@gmail.com";
const FROM = process.env.EMAIL_FROM;
const ses = FROM ? new SESv2Client({}) : null;

export async function sendMail(opts: { subject: string; text: string; replyTo?: string; to?: string }) {
  const to = opts.to ?? OWNER_EMAIL;
  if (!ses || !FROM) {
    console.log(`\n[mail:dev] to=${to} reply-to=${opts.replyTo ?? "-"}\nSubject: ${opts.subject}\n${opts.text}\n`);
    return;
  }
  await ses.send(
    new SendEmailCommand({
      FromEmailAddress: FROM,
      Destination: { ToAddresses: [to] },
      ReplyToAddresses: opts.replyTo ? [opts.replyTo] : undefined,
      Content: {
        Simple: {
          Subject: { Data: opts.subject },
          Body: { Text: { Data: opts.text } },
        },
      },
    }),
  );
}
