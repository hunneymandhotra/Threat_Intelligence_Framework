import { NextResponse } from 'next/server';

export async function GET(
  request: Request,
  context: { params: Promise<{ jobId: string }> }
) {
  try {
    const { jobId } = await context.params;

    if (!jobId) {
      return NextResponse.json({ error: 'Job ID is required' }, { status: 400 });
    }

    const response = await fetch(`http://127.0.0.1:5000/api/status/${encodeURIComponent(jobId)}`, {
      cache: 'no-store'
    });

    if (!response.ok) {
      const errText = await response.text();
      return NextResponse.json({ error: errText || 'Failed to fetch job status' }, { status: response.status });
    }

    const data = await response.json();
    return NextResponse.json(data);
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Connection to backend failed' }, { status: 503 });
  }
}
