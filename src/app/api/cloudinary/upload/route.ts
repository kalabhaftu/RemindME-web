import { NextResponse } from 'next/server';
import { v2 as cloudinary } from 'cloudinary';
import { getAuthenticatedUser } from '@/lib/auth-helper';
import { isValidAvatarUpload } from '@/lib/avatar-upload';

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

export async function POST(request: Request) {
  try {
    const { user } = await getAuthenticatedUser(request);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Leave room for multipart headers while rejecting oversized bodies before parsing.
    const contentLength = Number(request.headers.get('content-length'));
    if (Number.isFinite(contentLength) && contentLength > 6 * 1024 * 1024) {
      return NextResponse.json({ error: 'Image must be 5 MB or smaller' }, { status: 413 });
    }

    const formData = await request.formData();
    const file = formData.get('file');
    if (!isValidAvatarUpload(file)) {
      return NextResponse.json({ error: 'Choose a supported image up to 5 MB' }, { status: 400 });
    }

    if (!process.env.CLOUDINARY_CLOUD_NAME || !process.env.CLOUDINARY_API_KEY || !process.env.CLOUDINARY_API_SECRET) {
      return NextResponse.json({ error: 'Image uploads are temporarily unavailable' }, { status: 503 });
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const uploadedUrl = await new Promise<string>((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          folder: `remindme/avatars/${user.id}`,
          resource_type: 'image',
        },
        (error, result) => {
          if (error) reject(error);
          else if (result?.secure_url) resolve(result.secure_url);
          else reject(new Error('Cloudinary returned no image URL'));
        }
      );
      stream.end(buffer);
    });

    return NextResponse.json({ url: uploadedUrl });
  } catch {
    return NextResponse.json({ error: 'Image upload failed. Choose the image again to retry.' }, { status: 502 });
  }
}
