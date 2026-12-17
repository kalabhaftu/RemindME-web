import { NextResponse } from 'next/server';
import { v2 as cloudinary } from 'cloudinary';
import { getAuthenticatedUser } from '@/lib/auth-helper';
import { isValidAvatarUpload, readBoundedRequestBody } from '@/lib/avatar-upload';

const MAX_AVATAR_REQUEST_BYTES = 6 * 1024 * 1024;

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

    const contentType = request.headers.get('content-type');
    if (!contentType?.toLowerCase().startsWith('multipart/form-data;')) {
      return NextResponse.json({ error: 'Choose an image to upload' }, { status: 400 });
    }

    // Reject oversized declared bodies early, then apply the same cap while streaming
    // so chunked requests without Content-Length cannot bypass the memory bound.
    const contentLength = Number(request.headers.get('content-length'));
    if (Number.isFinite(contentLength) && contentLength > MAX_AVATAR_REQUEST_BYTES) {
      return NextResponse.json({ error: 'Image must be 5 MB or smaller' }, { status: 413 });
    }

    const boundedBody = await readBoundedRequestBody(request.body, MAX_AVATAR_REQUEST_BYTES);
    if (!boundedBody) {
      return NextResponse.json({ error: 'Image must be 5 MB or smaller' }, { status: 413 });
    }

    let formData: FormData;
    try {
      const boundedRequest = new Request(request.url, {
        method: 'POST',
        headers: { 'content-type': contentType },
        body: Buffer.from(boundedBody),
      });
      formData = await boundedRequest.formData();
    } catch {
      return NextResponse.json({ error: 'Choose an image to upload' }, { status: 400 });
    }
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
