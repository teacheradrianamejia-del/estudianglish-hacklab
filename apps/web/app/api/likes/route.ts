import { NextRequest, NextResponse } from 'next/server';
import { neon } from '@neondatabase/serverless';

const sql = neon(process.env.DATABASE_URL!);

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId');

    if (!userId) {
      return NextResponse.json({ error: 'User ID required' }, { status: 400 });
    }

    const likes = await sql`SELECT post_id FROM likes WHERE user_id = ${userId}`;
    const likedPostIds = likes.map(like => like.post_id);
    
    return NextResponse.json(likedPostIds);
  } catch (error) {
    console.error('Error fetching likes:', error);
    return NextResponse.json({ error: 'Failed to fetch likes' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { postId, userId } = body;

    if (!postId || !userId) {
      return NextResponse.json({ error: 'Post ID and User ID required' }, { status: 400 });
    }

    // Toggle like (insert or delete)
    const existing = await sql`SELECT * FROM likes WHERE post_id = ${postId} AND user_id = ${userId}`;

    if (existing.length > 0) {
      // Unlike
      await sql`DELETE FROM likes WHERE post_id = ${postId} AND user_id = ${userId}`;
      return NextResponse.json({ liked: false });
    } else {
      // Like
      await sql`INSERT INTO likes (post_id, user_id) VALUES (${postId}, ${userId})`;
      return NextResponse.json({ liked: true });
    }
  } catch (error) {
    console.error('Error toggling like:', error);
    return NextResponse.json({ error: 'Failed to toggle like' }, { status: 500 });
  }
}
