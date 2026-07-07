import { NextResponse } from 'next/server';

export async function GET() {
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 1200);

    const res = await fetch('http://127.0.0.1:5000/', {
      signal: controller.signal,
      cache: 'no-store'
    });
    
    clearTimeout(timeoutId);

    if (res.status === 200 || res.status === 404) {
      return NextResponse.json({ online: true });
    }
    return NextResponse.json({ online: false });
  } catch (error) {
    return NextResponse.json({ online: false });
  }
}
