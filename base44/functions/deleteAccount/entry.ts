import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

// Apna account delete — identity sirf auth token se aati hai, kabhi body se nahi.
export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'unauthorized' }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const confirm = String(body.confirm_email || '').trim().toLowerCase();
    if (!confirm) return Response.json({ error: 'confirm_required' }, { status: 400 });
    if (confirm !== String(user.email || '').trim().toLowerCase()) {
      return Response.json({ error: 'email_mismatch' }, { status: 400 });
    }

    await base44.asServiceRole.entities.User.delete(user.id);
    return Response.json({ ok: true });
  } catch (error) {
    return Response.json({ error: error.message || 'Could not delete the account' }, { status: 500 });
  }
}