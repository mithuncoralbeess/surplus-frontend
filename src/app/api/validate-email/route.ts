import { NextRequest, NextResponse } from 'next/server';
import { verifyEmailServer } from '../../../lib/security/serverEmailValidator';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const rawEmail = typeof body?.email === 'string' ? body.email : '';
    const result = await verifyEmailServer(rawEmail);

    return NextResponse.json({
      success: result.valid,
      ...result,
    });
  } catch (err) {
    console.error('[API /api/validate-email] Unexpected error:', err);
    return NextResponse.json(
      {
        success: false,
        valid: false,
        reason: 'format',
        message: 'Unable to validate email address.',
      },
      { status: 400 }
    );
  }
}
