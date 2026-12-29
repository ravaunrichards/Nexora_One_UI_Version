const AUDIO_TYPES = new Set(['audio/mpeg','audio/wav','audio/x-wav','audio/ogg','audio/mp4','audio/aac','audio/webm']);
const VIDEO_TYPES = new Set(['video/mp4','video/webm','video/ogg']);
const AUDIO_EXTENSIONS = new Set(['mp3','wav','ogg','m4a','aac','weba','webm']);
const VIDEO_EXTENSIONS = new Set(['mp4','webm','ogv']);
export type MediaKind = 'audio' | 'video';
export function getSupportedMediaKind(file: { name: string; mimeType?: string }): MediaKind | null {
 const mime = (file.mimeType ?? '').split(';',1)[0].trim().toLocaleLowerCase();
 if (mime) return AUDIO_TYPES.has(mime) ? 'audio' : VIDEO_TYPES.has(mime) ? 'video' : null;
 const ext = file.name.split('.').pop()?.toLocaleLowerCase() ?? '';
 return AUDIO_EXTENSIONS.has(ext) ? 'audio' : VIDEO_EXTENSIONS.has(ext) ? 'video' : null;
}
