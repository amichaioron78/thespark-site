/**
 * Contact form mailer: a Google Apps Script web app that mails website enquiries to the studio.
 * Deploy as a web app: execute as the owner, access "Anyone". Put its /exec address in CONTACT_SCRIPT_URL.
 * The recipient is fixed here, so the address can never be used to mail anyone else.
 */
// Not info@: mail this account sends to info@ stays in Sent only and never reaches its inbox.
var TO = "amichai@thespark.ai";

function doPost(e) {
  try {
    var d = JSON.parse(e.postData.contents);
    var name = clean(d.name, 120);
    var email = clean(d.email, 200);
    var text = String(d.text || "").slice(0, 10000);
    if (!name || !text || !/^[^@\s,;<>]+@[^@\s,;<>]+\.[^@\s,;<>]+$/.test(email)) return answer(false);
    MailApp.sendEmail({
      to: TO,
      replyTo: email,
      name: "SPARK Website",
      subject: "New website inquiry from " + name,
      body: text,
    });
    return answer(true);
  } catch (err) {
    console.error(err);
    return answer(false);
  }
}

function clean(v, max) {
  return String(v || "").replace(/[\r\n]+/g, " ").trim().slice(0, max);
}

function answer(ok) {
  return ContentService.createTextOutput(JSON.stringify({ ok: ok })).setMimeType(ContentService.MimeType.JSON);
}
