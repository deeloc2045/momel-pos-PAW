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
app.set('trust proxy', 1);
app.disable('x-powered-by');
const port = parseInt(process.env.PORT || '3000', 10);

// ----------------------------------------------------------------------------
// Sécurité : Videur (Bouncer), Piège à bots (Honeypot) & Limiteur de vitesse
// ----------------------------------------------------------------------------
const bannedIps = new Map<string, number>();
const rateBuckets = new Map<string, { count: number; resetAt: number }>();

const getClientIp = (req: Request): string => {
  const fwd = req.headers['x-forwarded-for'];
  const raw = Array.isArray(fwd) ? fwd[0] : (fwd || req.ip || req.socket.remoteAddress || 'unknown');
  return String(raw).split(',')[0].trim();
};

const createRateLimiter = (keyPrefix: string, maxRequests: number, windowMs: number) => {
  return (req: Request, res: Response, next: () => void) => {
    const ip = getClientIp(req);
    const key = `${keyPrefix}:${ip}`;
    const now = Date.now();
    const bucket = rateBuckets.get(key);

    if (!bucket || now > bucket.resetAt) {
      rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
      return next();
    }

    if (bucket.count >= maxRequests) {
      res.setHeader('Retry-After', String(Math.ceil((bucket.resetAt - now) / 1000)));
      return res.status(429).json({
        error: 'Trop de requêtes. Veuillez patienter avant de réessayer.',
      });
    }

    bucket.count += 1;
    return next();
  };
};

// Nettoyage périodique mémoire (toutes les 10 min)
setInterval(() => {
  const now = Date.now();
  for (const [ip, until] of bannedIps.entries()) {
    if (now > until) bannedIps.delete(ip);
  }
  for (const [key, bucket] of rateBuckets.entries()) {
    if (now > bucket.resetAt) rateBuckets.delete(key);
  }
}, 10 * 60 * 1000).unref();

const MALICIOUS_UA_REGEX = /(httrack|webcopier|offline explorer|teleport|sitegrabber|sqlmap|nikto|nmap|masscan|gobuster|dirbuster|wfuzz|hydra|acunetix|nessus|zgrab|scrapy)/i;
const SENSITIVE_PATH_REGEX = /(\/\.env|\/\.git|\/\.htaccess|\/\.DS_Store|\/package(-lock)?\.json|\/tsconfig\.json|\/server\.ts|\/supabase\/|\/wp-admin|\/wp-login|\/wp-content|\/phpmyadmin|\.(map|sql|bak|log|php)$)/i;
const HONEYPOT_PATHS = new Set(['/trap-bot', '/admin-secret-backup', '/api/internal/dump', '/backup.sql', '/config.json']);

// 1. En-têtes de sécurité anti-clonage / anti-iframe & Videur d'entrée
app.use((req: Request, res: Response, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Content-Security-Policy', "frame-ancestors 'self'");
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'geolocation=(), microphone=(), camera=(self)');
  if (process.env.NODE_ENV === 'production') {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }

  const ip = getClientIp(req);
  const bannedUntil = bannedIps.get(ip);
  if (bannedUntil && Date.now() < bannedUntil) {
    return res.status(403).send('Accès refusé.');
  }

  const ua = String(req.headers['user-agent'] || '');
  if (MALICIOUS_UA_REGEX.test(ua)) {
    bannedIps.set(ip, Date.now() + 24 * 60 * 60 * 1000);
    return res.status(403).send('Accès refusé.');
  }

  const cleanPath = req.path.toLowerCase();
  if (HONEYPOT_PATHS.has(cleanPath)) {
    bannedIps.set(ip, Date.now() + 24 * 60 * 60 * 1000);
    console.warn(`[HONEYPOT] IP bannie 24h: ${ip} -> ${cleanPath}`);
    return res.status(403).send('Accès refusé.');
  }

  if (SENSITIVE_PATH_REGEX.test(cleanPath)) {
    return res.status(404).send('Not found');
  }

  return next();
});

app.use(createRateLimiter('global', 120, 60 * 1000));
app.use(express.json({ limit: '100kb' }));

const otpSendLimiter = createRateLimiter('otp_send', 5, 15 * 60 * 1000);
const otpVerifyLimiter = createRateLimiter('otp_verify', 10, 15 * 60 * 1000);

// In-memory OTP storage with 10-minute expiration
const otpStore = new Map<string, { code: string; expiresAt: number }>();

function getSpacemailTransporter() {
  const host = (process.env.SPACEMAIL_SMTP_HOST || process.env.SPACESHIP_SMTP_HOST || 'mail.spacemail.com').trim();
  const port = parseInt(process.env.SPACEMAIL_SMTP_PORT || process.env.SPACESHIP_SMTP_PORT || '465', 10);
  const secure = process.env.SPACEMAIL_SMTP_SECURE !== 'false' && port === 465;
  const user = (process.env.SPACEMAIL_SMTP_USER || process.env.SPACESHIP_SMTP_USER)?.trim();
  const pass = (process.env.SPACEMAIL_SMTP_PASS || process.env.SPACESHIP_SMTP_PASS)?.trim();

  if (!user || !pass) {
    throw new Error('Identifiants Spacemail non configurés. Veuillez renseigner SPACEMAIL_SMTP_USER et SPACEMAIL_SMTP_PASS dans le fichier .env.');
  }

  return nodemailer.createTransport({
    host,
    port,
    secure,
    auth: {
      user,
      pass,
    },
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    tls: {
      rejectUnauthorized: true,
    },
  });
}

// Check SMTP configuration status (no internal host/port/user leak)
app.get('/api/auth/smtp-status', (_req: Request, res: Response) => {
  const user = (process.env.SPACEMAIL_SMTP_USER || process.env.SPACESHIP_SMTP_USER)?.trim();
  const pass = (process.env.SPACEMAIL_SMTP_PASS || process.env.SPACESHIP_SMTP_PASS)?.trim();
  res.json({
    configured: Boolean(user && pass),
  });
});

function buildPosOtpEmailHtml(code: string): string {
  return `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Momël POS — Code de Sécurité</title>
</head>
<body style="margin: 0; padding: 32px 16px; background-color: #09090b; color: #f4f4f5; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;">
  <div style="max-width: 480px; margin: 0 auto; background-color: #18181b; border: 1px solid #27272a; border-radius: 28px; padding: 36px 28px; box-shadow: 0 24px 48px rgba(0, 0, 0, 0.6);">
    <div style="text-align: center; margin-bottom: 28px;">
      <div style="display: inline-block; background-color: #dc2626; color: #ffffff; padding: 12px 20px; border-radius: 18px; font-weight: 900; font-size: 18px; letter-spacing: -0.5px; text-transform: uppercase;">
        MOMËL <span style="color: #fecaca;">POS</span>
      </div>
      <p style="font-size: 10px; color: #71717a; font-weight: 800; text-transform: uppercase; letter-spacing: 2.5px; margin: 12px 0 0 0;">
        Système de Caisse Intelligent
      </p>
      <h2 style="color: #ffffff; margin: 16px 0 4px 0; font-size: 20px; font-weight: 800; letter-spacing: -0.3px;">
        Code de Sécurité
      </h2>
      <p style="font-size: 13px; color: #a1a1aa; margin: 0;">
        Connexion / Inscription sécurisée
      </p>
    </div>

    <div style="background-color: #09090b; border: 1px solid #27272a; border-radius: 20px; padding: 24px 16px; text-align: center; margin: 24px 0;">
      <div style="font-size: 11px; color: #10b981; font-weight: 800; text-transform: uppercase; letter-spacing: 1.5px; margin-bottom: 12px;">
        Accès Sécurisé
      </div>
      <div style="font-size: 38px; font-weight: 900; letter-spacing: 10px; color: #ef4444; font-family: 'SFMono-Regular', Consolas, 'Liberation Mono', Menlo, monospace; margin: 6px 0;">
        ${code}
      </div>
    </div>

    <p style="font-size: 12px; color: #71717a; text-align: center; line-height: 1.6; margin: 0;">
      Ce code est strictement confidentiel et expire dans <strong style="color: #e4e4e7;">10 minutes</strong>.<br />
      Si vous n'êtes pas à l'origine de cette demande, vous pouvez ignorer cet email.
    </p>

    <div style="margin-top: 28px; padding-top: 18px; border-top: 1px solid #27272a; text-align: center;">
      <span style="font-size: 10px; color: #52525b; text-transform: uppercase; letter-spacing: 1.5px; font-weight: 700;">
        Momël POS • Tonss Production • Dakar, Sénégal
      </span>
    </div>
  </div>
</body>
</html>`;
}

// Send verification code via Spacemail
app.post('/api/auth/send-code', otpSendLimiter, async (req: Request, res: Response) => {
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
    const rawFrom = (process.env.SPACEMAIL_FROM_EMAIL || process.env.SPACESHIP_SMTP_FROM || process.env.SPACEMAIL_SMTP_USER || process.env.SPACESHIP_SMTP_USER)?.trim();
    const fromAddress = rawFrom && rawFrom.includes('<') ? rawFrom : `"Momël POS" <${rawFrom}>`;

    await transporter.sendMail({
      from: fromAddress,
      to: normalizedEmail,
      subject: `Momël POS - Votre code de sécurité : ${code}`,
      text: `Bonjour,\n\nVotre code de connexion / inscription pour Momël POS est : ${code}\n\nCe code est valide pendant 10 minutes.\n\nCordialement,\nL'équipe Momël POS`,
      html: buildPosOtpEmailHtml(code),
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
app.post('/api/auth/verify-code', otpVerifyLimiter, (req: Request, res: Response) => {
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
