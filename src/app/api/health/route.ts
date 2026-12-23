import { NextResponse } from 'next/server';

export async function GET() {
  return NextResponse.json({
    status: 'ok',
    service: 'amrita-research-connect',
    timestamp: new Date().toISOString(),
  });
}
