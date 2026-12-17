import { defineConfig, loadEnv, Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import nodemailer from 'nodemailer';

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function linkifyHtml(escapedText: string): string {
  return escapedText
    .replace(
      /(https?:\/\/[^\s<]+)/g,
      '<a href="$1" style="color:#1F7547;font-weight:600;word-break:break-all;">$1</a>'
    )
    .replace(/\n/g, '<br/>');
}

function coparentaSmtpMailPlugin(mode: string): Plugin {
  const env = loadEnv(mode, process.cwd(), '');
  const smtpUser = (env.SMTP_USER || '').trim();
  const smtpPass = (env.SMTP_PASS || '').replace(/\s+/g, '').trim();
  const smtpHost = (env.SMTP_HOST || 'smtp.gmail.com').trim();
  const smtpPort = Number(env.SMTP_PORT || 465);
  const smtpConfigured = Boolean(smtpUser && smtpPass);

  const registerMiddleware = (server: { middlewares: { use: Function } }) => {
    server.middlewares.use('/api/email-status', (req: any, res: any) => {
      res.setHeader('Content-Type', 'application/json');
      res.end(
        JSON.stringify({
          configured: smtpConfigured,
          sender: smtpConfigured ? smtpUser : null,
        })
      );
    });

    server.middlewares.use('/api/send-email', (req: any, res: any) => {
      if (req.method !== 'POST') {
        res.statusCode = 405;
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify({ ok: false, error: 'Método no permitido.' }));
        return;
      }

      let rawBody = '';
      req.on('data', (chunk: Buffer) => {
        rawBody += chunk.toString('utf8');
      });

      req.on('end', async () => {
        res.setHeader('Content-Type', 'application/json');
        try {
          const parsed = JSON.parse(rawBody || '{}') as {
            to?: string;
            subject?: string;
            body?: string;
            senderName?: string;
          };

          const to = (parsed.to || '').trim();
          const subject = (parsed.subject || '').trim();
          const body = (parsed.body || '').trim();
          const senderName = (parsed.senderName || 'CoParenta').trim();

          if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) {
            res.statusCode = 400;
            res.end(
              JSON.stringify({
                ok: false,
                error: 'Dirección de correo electrónico inválida.',
              })
            );
            return;
          }

          if (!smtpConfigured) {
            res.statusCode = 200;
            res.end(
              JSON.stringify({
                ok: false,
                code: 'SMTP_NOT_CONFIGURED',
                error:
                  'SMTP no configurado en .env (agrega SMTP_USER y SMTP_PASS para envío automático real).',
              })
            );
            return;
          }

          const transporter = nodemailer.createTransport({
            host: smtpHost,
            port: smtpPort,
            secure: smtpPort === 465,
            auth: {
              user: smtpUser,
              pass: smtpPass,
            },
          });

          const htmlBody = `
            <div style="font-family:'Segoe UI',Arial,sans-serif;max-width:600px;margin:0 auto;border:1px solid #C4D2CA;border-radius:12px;overflow:hidden;background:#FEFFFE;">
              <div style="background:linear-gradient(135deg,#155834 0%,#1F7547 55%,#298B56 100%);padding:18px 24px;color:#FEFFFE;">
                <h1 style="margin:0;font-size:20px;font-weight:800;">CoParenta</h1>
                <p style="margin:4px 0 0 0;font-size:12px;opacity:0.92;">Cuentas claras forjan familias · Notificación de CobraTEK</p>
              </div>
              <div style="padding:22px 24px;color:#1f2933;font-size:14px;line-height:1.6;">
                ${linkifyHtml(escapeHtml(body))}
              </div>
              <div style="background:#F4FAF6;border-top:1px solid #D0DBD5;padding:12px 24px;font-size:11px;color:#4A5850;">
                Enviado a través de CoParenta by CobraTEK en nombre de ${escapeHtml(senderName)}.
              </div>
            </div>
          `;

          const info = await transporter.sendMail({
            from: `"${senderName} · CoParenta" <${smtpUser}>`,
            to,
            subject,
            text: body,
            html: htmlBody,
          });

          res.statusCode = 200;
          res.end(
            JSON.stringify({
              ok: true,
              provider: 'smtp',
              messageId: info.messageId || `SMTP-${Date.now().toString(36).toUpperCase()}`,
              from: smtpUser,
            })
          );
        } catch (err: any) {
          res.statusCode = 500;
          res.end(
            JSON.stringify({
              ok: false,
              error:
                err?.message ||
                'No se pudo entregar el correo vía SMTP. Verifica SMTP_USER y SMTP_PASS en .env.',
            })
          );
        }
      });
    });
  };

  return {
    name: 'coparenta-smtp-mail',
    configureServer: registerMiddleware,
    configurePreviewServer: registerMiddleware,
  };
}

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  plugins: [react(), coparentaSmtpMailPlugin(mode)],
  base: './',
}));
