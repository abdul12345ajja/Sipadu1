import { registerAccount } from '../../server/authService.ts';
import { toClientFriendlyError } from '../../src/utils/geminiHelpers.ts';

export default async function handler(req: any, res: any) {
  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'Method Not Allowed' });
  }
  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body ?? {});
    const data = registerAccount(body);
    return res.status(200).json({ ok: true, data });
  } catch (err) {
    const friendly = toClientFriendlyError(err);
    return res.status(friendly.status >= 400 ? friendly.status : 500).json({
      ok: false,
      error: friendly.message,
      errorType: friendly.errorType,
    });
  }
}
