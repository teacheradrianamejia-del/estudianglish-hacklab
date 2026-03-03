import { NextRequest, NextResponse } from 'next/server';
import { neon } from '@neondatabase/serverless';

const sql = neon(process.env.DATABASE_URL!);

const ADMIN_PASSCODE = "ESTUDIANGLISH2026";

export async function GET() {
  try {
    const posts = await sql`SELECT * FROM posts ORDER BY created_at DESC`;
    return NextResponse.json(posts);
  } catch (error) {
    console.error('Error fetching posts:', error);
    return NextResponse.json({ error: 'Failed to fetch posts' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { adminPasscode, title, description, type, url, thumbnail, tags, featured } = body;

    // Check admin passcode
    if (adminPasscode !== ADMIN_PASSCODE) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const result = await sql`
      INSERT INTO posts (title, description, type, url, thumbnail, tags, featured)
      VALUES (${title}, ${description}, ${type}, ${url}, ${thumbnail || ''}, ${tags}, ${featured})
      RETURNING *
    `;

    return NextResponse.json(result[0], { status: 201 });
  } catch (error) {
    console.error('Error creating post:', error);
    return NextResponse.json({ error: 'Failed to create post' }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const { adminPasscode, id, title, description, type, url, thumbnail, tags, featured } = body;

    // Check admin passcode
    if (adminPasscode !== ADMIN_PASSCODE) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const result = await sql`
      UPDATE posts
      SET title = ${title}, description = ${description}, type = ${type}, 
          url = ${url}, thumbnail = ${thumbnail || ''}, tags = ${tags}, featured = ${featured}
      WHERE id = ${id}
      RETURNING *
    `;

    if (result.length === 0) {
      return NextResponse.json({ error: 'Post not found' }, { status: 404 });
    }

    return NextResponse.json(result[0]);
  } catch (error) {
    console.error('Error updating post:', error);
    return NextResponse.json({ error: 'Failed to update post' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    const adminPasscode = searchParams.get('adminPasscode');

    // Check admin passcode
    if (adminPasscode !== ADMIN_PASSCODE) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (!id) {
      return NextResponse.json({ error: 'Post ID required' }, { status: 400 });
    }

    await sql`DELETE FROM posts WHERE id = ${id}`;

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting post:', error);
    return NextResponse.json({ error: 'Failed to delete post' }, { status: 500 });
  }
}
