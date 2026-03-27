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

export function encodeMetadata(meta: FileMetadata): Uint8Array {
  const parts: string[] = [];
  parts.push(`1${meta.filename.length.toString().padStart(3, '0')}${meta.filename}`);
  parts.push(`2${meta.file_size.toString().length.toString().padStart(3, '0')}${meta.file_size}`);
  parts.push(`3${meta.mime_type.length.toString().padStart(3, '0')}${meta.mime_type}`);
  parts.push(`4${meta.total_chunks.toString().length.toString().padStart(3, '0')}${meta.total_chunks}`);
  return new TextEncoder().encode(parts.join('|'));
}

export function decodeMetadata(data: Uint8Array): FileMetadata | null {
  try {
    const str = new TextDecoder().decode(data);
    const parts = str.split('|');
    const meta: Record<string, string> = {};
    for (const part of parts) {
      if (part.length < 4) continue;
      const fieldId = part[0];
      const len = parseInt(part.slice(1, 4), 10);
      const value = part.slice(4, 4 + len);
      meta[fieldId] = value;
    }
    return {
      filename: meta['1'] || '',
      file_size: parseInt(meta['2'] || '0', 10),
      mime_type: meta['3'] || 'application/octet-stream',
      total_chunks: parseInt(meta['4'] || '0', 10),
    };
  } catch {
    return null;
  }
}

export function encodeChunk(chunk: FileChunk): Uint8Array {
  const id = chunk.chunk_id.toString().padStart(6, '0');
  const len = chunk.payload.length.toString().padStart(4, '0');
  const combined = id + len + Array.from(chunk.payload).join(',');
  return new TextEncoder().encode(combined);
}

export function decodeChunk(data: Uint8Array): FileChunk | null {
  try {
    const str = new TextDecoder().decode(data);
    if (str.length < 10) return null;
    const chunk_id = parseInt(str.slice(0, 6), 10);
    const len = parseInt(str.slice(6, 10), 10);
    const payloadStr = str.slice(10);
    const payloadArr = payloadStr.split(',').filter(x => x).map(x => parseInt(x, 10));
    if (payloadArr.length !== len) return null;
    return { chunk_id, payload: new Uint8Array(payloadArr) };
  } catch {
    return null;
  }
}

export function encodeChunkRequest(request: ChunkRequest): Uint8Array {
  const ids = request.missing_chunk_ids.map(id => id.toString().padStart(6, '0')).join(',');
  return new TextEncoder().encode(`NACK:${ids}`);
}

export function decodeChunkRequest(data: Uint8Array): ChunkRequest | null {
  try {
    const str = new TextDecoder().decode(data);
    if (!str.startsWith('NACK:')) return null;
    const ids = str.slice(5).split(',').filter(x => x).map(x => parseInt(x, 10));
    return { missing_chunk_ids: ids };
  } catch {
    return null;
  }
}

export function encodeEOF(): Uint8Array {
  return new TextEncoder().encode('EOF:');
}

export function isEOF(data: Uint8Array): boolean {
  try {
    return new TextDecoder().decode(data).startsWith('EOF:');
  } catch {
    return false;
  }
}
