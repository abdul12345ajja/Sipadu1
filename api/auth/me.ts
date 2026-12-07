import { verifyBearerSession } from '../../server/authService.ts';
import { toClientFriendlyError } from '../../src/utils/geminiHelpers.ts';

export default async function handler(req: any, res: any) {
  if (req.method !== 'GET') {
    return res.status(405).json({ ok: false, error: 'Method Not Allowed' });
  }
  try {
    const user = verifyBearerSession(String(req.headers?.authorization ?? ''));
    return res.status(200).json({ ok: true, data: { user } });
  } catch (err) {
    const friendly = toClientFriendlyError(err);
    return res.status(friendly.status >= 400 ? friendly.status : 401).json({
      ok: false,
      error: friendly.message,
      errorType: friendly.errorType,
    });
  }
}
