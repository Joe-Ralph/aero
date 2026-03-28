export interface FileMetadata {
  filename: string;
  file_size: number;
  mime_type: string;
  total_chunks: number;
}

export interface FileChunk {
  chunk_id: number;
  payload: Uint8Array;
}

export interface ChunkRequest {
  missing_chunk_ids: number[];
}

export type ControlType = 'CHUNK_NACK' | 'EOF' | 'ACK';

export interface TransferControl {
  type: ControlType;
  chunk_request?: ChunkRequest;
}

// Simple text-based encoding with clear delimiters
const METADATA_PREFIX = 'META:';
const CHUNK_PREFIX = 'CHUNK:';
const EOF_PREFIX = 'EOF:';
const NACK_PREFIX = 'NACK:';

export function encodeMetadata(meta: FileMetadata): Uint8Array {
  const data = {
    f: meta.filename,
    s: meta.file_size,
    m: meta.mime_type,
    t: meta.total_chunks,
  };
  const json = JSON.stringify(data);
  return new TextEncoder().encode(METADATA_PREFIX + json);
}

export function decodeMetadata(data: Uint8Array): FileMetadata | null {
  try {
    const str = new TextDecoder().decode(data);
    if (!str.startsWith(METADATA_PREFIX)) return null;
    const json = str.slice(METADATA_PREFIX.length);
    const parsed = JSON.parse(json);
    return {
      filename: parsed.f || '',
      file_size: parsed.s || 0,
      mime_type: parsed.m || 'application/octet-stream',
      total_chunks: parsed.t || 0,
    };
  } catch {
    return null;
  }
}

export function encodeChunk(chunk: FileChunk): Uint8Array {
  const data = {
    id: chunk.chunk_id,
    p: Array.from(chunk.payload),
  };
  const json = JSON.stringify(data);
  return new TextEncoder().encode(CHUNK_PREFIX + json);
}

export function decodeChunk(data: Uint8Array): FileChunk | null {
  try {
    const str = new TextDecoder().decode(data);
    if (!str.startsWith(CHUNK_PREFIX)) return null;
    const json = str.slice(CHUNK_PREFIX.length);
    const parsed = JSON.parse(json);
    return {
      chunk_id: parsed.id,
      payload: new Uint8Array(parsed.p),
    };
  } catch {
    return null;
  }
}

export function encodeChunkRequest(request: ChunkRequest): Uint8Array {
  const json = JSON.stringify({ ids: request.missing_chunk_ids });
  return new TextEncoder().encode(NACK_PREFIX + json);
}

export function decodeChunkRequest(data: Uint8Array): ChunkRequest | null {
  try {
    const str = new TextDecoder().decode(data);
    if (!str.startsWith(NACK_PREFIX)) return null;
    const json = str.slice(NACK_PREFIX.length);
    const parsed = JSON.parse(json);
    return { missing_chunk_ids: parsed.ids || [] };
  } catch {
    return null;
  }
}

export function encodeEOF(): Uint8Array {
  return new TextEncoder().encode(EOF_PREFIX);
}

export function isEOF(data: Uint8Array): boolean {
  try {
    return new TextDecoder().decode(data).startsWith(EOF_PREFIX);
  } catch {
    return false;
  }
}
