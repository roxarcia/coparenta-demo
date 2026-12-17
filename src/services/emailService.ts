/**
 * CoParenta by CobraTEK — Servicio de Correo Electrónico Real
 * Soporta envío real automático por:
 *  1) SMTP / Gmail vía endpoint local `/api/send-email` (configurando SMTP_USER y SMTP_PASS en .env)
 *  2) EmailJS REST API (configurando VITE_EMAILJS_SERVICE_ID, VITE_EMAILJS_TEMPLATE_ID y VITE_EMAILJS_PUBLIC_KEY)
 *  3) Redacción directa en Gmail Web o app de correo (`mailto:`) en 1 clic sin configuración previa.
 */

export interface SendEmailRequest {
  to: string;
  subject: string;
  body: string;
  senderName: string;
}

export interface SendEmailResult {
  ok: boolean;
  deliveredReal: boolean;
  provider: 'smtp' | 'emailjs' | 'local';
  messageId: string;
  from?: string;
  notice?: string;
  error?: string;
}

export function buildGmailComposeUrl(to: string, subject: string, body: string): string {
  const params = new URLSearchParams({
    view: 'cm',
    fs: '1',
    to: to.trim(),
    su: subject.trim(),
    body: body.trim(),
  });
  return `https://mail.google.com/mail/?${params.toString()}`;
}

export function buildMailtoUrl(to: string, subject: string, body: string): string {
  return `mailto:${encodeURIComponent(to.trim())}?subject=${encodeURIComponent(
    subject.trim()
  )}&body=${encodeURIComponent(body.trim())}`;
}

export async function checkRealEmailStatus(): Promise<{
  configured: boolean;
  provider: 'smtp' | 'emailjs' | 'none';
  sender?: string | null;
}> {
  const emailJsService = (import.meta.env.VITE_EMAILJS_SERVICE_ID || '').trim();
  const emailJsTemplate = (import.meta.env.VITE_EMAILJS_TEMPLATE_ID || '').trim();
  const emailJsKey = (import.meta.env.VITE_EMAILJS_PUBLIC_KEY || '').trim();

  try {
    const res = await fetch('/api/email-status');
    if (res.ok) {
      const data = (await res.json()) as { configured?: boolean; sender?: string | null };
      if (data.configured) {
        return { configured: true, provider: 'smtp', sender: data.sender };
      }
    }
  } catch {
    // static hosting without local Vite middleware
  }

  if (emailJsService && emailJsTemplate && emailJsKey) {
    return { configured: true, provider: 'emailjs', sender: 'EmailJS' };
  }

  return { configured: false, provider: 'none', sender: null };
}

export async function sendRealEmail(payload: SendEmailRequest): Promise<SendEmailResult> {
  // 1) Intentar envío real vía SMTP local (/api/send-email)
  try {
    const res = await fetch('/api/send-email', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    if (res.ok) {
      const data = (await res.json()) as {
        ok?: boolean;
        code?: string;
        messageId?: string;
        from?: string;
        error?: string;
      };

      if (data.ok) {
        return {
          ok: true,
          deliveredReal: true,
          provider: 'smtp',
          messageId: data.messageId || `SMTP-${Date.now().toString(36).toUpperCase()}`,
          from: data.from,
        };
      }

      if (data.code !== 'SMTP_NOT_CONFIGURED' && data.error) {
        return {
          ok: false,
          deliveredReal: false,
          provider: 'smtp',
          messageId: '',
          error: data.error,
        };
      }
    } else if (res.status >= 500) {
      const errData = (await res.json().catch(() => ({}))) as { error?: string };
      return {
        ok: false,
        deliveredReal: false,
        provider: 'smtp',
        messageId: '',
        error:
          errData.error ||
          'Error al conectar con el servidor SMTP. Revisa tus credenciales en .env.',
      };
    }
  } catch {
    // continuar con EmailJS o fallback
  }

  // 2) Intentar EmailJS si está configurado en variables VITE_EMAILJS_*
  const emailJsService = (import.meta.env.VITE_EMAILJS_SERVICE_ID || '').trim();
  const emailJsTemplate = (import.meta.env.VITE_EMAILJS_TEMPLATE_ID || '').trim();
  const emailJsKey = (import.meta.env.VITE_EMAILJS_PUBLIC_KEY || '').trim();

  if (emailJsService && emailJsTemplate && emailJsKey) {
    try {
      const res = await fetch('https://api.emailjs.com/api/v1.0/email/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          service_id: emailJsService,
          template_id: emailJsTemplate,
          user_id: emailJsKey,
          template_params: {
            to_email: payload.to,
            subject: payload.subject,
            message: payload.body,
            from_name: payload.senderName,
          },
        }),
      });
      if (res.ok) {
        return {
          ok: true,
          deliveredReal: true,
          provider: 'emailjs',
          messageId: `EJS-${Date.now().toString(36).toUpperCase()}`,
        };
      }
      const errText = await res.text();
      return {
        ok: false,
        deliveredReal: false,
        provider: 'emailjs',
        messageId: '',
        error: `No se pudo enviar con EmailJS: ${errText || res.statusText}`,
      };
    } catch {
      return {
        ok: false,
        deliveredReal: false,
        provider: 'emailjs',
        messageId: '',
        error: 'Error de red al intentar enviar el correo con EmailJS.',
      };
    }
  }

  // 3) Fallback transparente: registra en CoParenta y ofrece envío real inmediato en Gmail Web
  return {
    ok: true,
    deliveredReal: false,
    provider: 'local',
    messageId: `CP-MAIL-${Date.now().toString(36).toUpperCase()}`,
    notice:
      'Para envío automático en segundo plano, configura SMTP_USER y SMTP_PASS en tu archivo .env. También puedes enviarlo de inmediato desde Gmail Web con el botón inferior.',
  };
}
