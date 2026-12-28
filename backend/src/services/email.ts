import { Resend } from "resend";

const apiKey = process.env.RESEND_API_KEY;
const from = process.env.EMAIL_FROM;

const LOGO_URL = "https://thejobjournal.asia/favicon-512.png";

// Real emails go out in production, or in development when SEND_REAL_EMAILS=true.
// Otherwise the code is printed in the terminal, so local testing costs nothing
export const sendForReal =
  process.env.NODE_ENV === "production" || process.env.SEND_REAL_EMAILS === "true";

// Stop at startup, with a clear message, if real sending is on but not set up
if (sendForReal && (!apiKey || !from)) {
  throw new Error("Set RESEND_API_KEY and EMAIL_FROM to send real emails");
}

let resend: Resend | null = null;
if (apiKey) {
  resend = new Resend(apiKey);
}

// The colors of the app, written out, because email can't use CSS variables.
// Replace these with the exact values from styles/base.css
const PAPER = "#e8e0d0";
const PAPER_LIGHT = "#f7f4ec";
const INK = "#1f2a24";
const INK_SOFT = "#5a5f55";
const RULE = "#cfc6b2";

// The email's look: the masthead, then the code in six boxes like the sign in card
function buildHtml(code: string): string {
  let boxes = "";
  for (const digit of code) {
    boxes +=
      `<td style="width:40px;height:50px;border:1px solid ${INK};text-align:center;` +
      `font-family:'Courier New',monospace;font-size:26px;color:${INK};">${digit}</td>`;
  }

  return `
    <div style="background:${PAPER};padding:32px 16px;font-family:Georgia,'Times New Roman',serif;color:${INK};">
      <table role="presentation" align="center" width="100%" style="max-width:460px;background:${PAPER_LIGHT};border:1px solid ${RULE};border-collapse:collapse;">
        <tr>
          <td style="padding:26px 30px 14px;">
            <img src="${LOGO_URL}" width="48" height="48" alt="The Job Journal" style="display:block; border:0; margin:0 0 12px 0;" />
            <div style="font-size:24px;">The Job Journal</div>
            <div style="font-size:14px;font-style:italic;color:${INK_SOFT};margin-top:2px;">One application at a time.</div>
          </td>
        </tr>
        <tr>
          <td style="padding:0 30px;"><div style="border-top:2px solid ${INK};"></div></td>
        </tr>
        <tr>
          <td style="padding:22px 30px 6px;font-size:16px;">Your sign-in code</td>
        </tr>
        <tr>
          <td style="padding:0 30px 18px;">
            <table role="presentation" style="border-collapse:separate;border-spacing:6px 0;margin-left:-6px;">
              <tr>${boxes}</tr>
            </table>
          </td>
        </tr>
        <tr>
          <td style="padding:0 30px 26px;font-size:12px;line-height:1.5;color:${INK_SOFT};">
            It works for 5 minutes. If you didn't ask for it, you can ignore this email.
            Nobody can get in without the code.
          </td>
        </tr>
        <tr>
          <td style="padding:14px 30px;border-top:1px solid ${RULE};font-size:12px;color:${INK_SOFT};">
            The Job Journal is an independent project by Dean Harley Pal.
          </td>
        </tr>
      </table>
    </div>
  `;
}

// Sends the sign in code to a person's inbox 
// A code is never printed in production, because logs can be read by others
export async function sendLoginCode(email: string, code: string): Promise<void> {
  if (sendForReal === false) {
    console.log(`\n[login code] ${email}: ${code}\n`);
    return;
  }

  if (resend === null || !from) {
    throw new Error("Email sending is not set up");
  }

  const { error } = await resend.emails.send({
    from,
    to: email,
    subject: `${code} is your Job Journal code`,
    text:
      `Your Job Journal sign-in code is ${code}.\n\n` +
      "It works for 5 minutes. If you didn't ask for it, you can ignore this email. " +
      "Nobody can get in without the code.",
    html: buildHtml(code),
  });

  if (error) {
    throw new Error(error.message);
  }
}