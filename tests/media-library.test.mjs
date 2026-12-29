import test from 'node:test';
import assert from 'node:assert/strict';
import { getSupportedMediaKind } from '../src/utils/media-library.ts';
test('classifies supported audio formats',()=>{for(const mimeType of ['audio/mpeg','audio/wav','audio/ogg','audio/mp4','audio/aac','audio/webm'])assert.equal(getSupportedMediaKind({name:'x.bin',mimeType}),'audio');});
test('classifies supported video formats',()=>{for(const mimeType of ['video/mp4','video/webm','video/ogg'])assert.equal(getSupportedMediaKind({name:'x.bin',mimeType}),'video');});
test('rejects unsupported types and uses extension only without MIME',()=>{assert.equal(getSupportedMediaKind({name:'x.exe',mimeType:'application/octet-stream'}),null);assert.equal(getSupportedMediaKind({name:'x.mp3'}),'audio');assert.equal(getSupportedMediaKind({name:'x.mp4'}),'video');});
