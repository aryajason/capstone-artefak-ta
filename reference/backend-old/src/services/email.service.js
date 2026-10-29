const nodemailer = require("nodemailer");

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || "localhost",
  port: process.env.SMTP_PORT || 1025,
  secure: false,
});

const sendConfirmationEmail = async (studentEmail, artifactTitle, code) => {
  await transporter.sendMail({
    from: '"TA Repository Admin" <admin@repository-ta.ugm.ac.id>',
    to: studentEmail,
    subject: "Status Verifikasi Artefak TA: APPROVED",
    text: `Your artifact "${artifactTitle}" has been verified. Confirmation Code: ${code}. This code is required by the Faculty Admin.`,
  });
};

module.exports = { sendConfirmationEmail };