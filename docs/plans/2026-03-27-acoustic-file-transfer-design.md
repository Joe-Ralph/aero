# Acoustic File Transfer Web App - Design

## 1. Project Overview

**Goal:** Build a client-side browser-based web application that transfers files between devices exclusively using sound waves via the device's speakers and microphone.

**Environment:** Noisy, open-air environment using audible spectrum (not ultrasonic) for maximum compatibility.

**Key Constraints:**
- Complete offline capability after initial load
- No backend server for data routing
- High latency and ultra-low bandwidth (~1-3 kbps)
- Aggressive payload optimization required

## 2. Technology Stack

- **Framework:** React 18 + Vite
- **Styling:** Tailwind CSS (mobile-first)
- **Audio DSP:** Quiet.js (audible-7k-channel-0 profile)
- **Serialization:** protobuf.js
- **Build:** Vite with static output

## 3. Protocol & Data Architecture

### 3.1 Protobuf Schema (FileTransfer.proto)

```protobuf
syntax = "proto3";

package acoustictransfer;

message FileMetadata {
  string filename = 1;
  int32 file_size = 2;
  string mime_type = 3;
  int32 total_chunks = 4;
}

message FileChunk {
  int32 chunk_id = 1;
  bytes payload = 2;
}

message ChunkRequest {
  repeated int32 missing_chunk_ids = 1;
}

message TransferControl {
  enum ControlType {
    CHUNK_NACK = 0;    // Request retransmission of specific chunk
    EOF = 1;           // End of file marker
    ACK = 2;           // Acknowledgment
  }
  ControlType type = 1;
  oneof payload {
    ChunkRequest chunk_request = 2;
  }
}
```

### 3.2 Chunking Engine

- **Max chunk size:** 64-128 bytes (survives acoustic interference)
- **Process:**
  1. Read File as ArrayBuffer
  2. Slice into fixed-size chunks
  3. Wrap in Protobuf FileChunk
  4. Queue for transmission

### 3.3 Transmission Protocol

1. **Preamble:** Transmit FileMetadata 3 times repeatedly
2. **Sequential Broadcast:** Transmit chunks with 50ms delay between transmissions
3. **ACK/NACK:** Receiver requests missing/corrupted chunks via ChunkRequest
4. **EOF:** Transmit EOF control message

### 3.4 Error Recovery

- **Duplicate detection:** Ignore chunks with already-received chunk_id
- **Corruption detection:** Protobuf decode failure triggers automatic NACK
- **Missing chunks:** Track gaps, "Request Missing" triggers retransmission
- **Retry limit:** Max 3 retransmission attempts per chunk

## 4. UI/UX & State Management

### 4.1 Permission Flow

```
Landing Page
    │
    ├── [Send] ──→ File Select → Show Transfer Time Estimate → Confirm → Transmitting
    │
    └── [Receive] ──→ Permission Modal → (user grants mic) → Listening
```

### 4.2 Sender Interface

- **File Picker:** Drag-and-drop zone + file input
- **Warning:** Always show transfer time estimate before starting
- **Active State:** Animated radial soundwave graphic
- **Progress:** (chunks_sent / total_chunks) * 100
- **Complete:** Success message with file info

### 4.3 Receiver Interface

- **Permission Modal:** Explain why mic access needed before invoking getUserMedia
- **Error State:** Friendly message if permission denied with instructions
- **Listening State:** Animated "Listening..." indicator
- **Receiving State:** Show filename + progress bar
- **Completion:** Reconstruct ArrayBuffer → Blob → Auto-download

### 4.4 Transfer Time Estimation

- Display before transfer starts: "Estimated time: X-Y minutes"
- Calculation: `file_size_bytes / 150` to `file_size_bytes / 400` seconds (1-3 kbps range)
- Show warning for large files

## 5. Component Architecture

```
src/
├── components/
│   ├── Landing.tsx
│   ├── Sender/
│   │   ├── FilePicker.tsx
│   │   ├── TransferEstimate.tsx
│   │   ├── Transmitting.tsx
│   │   └── ProgressBar.tsx
│   ├── Receiver/
│   │   ├── PermissionModal.tsx
│   │   ├── Listening.tsx
│   │   └── Receiving.tsx
│   └── shared/
│       ├── SoundwaveAnimation.tsx
│       └── ErrorMessage.tsx
├── hooks/
│   ├── useAudioEngine.ts      # Quiet.js init, TX/RX
│   ├── useChunking.ts         # File → chunks
│   ├── useProtocol.ts        # Metadata, sequencing
│   └── useRecovery.ts        # Missing chunk tracking
├── lib/
│   ├── protobuf/
│   │   ├── FileTransfer.proto
│   │   └── schema.ts          # Generated protobuf types
│   └── audio/
│       └── constants.ts       # Chunk size, delays, etc.
├── App.tsx
└── main.tsx
```

## 6. Browser Compatibility

- Initialize Quiet.js strictly inside user gesture (button click)
- Handle AudioContext suspension gracefully
- Support Chrome, Firefox, Safari (latest versions)
- Require getUserMedia for microphone access

## 7. Out of Scope

- Ultrasonic frequencies (use audible only)
- Direct peer-to-peer via WebRTC
- File compression (beyond protobuf)
- Multi-file transfers (single file at a time)
