const nodemailer = require("nodemailer");

const TIMEOUT_MS = 5000; // give up on a stuck mail server, so a request never hangs

function createTransport() {
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT),
    connectionTimeout: TIMEOUT_MS,
    greetingTimeout: TIMEOUT_MS,
    socketTimeout: TIMEOUT_MS,
  });
}

async function sendVerificationCode(to, code) {
  await createTransport().sendMail({
    from: process.env.MAIL_FROM,
    to,
    subject: "Your Artefak TA verification code",
    text: [
      `Your verification code is ${code}.`,
      "It lasts 15 minutes.",
      "If you didn't register, you can ignore this email.",
    ].join("\n\n"),
  });
}

module.exports = { sendVerificationCode };
