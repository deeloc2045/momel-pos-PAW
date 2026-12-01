import express, { Request, Response } from 'express';
import http from 'http';
import nodemailer from 'nodemailer';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const port = parseInt(process.env.PORT || '3000', 10);

app.use(express.json());

// In-memory OTP storage with 10-minute expiration
const otpStore = new Map<string, { code: string; expiresAt: number }>();

function getSpacemailTransporter() {
  const host = process.env.SPACEMAIL_SMTP_HOST || 'mail.spacemail.com';
  const port = parseInt(process.env.SPACEMAIL_SMTP_PORT || '465', 10);
  const secure = process.env.SPACEMAIL_SMTP_SECURE !== 'false' && port === 465;
  const user = process.env.SPACEMAIL_SMTP_USER?.trim();
  const pass = process.env.SPACEMAIL_SMTP_PASS?.trim();

  if (!user || !pass) {
    throw new Error('Identifiants Spacemail non configurés. Veuillez renseigner SPACEMAIL_SMTP_USER et SPACEMAIL_SMTP_PASS dans le panneau Secrets de Google AI Studio ou dans le fichier .env.');
  }

  return nodemailer.createTransport({
    host,
    port,
    secure,
    auth: {
      user,
      pass,
    },
    tls: {
      rejectUnauthorized: true,
    },
  });
}

// Check SMTP configuration status
app.get('/api/auth/smtp-status', (_req: Request, res: Response) => {
  const isConfigured = Boolean(process.env.SPACEMAIL_SMTP_USER && process.env.SPACEMAIL_SMTP_PASS);
  res.json({
    configured: isConfigured,
    host: process.env.SPACEMAIL_SMTP_HOST || 'mail.spacemail.com',
    port: process.env.SPACEMAIL_SMTP_PORT || '465',
    user: process.env.SPACEMAIL_SMTP_USER ? `${process.env.SPACEMAIL_SMTP_USER.slice(0, 3)}***` : null,
  });
});

// Send verification code via Spacemail
app.post('/api/auth/send-code', async (req: Request, res: Response) => {
  const { email } = req.body;
  if (!email || typeof email !== 'string' || !email.includes('@')) {
    return res.status(400).json({ error: 'Adresse email invalide' });
  }

  const normalizedEmail = email.toLowerCase().trim();
  const code = Math.floor(100000 + Math.random() * 900000).toString();
  const expiresAt = Date.now() + 10 * 60 * 1000; // 10 minutes

  otpStore.set(normalizedEmail, { code, expiresAt });

  try {
    const transporter = getSpacemailTransporter();
    const fromAddress = process.env.SPACEMAIL_FROM_EMAIL?.trim() || `"Momël POS" <${process.env.SPACEMAIL_SMTP_USER?.trim()}>`;

    await transporter.sendMail({
      from: fromAddress,
      to: normalizedEmail,
      subject: `Momël POS - Votre code de sécurité : ${code}`,
      text: `Bonjour,\n\nVotre code de connexion / inscription pour Momël POS est : ${code}\n\nCe code est valide pendant 10 minutes.\n\nCordialement,\nL'équipe Momël POS`,
      html: `
        <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background-color: #09090b; color: #f4f4f5; padding: 32px; border-radius: 24px; max-width: 480px; margin: 0 auto; border: 1px solid #27272a;">
          <div style="text-align: center; margin-bottom: 24px;">
            <div style="display: inline-block; background-color: #dc2626; color: #ffffff; padding: 10px 16px; border-radius: 16px; font-weight: 900; letter-spacing: 1px;">
              MOMËL POS
            </div>
            <h2 style="color: #ffffff; margin-top: 16px; font-size: 20px; font-weight: 800;">Code de Sécurité</h2>
            <p style="font-size: 13px; color: #a1a1aa; margin: 4px 0 0 0;">Connexion / Inscription sécurisée</p>
          </div>
          
          <div style="background-color: #18181b; border: 1px solid #3f3f46; border-radius: 16px; padding: 20px; text-align: center; margin: 24px 0;">
            <span style="font-size: 36px; font-weight: 900; letter-spacing: 8px; color: #ef4444; font-family: monospace;">${code}</span>
          </div>

          <p style="font-size: 12px; color: #71717a; text-align: center; line-height: 1.5;">
            Ce code est strictement confidentiel et expire dans <strong>10 minutes</strong>.<br>
            Si vous n'êtes pas à l'origine de cette demande, vous pouvez ignorer cet email.
          </p>

          <div style="margin-top: 24px; pt: 16px; border-top: 1px solid #27272a; text-align: center;">
            <span style="font-size: 10px; color: #52525b; text-transform: uppercase; letter-spacing: 1.5px; font-weight: 700;">
              Momël Technology • Spacemail SMTP Sécurisé
            </span>
          </div>
        </div>
      `,
    });

    return res.json({ success: true, message: 'Code envoyé avec succès' });
  } catch (error: any) {
    console.error('Erreur SMTP Spacemail:', error);
    return res.status(500).json({
      error: error.message || "Erreur lors de l'envoi de l'email via Spacemail",
    });
  }
});

// Verify OTP code
app.post('/api/auth/verify-code', (req: Request, res: Response) => {
  const { email, code } = req.body;
  if (!email || !code) {
    return res.status(400).json({ error: 'Email et code requis' });
  }

  const normalizedEmail = String(email).toLowerCase().trim();
  const normalizedCode = String(code).trim();
  const record = otpStore.get(normalizedEmail);

  if (!record) {
    return res.status(400).json({ error: 'Aucun code trouvé ou code déjà utilisé. Veuillez en redemander un.' });
  }

  if (Date.now() > record.expiresAt) {
    otpStore.delete(normalizedEmail);
    return res.status(400).json({ error: 'Le code a expiré. Veuillez en redemander un nouveau.' });
  }

  if (record.code !== normalizedCode) {
    return res.status(400).json({ error: 'Code incorrect. Veuillez vérifier les 6 chiffres reçus.' });
  }

  // Clear code once verified
  otpStore.delete(normalizedEmail);

  return res.json({ success: true, message: 'Code vérifié avec succès' });
});

async function startServer() {
  const httpServer = http.createServer(app);

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const isHmrDisabled = process.env.DISABLE_HMR === 'true';
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: isHmrDisabled ? false : { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.resolve(__dirname, 'dist')));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
    });
  }

  httpServer.listen(port, '0.0.0.0', () => {
    console.log(`Momël POS Server running on http://0.0.0.0:${port}`);
  });
}

startServer();
