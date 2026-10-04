import os, smtplib, random, string
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from dotenv import load_dotenv

load_dotenv()

GMAIL_USER = os.getenv("GMAIL_USER", "")
GMAIL_PASS = os.getenv("GMAIL_PASS", "")

_PLACEHOLDER = {"your_gmail@gmail.com", "your_app_password_here", ""}


def _real_smtp_configured() -> bool:
    return GMAIL_USER not in _PLACEHOLDER and GMAIL_PASS not in _PLACEHOLDER


def generate_otp(length: int = 6) -> str:
    return "".join(random.choices(string.digits, k=length))


def send_otp_email(
    to_email: str,
    otp: str,
    full_name: str = "",
    purpose: str = "verify",
) -> bool:
    is_reset = purpose == "reset"
    subject = "LabLink — Password Reset Code" if is_reset else "LabLink — Your Verification Code"
    purpose_line = (
        "Use this code to verify your email and reset your password:"
        if is_reset
        else "Your verification code is:"
    )
    if not _real_smtp_configured():
        import sys
        msg = (
            "\n"
            + "=" * 50
            + "\n"
            + ("  PASSWORD RESET OTP\n" if is_reset else "  OTP VERIFICATION CODE\n")
            + f"  Email : {to_email}\n"
            + f"  Code  : {otp}\n"
            + "=" * 50
            + "\n"
        )
        print(msg, flush=True)
        sys.stdout.flush()
        return True
    try:
        msg = MIMEMultipart("alternative")
        msg["Subject"] = subject
        msg["From"] = f"LabLink <{GMAIL_USER}>"
        msg["To"] = to_email

        html = f"""
        <div style="font-family:Arial,sans-serif;max-width:480px;margin:auto;padding:32px;background:#f8fafc;border-radius:12px;">
          <div style="background:linear-gradient(135deg,#0a4a3a,#0f6b52);padding:24px;border-radius:10px;text-align:center;">
            <h1 style="color:white;margin:0;font-size:22px;">LabLink</h1>
            <p style="color:#a7f3d0;margin:4px 0 0;font-size:13px;">Pakistan Bio-Research Network</p>
          </div>
          <div style="padding:28px 0;">
            <p style="color:#374151;font-size:15px;">Hi <b>{full_name or to_email}</b>,</p>
            <p style="color:#374151;font-size:15px;">{purpose_line}</p>
            <div style="text-align:center;margin:24px 0;">
              <span style="font-size:40px;font-weight:900;letter-spacing:12px;color:#0a4a3a;background:#ecfdf5;padding:16px 28px;border-radius:10px;border:2px dashed #6ee7b7;">{otp}</span>
            </div>
            <p style="color:#6b7280;font-size:13px;">This code expires in <b>10 minutes</b>. Do not share it with anyone.</p>
          </div>
          <p style="color:#9ca3af;font-size:11px;text-align:center;">LabLink Pakistan · If you didn't request this, ignore this email.</p>
        </div>
        """
        msg.attach(MIMEText(html, "html"))

        with smtplib.SMTP_SSL("smtp.gmail.com", 465) as server:
            server.login(GMAIL_USER, GMAIL_PASS)
            server.sendmail(GMAIL_USER, to_email, msg.as_string())
        return True
    except Exception as e:
        print(f"[EMAIL ERROR] {e}")
        return False
