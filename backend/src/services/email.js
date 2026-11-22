const nodemailer = require("nodemailer");

const TIMEOUT_MS = 5000; // menyerah pada mail server yang macet, supaya request tidak pernah menggantung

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

async function sendConfirmationCode(to, code, title) {
  await createTransport().sendMail({
    from: process.env.MAIL_FROM,
    to,
    subject: "Your thesis artifacts are verified",
    text: [
      `Your submission "${title}" has been verified.`,
      `Your confirmation code is ${code}.`,
      "Give this code to the faculty admin so they can check your artifacts.",
    ].join("\n\n"),
  });
}

async function sendPasswordResetCode(to, code) {
  await createTransport().sendMail({
    from: process.env.MAIL_FROM,
    to,
    subject: "Your Artefak TA password reset code",
    text: [
      `Your code to reset your password is ${code}.`,
      "It lasts 15 minutes.",
      "If you didn't ask to reset your password, you can ignore this email.",
    ].join("\n\n"),
  });
}

module.exports = { sendVerificationCode, sendConfirmationCode, sendPasswordResetCode };
