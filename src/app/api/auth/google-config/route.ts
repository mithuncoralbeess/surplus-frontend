import { NextResponse } from 'next/server';

export async function GET() {
  const clientId = String(process.env.GOOGLE_CLIENT_ID || '').trim();
  const clientSecret = String(process.env.GOOGLE_CLIENT_SECRET || '').trim();

  const configured =
    Boolean(clientId) &&
    Boolean(clientSecret) &&
    !clientId.includes('your_') &&
    !clientSecret.includes('your_');

  return NextResponse.json({ configured });
}
