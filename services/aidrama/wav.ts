// Adapted from EvoLinkAI/ai-short-drama, Apache-2.0. Local PCM validation and bounded padding added.
interface WavInfo {
  byteRate: number;
  blockAlign: number;
  dataSize: number;
  dataOffset: number;
}
function parseWavInfo(buffer: Buffer): WavInfo | null {
  if (buffer.length < 44) return null;
  if (buffer.subarray(0, 4).toString("ascii") !== "RIFF") return null;
  if (buffer.subarray(8, 12).toString("ascii") !== "WAVE") return null;

  let offset = 12;
  let byteRate = 0;
  let blockAlign = 0;
  let dataSize = 0;
  let dataOffset = 0;

  while (offset + 8 <= buffer.length) {
    const chunkId = buffer.subarray(offset, offset + 4).toString("ascii");
    const chunkSize = buffer.readUInt32LE(offset + 4);
    const chunkStart = offset + 8;
    const chunkEnd = chunkStart + chunkSize;
    if (chunkEnd > buffer.length) return null;

    if (chunkId === "fmt ") {
      if (chunkSize < 16) return null;
      const channels = buffer.readUInt16LE(chunkStart + 2),
        rate = buffer.readUInt32LE(chunkStart + 4);
      if (
        buffer.readUInt16LE(chunkStart) !== 1 ||
        ![1, 2].includes(channels) ||
        rate < 8000 ||
        rate > 48000 ||
        buffer.readUInt16LE(chunkStart + 14) !== 16 ||
        buffer.readUInt16LE(chunkStart + 12) !== channels * 2 ||
        buffer.readUInt32LE(chunkStart + 8) !== rate * channels * 2
      )
        return null;
      byteRate = buffer.readUInt32LE(chunkStart + 8);
      blockAlign = buffer.readUInt16LE(chunkStart + 12);
    } else if (chunkId === "data") {
      dataSize = chunkSize;
      dataOffset = chunkStart;
      break;
    }

    offset = chunkEnd + (chunkSize % 2);
  }

  if (byteRate <= 0 || blockAlign <= 0 || dataSize <= 0 || dataOffset <= 0) {
    return null;
  }

  return {
    byteRate,
    blockAlign,
    dataSize,
    dataOffset,
  };
}

function getWavDurationMs(buffer: Buffer): number | null {
  const info = parseWavInfo(buffer);
  if (!info) return null;
  return Math.round((info.dataSize / info.byteRate) * 1000);
}

function toBlockAlignedByteLength(
  byteLength: number,
  blockAlign: number,
): number {
  if (blockAlign <= 1) return byteLength;
  return Math.floor(byteLength / blockAlign) * blockAlign;
}

function padWavToMinDuration(buffer: Buffer, targetDurationMs: number): Buffer {
  const info = parseWavInfo(buffer);
  if (!info) {
    throw new Error("LIPSYNC_AUDIO_WAV_PARSE_FAILED");
  }

  const currentDurationMs = Math.round((info.dataSize / info.byteRate) * 1000);
  if (currentDurationMs >= targetDurationMs) {
    return buffer;
  }

  const targetBytesRaw = Math.ceil((targetDurationMs / 1000) * info.byteRate);
  const targetBytes = toBlockAlignedByteLength(targetBytesRaw, info.blockAlign);
  const additionalBytes = targetBytes - info.dataSize;
  if (additionalBytes <= 0) return buffer;

  const header = buffer.subarray(0, info.dataOffset);
  const originalData = buffer.subarray(
    info.dataOffset,
    info.dataOffset + info.dataSize,
  );
  const silenceData = Buffer.alloc(additionalBytes, 0);
  const merged = Buffer.concat([header, originalData, silenceData]);

  merged.writeUInt32LE(merged.length - 8, 4);
  let offset = 12;
  while (offset + 8 <= merged.length) {
    const chunkId = merged.subarray(offset, offset + 4).toString("ascii");
    const chunkSize = merged.readUInt32LE(offset + 4);
    if (chunkId === "data") {
      merged.writeUInt32LE(info.dataSize + additionalBytes, offset + 4);
      break;
    }
    offset = offset + 8 + chunkSize + (chunkSize % 2);
  }

  return merged;
}

// Keep full dialogue for review. Never silently cut a line to fit the shot.
export function prepareVoice(buffer: Buffer, durationMs: number) {
  const actual = getWavDurationMs(buffer);
  if (
    !actual ||
    !Number.isFinite(durationMs) ||
    durationMs < 1 ||
    durationMs > 120000
  )
    throw Error("invalid duration");
  if (actual > durationMs + 1) throw Error("dialogue exceeds shot duration");
  return padWavToMinDuration(buffer, durationMs);
}
