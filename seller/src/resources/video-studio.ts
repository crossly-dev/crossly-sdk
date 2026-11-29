import type { HttpClient, IdempotencyOpts } from './_shared.js';

/**
 * Listing-video upload by URL — the path Crossly's Video Studio uses to save a rendered edit, open to any client.
 *
 * 1. `uploadUrl()` presigns an R2 PUT for one listing video (Content-Type `video/mp4`, any length up to `maxBytes`,
 *    15 minutes). PUT the MP4 there with `Content-Type: video/mp4` (or hand the URL to a renderer that uploads).
 * 2. `finalize({ objectKey, listingId? })` checks the object (exists, MP4, size) and, with `listingId`, sets it as
 *    that listing's video. Idempotent per `objectKey`. Without `listingId`, send the returned `videoUrl` as the
 *    listing's `videoUrl` yourself.
 */
export interface VideoStudioUploadTarget {
  uploadUrl: string;
  objectKey: string;
  publicUrl: string;
  contentType: 'video/mp4';
  /** Epoch milliseconds. */
  expiresAt: number;
  maxBytes: number;
}

export interface FinalizeVideoStudioBody {
  objectKey: string;
  listingId?: string;
  width?: number;
  height?: number;
  jobId?: string;
  credits?: number;
}

export interface FinalizedVideoStudioUpload {
  videoUrl: string;
  objectKey: string;
  bytes: number;
  contentType: string;
  width: number | null;
  height: number | null;
  listingId: string | null;
}

export class VideoStudioResource {
  constructor(private http: HttpClient) {}

  /** Presign an R2 PUT for a listing video. Requires `listings:write`. */
  uploadUrl() {
    return this.http.request<VideoStudioUploadTarget>({ method: 'POST', path: '/v1/video-studio/upload-url', body: {} });
  }

  /** Check the uploaded video and (with `listingId`) attach it to the listing. Requires `listings:write`. */
  finalize(body: FinalizeVideoStudioBody, opts: IdempotencyOpts = {}) {
    return this.http.request<FinalizedVideoStudioUpload>({
      method: 'POST',
      path: '/v1/video-studio/finalize',
      body,
      idempotencyKey: opts.idempotencyKey,
    });
  }
}
