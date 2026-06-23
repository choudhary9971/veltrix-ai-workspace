export type InvitationEmailTemplateInput = {
  workspaceName: string;
  invitedByName: string;
  inviteeEmail: string;
  invitationUrl: string;
};

export type RenderedEmail = {
  subject: string;
  html: string;
  text: string;
};

export function renderInvitationEmail(
  input: InvitationEmailTemplateInput,
): RenderedEmail {
  const workspaceName = escapeHtml(input.workspaceName);
  const invitedByName = escapeHtml(input.invitedByName);
  const inviteeEmail = escapeHtml(input.inviteeEmail);
  const invitationUrl = escapeHtml(input.invitationUrl);

  return {
    subject: `You're invited to join ${input.workspaceName} on Veltrix`,
    html: `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Veltrix Workspace Invitation</title>
    <style>
      @media only screen and (max-width: 620px) {
        .container {
          width: 100% !important;
          border-radius: 0 !important;
        }

        .content {
          padding: 28px 20px !important;
        }

        .button {
          display: block !important;
          text-align: center !important;
          width: 100% !important;
        }
      }
    </style>
  </head>
  <body style="margin:0;background:#f6f7ff;font-family:Inter,Arial,sans-serif;color:#18181b;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f6f7ff;padding:32px 12px;">
      <tr>
        <td align="center">
          <table class="container" role="presentation" width="600" cellspacing="0" cellpadding="0" style="width:600px;max-width:600px;background:#ffffff;border:1px solid #ece7ff;border-radius:28px;overflow:hidden;box-shadow:0 24px 80px rgba(76,29,149,0.10);">
            <tr>
              <td style="background:#18181b;padding:24px 28px;">
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                  <tr>
                    <td>
                      <div style="display:inline-block;width:44px;height:44px;border-radius:14px;background:#7c3aed;color:#ffffff;text-align:center;line-height:44px;font-size:18px;font-weight:800;">V</div>
                    </td>
                    <td align="right" style="color:#d4d4d8;font-size:13px;font-weight:600;">
                      Veltrix AI Workspace
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
            <tr>
              <td class="content" style="padding:38px 34px 34px;">
                <p style="margin:0 0 12px;color:#7c3aed;font-size:12px;font-weight:800;letter-spacing:0.10em;text-transform:uppercase;">Workspace Invitation</p>
                <h1 style="margin:0;color:#18181b;font-size:30px;line-height:1.18;font-weight:800;">Join ${workspaceName}</h1>
                <p style="margin:18px 0 0;color:#52525b;font-size:15px;line-height:1.7;">
                  ${invitedByName} invited you to collaborate in <strong style="color:#18181b;">${workspaceName}</strong> on Veltrix AI Workspace.
                </p>
                <div style="margin:24px 0 0;border:1px solid #eee8ff;background:#faf8ff;border-radius:18px;padding:16px;">
                  <p style="margin:0;color:#71717a;font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:0.08em;">Invitation details</p>
                  <p style="margin:10px 0 0;color:#18181b;font-size:14px;line-height:1.6;"><strong>Workspace:</strong> ${workspaceName}</p>
                  <p style="margin:6px 0 0;color:#18181b;font-size:14px;line-height:1.6;"><strong>Invited by:</strong> ${invitedByName}</p>
                  <p style="margin:6px 0 0;color:#18181b;font-size:14px;line-height:1.6;"><strong>Invitee:</strong> ${inviteeEmail}</p>
                </div>
                <a class="button" href="${invitationUrl}" style="display:inline-block;margin-top:28px;background:#7c3aed;color:#ffffff;text-decoration:none;border-radius:16px;padding:15px 22px;font-size:14px;font-weight:800;box-shadow:0 12px 28px rgba(124,58,237,0.24);">Accept Invitation</a>
                <p style="margin:26px 0 0;color:#71717a;font-size:13px;line-height:1.7;">
                  If the button does not work, open this invitation URL:
                </p>
                <p style="margin:8px 0 0;word-break:break-all;color:#7c3aed;font-size:13px;line-height:1.6;">
                  <a href="${invitationUrl}" style="color:#7c3aed;text-decoration:underline;">${invitationUrl}</a>
                </p>
              </td>
            </tr>
            <tr>
              <td style="border-top:1px solid #f1f1f4;background:#fafafa;padding:20px 34px;">
                <p style="margin:0;color:#71717a;font-size:12px;line-height:1.6;">
                  This invitation was sent by Veltrix AI Workspace. If you were not expecting it, you can ignore this email.
                </p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`,
    text: [
      `${input.invitedByName} invited you to join ${input.workspaceName} on Veltrix AI Workspace.`,
      '',
      `Invitee: ${input.inviteeEmail}`,
      `Accept invitation: ${input.invitationUrl}`,
    ].join('\n'),
  };
}

function escapeHtml(value: string) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}
