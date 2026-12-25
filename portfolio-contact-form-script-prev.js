const RECIPIENT_EMAIL = "corry.blackburn@gmail.com";
const SENDER_NAME = "Corry Blackburn - Industrial Design & Brand";
const SHEET_NAME = "Inquiries";
const SITE_URL = "https://corryblackburn.github.io/CorryBlackburn-Design/";
const PORTRAIT_URL = "https://corryblackburn.github.io/CorryBlackburn-Design/images/corry-blackburn-portrait.jpg";

function doPost(e) {
  try {
    const data = e && e.parameter && Object.keys(e.parameter).length
      ? e.parameter
      : JSON.parse((e && e.postData && e.postData.contents) || "{}");

    // Silent spam honeypot (renamed from website so visitors can share their URL)
    if (data.company_url) {
      return jsonResponse({ ok: true });
    }

    const name = String(data.name || "").trim();
    const email = String(data.email || "").trim();
    const phone = String(data.phone || "").trim();
    const website = normalizeWebsite(String(data.website || "").trim());
    const scope = String(data.scope || "").trim();
    const timeline = String(data.timeline || "").trim();
    const brief = String(data.brief || "").trim();

    if (!name || !email || !brief) {
      return jsonResponse({ ok: false, error: "Missing required fields." });
    }

    // 1. Log inquiry into Google Sheets (add Phone & Website columns to Inquiries tab)
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sheet = ss.getSheetByName(SHEET_NAME) || ss.getSheets()[0];
    sheet.appendRow([new Date(), name, email, phone, website, scope, timeline, brief, "New"]);

    // 2. Email yourself with the client's address as Reply-To
    MailApp.sendEmail({
      to: RECIPIENT_EMAIL,
      replyTo: email,
      subject: "New Portfolio Inquiry: " + name + " (" + (scope || "General") + ")",
      body: [
        "Name / Company: " + name,
        "Email: " + email,
        "Phone: " + (phone || "Not provided"),
        "Website: " + (website || "Not provided"),
        "Scope: " + scope,
        "Timeline: " + timeline,
        "",
        "Project Brief:",
        brief
      ].join("\n")
    });

    // 3. Send branded HTML confirmation email back to the visitor
    if (email.indexOf("@") > 0 && email.indexOf(".", email.indexOf("@")) > -1) {
      try {
        const firstName = extractFirstName(name);
        const greeting = firstName ? "Hi " + firstName + "," : "Hi there,";
        const scopeLabel = scope || "Project";
        const subject = scopeLabel + " inquiry - Corry Blackburn";

        const plainLines = [
          greeting,
          "",
          "Thank you so much for reaching out - I'm really excited you sent this over! Your notes are in front of me and I'll review them over the next 1-2 business days before following up to schedule a discovery call and talk through scope, milestones, and next steps.",
          "",
          "Here's a quick copy of what you sent:",
          "----------------------------------------",
          "Name / Company: " + name,
          "Scope: " + (scope || "Not specified"),
          "Timeline: " + (timeline || "Not specified")
        ];
        if (phone) plainLines.push("Phone: " + phone);
        if (website) plainLines.push("Website: " + website);
        plainLines.push(
          "",
          "Project Brief:",
          brief,
          "----------------------------------------",
          "",
          "If you have reference links, sketches, CAD, or an NDA to share ahead of our call, just reply right to this thread. Excited to meet you!",
          "",
          "Best,",
          "Corry Blackburn",
          "Industrial Design & Brand - St. Louis, MO",
          SITE_URL
        );

        const htmlBody = buildConfirmationHtml(name, firstName, phone, website, scope, timeline, brief);

        MailApp.sendEmail({
          to: email,
          name: SENDER_NAME,
          replyTo: RECIPIENT_EMAIL,
          subject: subject,
          body: plainLines.join("\n"),
          htmlBody: htmlBody
        });
      } catch (autoReplyErr) {
        console.error("Auto-reply failed:", autoReplyErr);
      }
    }

    return jsonResponse({ ok: true });
  } catch (err) {
    return jsonResponse({ ok: false, error: err.message });
  }
}

function normalizeWebsite(raw) {
  if (!raw) return "";
  if (/^https?:\/\//i.test(raw)) return raw;
  return "https://" + raw;
}

function extractFirstName(rawName) {
  let cleaned = String(rawName || "").trim();
  if (!cleaned) return "";

  const separators = [" - ", ",", "/", "|"];
  for (let i = 0; i < separators.length; i++) {
    const idx = cleaned.indexOf(separators[i]);
    if (idx !== -1) {
      cleaned = cleaned.slice(0, idx).trim();
    }
  }

  const parts = cleaned.split(" ");
  const firstWord = parts[0] || "";
  if (!firstWord) return "";
  return firstWord.charAt(0).toUpperCase() + firstWord.slice(1);
}

function buildConfirmationHtml(name, firstName, phone, website, scope, timeline, brief) {
  const safeName = escapeHtml(name);
  const safeGreeting = firstName ? "Hi " + escapeHtml(firstName) + "," : "Hi there,";
  const safeScope = escapeHtml(scope || "Not specified");
  const safeTimeline = escapeHtml(timeline || "Not specified");
  const safeBrief = escapeHtml(brief).replace(/\n/g, "<br>");

  const optionalRows = [];
  if (phone) {
    optionalRows.push(
      '<tr><td style="padding:4px 0;color:#a1a1aa;">Phone</td><td style="padding:4px 0;color:#ffffff;">' + escapeHtml(phone) + '</td></tr>'
    );
  }
  if (website) {
    const safeUrl = escapeHtml(website);
    optionalRows.push(
      '<tr><td style="padding:4px 0;color:#a1a1aa;">Website</td><td style="padding:4px 0;"><a href="' + safeUrl + '" style="color:#ff1a75;text-decoration:none;">' + safeUrl + '</a></td></tr>'
    );
  }

  return (
    '<!DOCTYPE html><html><body style="margin:0;padding:0;background-color:#121316;font-family:Arial,Helvetica,sans-serif;color:#f4f4f5;">' +
    '<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#121316;padding:32px 16px;">' +
    '<tr><td align="center">' +
    '<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:600px;background-color:#181a1f;border:1px solid #2a2d35;border-radius:16px;overflow:hidden;">' +
    '<tr><td style="height:4px;background-color:#ff1a75;font-size:0;line-height:0;">&nbsp;</td></tr>' +
    '<tr><td style="padding:28px 32px 22px 32px;border-bottom:1px solid #27272a;">' +
    '<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0"><tr>' +
    '<td width="76" valign="middle" style="padding-right:16px;">' +
    '<img src="' + PORTRAIT_URL + '" alt="Corry Blackburn" width="64" height="64" style="display:block;width:64px;height:64px;border-radius:50%;object-fit:cover;border:2px solid #ff1a75;" />' +
    '</td>' +
    '<td valign="middle">' +
    '<div style="font-size:18px;font-weight:800;color:#ffffff;">Corry Blackburn</div>' +
    '<div style="font-size:11px;font-weight:600;text-transform:uppercase;letter-spacing:0.18em;color:#ff1a75;margin-top:4px;">Industrial Design &amp; Brand</div>' +
    '</td></tr></table></td></tr>' +
    '<tr><td style="padding:28px 32px;">' +
    '<div style="font-size:11px;font-weight:600;text-transform:uppercase;letter-spacing:0.2em;color:#ff1a75;margin-bottom:8px;">Confirmation</div>' +
    '<h1 style="margin:0 0 14px 0;font-size:24px;font-weight:800;color:#ffffff;">Thank you!</h1>' +
    '<p style="margin:0 0 12px 0;font-size:15px;font-weight:600;color:#ffffff;">' + safeGreeting + '</p>' +
    '<p style="margin:0 0 16px 0;font-size:15px;line-height:1.65;color:#d4d4d8;">Thank you so much for reaching out&mdash;I&rsquo;m really excited you sent this over! Your notes are in front of me and I&rsquo;ll review them over the next <strong>1&ndash;2 business days</strong> before following up to schedule a discovery call and talk through scope, milestones, and next steps.</p>' +
    '<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#121316;border:1px solid #27272a;border-radius:12px;margin:22px 0;"><tr><td style="padding:18px 20px;">' +
    '<div style="font-size:10px;text-transform:uppercase;letter-spacing:0.18em;color:#71717a;margin-bottom:12px;">Your Submission</div>' +
    '<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="font-size:13px;line-height:1.5;">' +
    '<tr><td style="padding:4px 0;color:#a1a1aa;width:120px;">Name / Brand</td><td style="padding:4px 0;color:#ffffff;font-weight:600;">' + safeName + '</td></tr>' +
    '<tr><td style="padding:4px 0;color:#a1a1aa;">Scope</td><td style="padding:4px 0;color:#ffffff;">' + safeScope + '</td></tr>' +
    '<tr><td style="padding:4px 0;color:#a1a1aa;">Timeline</td><td style="padding:4px 0;color:#ffffff;">' + safeTimeline + '</td></tr>' +
    optionalRows.join("") +
    '</table>' +
    '<div style="margin-top:12px;padding-top:12px;border-top:1px solid #27272a;">' +
    '<div style="font-size:10px;text-transform:uppercase;letter-spacing:0.15em;color:#71717a;margin-bottom:6px;">Project Brief</div>' +
    '<div style="font-size:13px;line-height:1.6;color:#d4d4d8;">' + safeBrief + '</div>' +
    '</div></td></tr></table>' +
    '<p style="margin:0 0 24px 0;font-size:14px;line-height:1.6;color:#a1a1aa;">If you have reference links, sketches, CAD, or an NDA to share ahead of our call, just <strong>reply</strong> right to this thread. Excited to meet you!</p>' +
    '<table role="presentation" cellspacing="0" cellpadding="0" border="0"><tr><td style="border-radius:9999px;background-color:#ff1a75;">' +
    '<a href="' + SITE_URL + '" style="display:inline-block;padding:12px 24px;font-size:13px;font-weight:700;color:#ffffff;text-decoration:none;border-radius:9999px;">View Selected Work &rarr;</a>' +
    '</td></tr></table></td></tr>' +
    '<tr><td style="padding:18px 32px;background-color:#090a0d;border-top:1px solid #27272a;font-size:11px;color:#71717a;">Corry Blackburn - Industrial Design &amp; Brand &middot; St. Louis, MO</td></tr>' +
    '</table></td></tr></table></body></html>'
  );
}

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function doGet() {
  return jsonResponse({ ok: true, status: "Portfolio contact form endpoint is live." });
}

function jsonResponse(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
