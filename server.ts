import 'dotenv/config';
import { execFile } from 'child_process';
import crypto from 'crypto';
import express from 'express';
import fs from 'fs/promises';
import http from 'http';
import os from 'os';
import path from 'path';
import { promisify } from 'util';
import { createServer as createViteServer } from 'vite';
import { WebSocket, WebSocketServer } from 'ws';
import { z } from 'zod';
import {
  findAlternateVideoId,
  getAlbumDetail,
  getArtistDetail,
  getHomeFeed,
  getPlaylistDetail,
  getSearchSuggestions,
  getTrackLyrics,
  getUpNextTracks,
  resolveAudioDownloadUrl,
  searchMusic,
} from './src/server/ytmusicCore.ts';

const execFileAsync = promisify(execFile);

const PORT = 3000;

const ALLOWED_IMAGE_HOSTS = [
  '.googleusercontent.com',
  '.ytimg.com',
  '.ggpht.com',
];

function isAllowedImageUrl(raw: string): URL | null {
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
    const host = parsed.hostname.toLowerCase();
    const ok = ALLOWED_IMAGE_HOSTS.some((suffix) => host.endsWith(suffix) || host === suffix.slice(1));
    return ok ? parsed : null;
  } catch {
    return null;
  }
}

async function startServer() {
  const app = express();
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, app: 'Auronix', author: 'Piyush Singh (Senpai Ronzai)' });
  });

  app.get('/api/image', async (req, res) => {
    const rawUrl = typeof req.query.url === 'string' ? req.query.url : '';
    const parsed = isAllowedImageUrl(rawUrl);
    if (!parsed) {
      res.status(400).send('Invalid image URL');
      return;
    }

    try {
      const upstream = await fetch(parsed.toString(), {
        headers: {
          'User-Agent': 'Mozilla/5.0',
          Referer: 'https://music.youtube.com/',
        },
        signal: AbortSignal.timeout(6000),
      });
      if (!upstream.ok) {
        res.status(upstream.status).send('Image unavailable');
        return;
      }
      const contentType = upstream.headers.get('content-type') || 'image/jpeg';
      if (!contentType.startsWith('image/')) {
        res.status(415).send('Unsupported media type');
        return;
      }
      const buffer = Buffer.from(await upstream.arrayBuffer());
      res.setHeader('Content-Type', contentType);
      res.setHeader('Cache-Control', 'public, max-age=86400');
      res.send(buffer);
    } catch {
      res.status(502).send('Image fetch error');
    }
  });

  app.get('/api/music/home', async (req, res) => {
    try {
      const region = typeof req.query.region === 'string' ? req.query.region : 'IN';
      const data = await getHomeFeed(region);
      res.json(data);
    } catch (err) {
      console.error('Home feed error:', err);
      res.status(500).json({ error: 'Failed to load YouTube Music home feed' });
    }
  });

  const searchSchema = z.object({
    q: z.string().min(1).max(160),
    filter: z.enum(['all', 'song', 'video', 'album', 'artist', 'playlist']).default('all'),
    region: z.string().optional(),
  });

  app.get('/api/music/search', async (req, res) => {
    const parsed = searchSchema.safeParse({
      q: req.query.q,
      filter: req.query.filter || 'all',
      region: req.query.region,
    });
    if (!parsed.success) {
      res.status(400).json({ error: 'Please enter a valid search query' });
      return;
    }
    try {
      const data = await searchMusic(parsed.data.q, parsed.data.filter, parsed.data.region);
      res.json(data);
    } catch (err) {
      console.error('Search error:', err);
      res.status(500).json({ error: 'Failed to search YouTube Music' });
    }
  });

  app.get('/api/music/suggestions', async (req, res) => {
    const q = typeof req.query.q === 'string' ? req.query.q.slice(0, 120) : '';
    const region = typeof req.query.region === 'string' ? req.query.region : undefined;
    try {
      const suggestions = await getSearchSuggestions(q, region);
      res.json({ suggestions });
    } catch {
      res.json({ suggestions: [] });
    }
  });

  app.get('/api/music/album/:id', async (req, res) => {
    const id = req.params.id;
    const region = typeof req.query.region === 'string' ? req.query.region : undefined;
    if (!id || id.length > 80) {
      res.status(400).json({ error: 'Invalid album ID' });
      return;
    }
    try {
      const data = await getAlbumDetail(id, region);
      res.json(data);
    } catch (err) {
      console.error('Album error:', err);
      res.status(500).json({ error: 'Failed to load album' });
    }
  });

  app.get('/api/music/playlist/:id', async (req, res) => {
    const id = req.params.id;
    const region = typeof req.query.region === 'string' ? req.query.region : undefined;
    if (!id || id.length > 100) {
      res.status(400).json({ error: 'Invalid playlist ID' });
      return;
    }
    try {
      const data = await getPlaylistDetail(id, region);
      res.json(data);
    } catch (err) {
      console.error('Playlist error:', err);
      res.status(500).json({ error: 'Failed to load playlist' });
    }
  });

  app.get('/api/music/artist/:id', async (req, res) => {
    const id = req.params.id;
    const region = typeof req.query.region === 'string' ? req.query.region : undefined;
    if (!id || id.length > 80) {
      res.status(400).json({ error: 'Invalid artist ID' });
      return;
    }
    try {
      const data = await getArtistDetail(id, region);
      res.json(data);
    } catch (err) {
      console.error('Artist error:', err);
      res.status(500).json({ error: 'Failed to load artist' });
    }
  });

  app.get('/api/music/upnext/:videoId', async (req, res) => {
    const videoId = req.params.videoId;
    const region = typeof req.query.region === 'string' ? req.query.region : undefined;
    if (!videoId || !/^[a-zA-Z0-9_-]{6,20}$/.test(videoId)) {
      res.status(400).json({ error: 'Invalid video ID' });
      return;
    }
    try {
      const tracks = await getUpNextTracks(videoId, region);
      res.json({ tracks });
    } catch (err) {
      console.error('UpNext error:', err);
      res.status(500).json({ error: 'Failed to load radio queue' });
    }
  });

  app.get('/api/music/alternate', async (req, res) => {
    const title = typeof req.query.title === 'string' ? req.query.title : '';
    const artist = typeof req.query.artist === 'string' ? req.query.artist : '';
    const exclude = typeof req.query.exclude === 'string' ? req.query.exclude.split(',') : [];
    const region = typeof req.query.region === 'string' ? req.query.region : undefined;
    if (!title) {
      res.status(400).json({ error: 'Missing title' });
      return;
    }
    try {
      const videoId = await findAlternateVideoId(title, artist, exclude, region);
      res.json({ videoId });
    } catch {
      res.json({ videoId: null });
    }
  });

  app.get('/api/music/lyrics', async (req, res) => {
    const videoId = typeof req.query.videoId === 'string' ? req.query.videoId : '';
    const title = typeof req.query.title === 'string' ? req.query.title : '';
    const artist = typeof req.query.artist === 'string' ? req.query.artist : '';
    const duration = Number(req.query.duration || 0);
    const region = typeof req.query.region === 'string' ? req.query.region : undefined;

    if (!videoId && !title) {
      res.status(400).json({ error: 'Missing track metadata' });
      return;
    }
    try {
      const lyrics = await getTrackLyrics(videoId, title, artist, duration, region);
      res.json(lyrics);
    } catch {
      res.json({ source: 'none', synced: false, lines: [], plainText: '' });
    }
  });

  const downloadQuerySchema = z.object({
    videoId: z.string().regex(/^[a-zA-Z0-9_-]{6,20}$/).optional(),
    title: z.string().min(1).max(160),
    artist: z.string().max(140).optional().default(''),
    duration: z.coerce.number().min(0).max(36000).optional().default(0),
    format: z.enum(['mp3', 'mp4', 'm4a', 'flac']).optional().default('m4a'),
    thumbnail: z.string().max(800).optional().default(''),
    check: z.string().optional(),
  });

  async function resolveYtDlpBin(): Promise<string> {
    const localBin = path.resolve(process.cwd(), 'bin', 'yt-dlp');
    try {
      await fs.access(localBin);
      return localBin;
    } catch {
      return 'yt-dlp';
    }
  }

  async function tryYtDlpProbeYouTube(ytDlpBin: string, videoId: string): Promise<boolean> {
    try {
      const args = [
        '--no-playlist',
        '--simulate',
        '--quiet',
        '--no-warnings',
        '--js-runtimes',
        'node',
        '--socket-timeout',
        '5',
      ];
      if (process.env.YTDLP_COOKIES_PATH) {
        args.push('--cookies', process.env.YTDLP_COOKIES_PATH);
      }
      args.push(`https://music.youtube.com/watch?v=${videoId}`);
      await execFileAsync(ytDlpBin, args, { timeout: 9000 });
      return true;
    } catch {
      return false;
    }
  }

  async function tryYtDlpDownloadToPath(params: {
    ytDlpBin: string;
    targetUrl: string;
    outTemplate: string;
    isVideoMp4?: boolean;
    isYouTube?: boolean;
  }): Promise<string | null> {
    const args = ['--no-playlist', '--no-warnings', '--socket-timeout', '15'];
    if (params.isYouTube) {
      args.push('--js-runtimes', 'node');
      if (process.env.YTDLP_COOKIES_PATH) {
        args.push('--cookies', process.env.YTDLP_COOKIES_PATH);
      }
    }
    if (params.isVideoMp4 && params.isYouTube) {
      args.push(
        '-f',
        'bestvideo[ext=mp4][height<=1080]+bestaudio[ext=m4a]/best[ext=mp4]/best',
        '--merge-output-format',
        'mp4'
      );
    } else {
      args.push('-f', 'bestaudio/best');
    }
    args.push('-o', params.outTemplate, params.targetUrl);

    try {
      await execFileAsync(params.ytDlpBin, args, { timeout: 60000 });
      const dir = path.dirname(params.outTemplate);
      const prefix = path.basename(params.outTemplate).replace('.%(ext)s', '');
      const entries = await fs.readdir(dir);
      const match = entries.find((f) => f.startsWith(prefix) && !f.endsWith('.part'));
      return match ? path.join(dir, match) : null;
    } catch {
      return null;
    }
  }

  function extractSafeThumbnailUrl(rawThumb: string): URL | null {
    if (!rawThumb) return null;
    if (rawThumb.startsWith('/api/image?url=')) {
      try {
        const inner = decodeURIComponent(rawThumb.slice('/api/image?url='.length));
        return isAllowedImageUrl(inner);
      } catch {
        return null;
      }
    }
    return isAllowedImageUrl(rawThumb);
  }

  // Verified full-length yt-dlp download endpoint supporting ONLY mp3, mp4, m4a, and flac
  app.get('/api/music/download', async (req, res) => {
    const parsed = downloadQuerySchema.safeParse({
      videoId: typeof req.query.videoId === 'string' && req.query.videoId ? req.query.videoId : undefined,
      title: req.query.title,
      artist: req.query.artist,
      duration: req.query.duration,
      format: req.query.format || 'm4a',
      thumbnail: req.query.thumbnail,
      check: req.query.check,
    });

    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid download request (supported formats: mp3, mp4, m4a, flac)' });
      return;
    }

    const { videoId, title, artist, duration, format, thumbnail, check } = parsed.data;
    const tempFiles: string[] = [];

    try {
      const ytDlpBin = await resolveYtDlpBin();
      const resolved = await resolveAudioDownloadUrl(title, artist, duration);

      // If catalog resolver didn't find a verified JioSaavn/Audius match, check if yt-dlp can extract YouTube directly
      const canUseYouTubeDirectly =
        !resolved && videoId ? await tryYtDlpProbeYouTube(ytDlpBin, videoId) : false;

      if (!resolved && !canUseYouTubeDirectly) {
        res.status(404).json({
          error: 'Verified studio audio is unavailable for download on this track',
        });
        return;
      }

      const safeTitleBase = resolved
        ? resolved.safeBaseName
        : `${title} - ${artist || 'Auronix'}`
            .replace(/[^\w\s-]/g, '')
            .replace(/\s+/g, ' ')
            .trim()
            .slice(0, 80) || 'track';
      const matchedTitle = resolved ? resolved.matchedTitle : title;
      const matchedArtist = resolved ? resolved.matchedArtist : artist || 'Auronix';
      const finalFilename = `${safeTitleBase}.${format}`;

      if (check === '1') {
        res.json({
          available: true,
          filename: finalFilename,
          format,
          matchedTitle,
          matchedArtist,
          source: resolved ? `yt-dlp (${resolved.source})` : 'yt-dlp (youtube)',
        });
        return;
      }

      const jobId = crypto.randomUUID();
      const tmpDir = os.tmpdir();
      const outTemplate = path.join(tmpDir, `ronzai_${jobId}_ytdl.%(ext)s`);
      const outputPath = path.join(tmpDir, `ronzai_${jobId}_out.${format}`);
      tempFiles.push(outputPath);

      let inputPath: string | null = null;
      let alreadyFinalMp4 = false;

      // 1. Primary path: use yt-dlp on verified permaUrl (or YouTube watch URL if permitted)
      if (canUseYouTubeDirectly && videoId) {
        inputPath = await tryYtDlpDownloadToPath({
          ytDlpBin,
          targetUrl: `https://music.youtube.com/watch?v=${videoId}`,
          outTemplate,
          isVideoMp4: format === 'mp4',
          isYouTube: true,
        });
        if (inputPath) {
          tempFiles.push(inputPath);
          if (format === 'mp4' && inputPath.endsWith('.mp4')) {
            alreadyFinalMp4 = true;
          }
        }
      } else if (resolved?.permaUrl) {
        inputPath = await tryYtDlpDownloadToPath({
          ytDlpBin,
          targetUrl: resolved.permaUrl,
          outTemplate,
          isYouTube: false,
        });
        if (inputPath) tempFiles.push(inputPath);
      }

      // 2. Fallback path: direct authenticated audio fetch if extractor returned transient failure
      if (!inputPath && resolved) {
        const upstream = await fetch(resolved.url, {
          headers: {
            'User-Agent': 'Mozilla/5.0',
            ...(resolved.source === 'jiosaavn'
              ? {
                  Referer: 'https://www.jiosaavn.com/',
                  Origin: 'https://www.jiosaavn.com',
                }
              : {}),
          },
          signal: AbortSignal.timeout(30000),
        });

        if (!upstream.ok) {
          res.status(502).json({ error: 'Audio stream unavailable for download' });
          return;
        }

        const sourceBuffer = Buffer.from(await upstream.arrayBuffer());
        if (sourceBuffer.length < 16384) {
          res.status(502).json({ error: 'Incomplete audio stream received' });
          return;
        }

        const fallbackPath = path.join(tmpDir, `ronzai_${jobId}_in.${resolved.sourceExt}`);
        tempFiles.push(fallbackPath);
        await fs.writeFile(fallbackPath, sourceBuffer);
        inputPath = fallbackPath;
      }

      if (!inputPath) {
        res.status(502).json({ error: 'yt-dlp could not download audio for this track' });
        return;
      }

      if (alreadyFinalMp4) {
        const outBuffer = await fs.readFile(inputPath);
        res.setHeader('Content-Type', 'video/mp4');
        res.setHeader('Content-Length', String(outBuffer.length));
        res.setHeader('Content-Disposition', `attachment; filename="${finalFilename}"`);
        res.setHeader('X-Ronzai-Format', format);
        res.setHeader('X-Ronzai-Filename', encodeURIComponent(finalFilename));
        res.send(outBuffer);
        return;
      }

      // Fetch SSRF-validated artwork for mp4 video or mp3 cover embedding
      let coverPath: string | null = null;
      if (format === 'mp4' || format === 'mp3') {
        const safeThumbUrl = extractSafeThumbnailUrl(thumbnail);
        if (safeThumbUrl) {
          try {
            const imgRes = await fetch(safeThumbUrl.toString(), {
              headers: { 'User-Agent': 'Mozilla/5.0', Referer: 'https://music.youtube.com/' },
              signal: AbortSignal.timeout(5000),
            });
            const ct = imgRes.headers.get('content-type') || '';
            if (imgRes.ok && ct.startsWith('image/')) {
              const imgBuf = Buffer.from(await imgRes.arrayBuffer());
              if (imgBuf.length > 512) {
                coverPath = path.join(tmpDir, `ronzai_${jobId}_cover.img`);
                tempFiles.push(coverPath);
                await fs.writeFile(coverPath, imgBuf);
              }
            }
          } catch {
            coverPath = null;
          }
        }
      }

      const metaTitle = matchedTitle.slice(0, 120);
      const metaArtist = matchedArtist.slice(0, 120);

      if (format === 'flac') {
        await execFileAsync(
          'ffmpeg',
          [
            '-y',
            '-i',
            inputPath,
            '-vn',
            '-c:a',
            'flac',
            '-compression_level',
            '5',
            '-metadata',
            `title=${metaTitle}`,
            '-metadata',
            `artist=${metaArtist}`,
            outputPath,
          ],
          { timeout: 90000 }
        );
      } else if (format === 'mp3') {
        if (coverPath) {
          try {
            await execFileAsync(
              'ffmpeg',
              [
                '-y',
                '-i',
                inputPath,
                '-i',
                coverPath,
                '-map',
                '0:a',
                '-map',
                '1:v',
                '-c:a',
                'libmp3lame',
                '-b:a',
                '320k',
                '-c:v',
                'mjpeg',
                '-id3v2_version',
                '3',
                '-metadata:s:v',
                'title=Album cover',
                '-metadata:s:v',
                'comment=Cover (front)',
                '-metadata',
                `title=${metaTitle}`,
                '-metadata',
                `artist=${metaArtist}`,
                outputPath,
              ],
              { timeout: 90000 }
            );
          } catch {
            await execFileAsync(
              'ffmpeg',
              [
                '-y',
                '-i',
                inputPath,
                '-vn',
                '-c:a',
                'libmp3lame',
                '-b:a',
                '320k',
                '-id3v2_version',
                '3',
                '-metadata',
                `title=${metaTitle}`,
                '-metadata',
                `artist=${metaArtist}`,
                outputPath,
              ],
              { timeout: 90000 }
            );
          }
        } else {
          await execFileAsync(
            'ffmpeg',
            [
              '-y',
              '-i',
              inputPath,
              '-vn',
              '-c:a',
              'libmp3lame',
              '-b:a',
              '320k',
              '-id3v2_version',
              '3',
              '-metadata',
              `title=${metaTitle}`,
              '-metadata',
              `artist=${metaArtist}`,
              outputPath,
            ],
            { timeout: 90000 }
          );
        }
      } else if (format === 'm4a') {
        await execFileAsync(
          'ffmpeg',
          [
            '-y',
            '-i',
            inputPath,
            '-vn',
            ...(inputPath.endsWith('.m4a') ? ['-c:a', 'copy'] : ['-c:a', 'aac', '-b:a', '320k']),
            '-metadata',
            `title=${metaTitle}`,
            '-metadata',
            `artist=${metaArtist}`,
            '-f',
            'mp4',
            outputPath,
          ],
          { timeout: 90000 }
        );
      } else if (format === 'mp4') {
        if (coverPath) {
          try {
            await execFileAsync(
              'ffmpeg',
              [
                '-y',
                '-loop',
                '1',
                '-framerate',
                '1',
                '-i',
                coverPath,
                '-i',
                inputPath,
                '-map',
                '0:v',
                '-map',
                '1:a',
                '-vf',
                'scale=1080:1080:force_original_aspect_ratio=increase,crop=1080:1080,setsar=1,format=yuv420p',
                '-c:v',
                'libx264',
                '-tune',
                'stillimage',
                '-preset',
                'ultrafast',
                '-crf',
                '24',
                '-c:a',
                'aac',
                '-b:a',
                '256k',
                '-shortest',
                '-movflags',
                '+faststart',
                '-metadata',
                `title=${metaTitle}`,
                '-metadata',
                `artist=${metaArtist}`,
                outputPath,
              ],
              { timeout: 90000 }
            );
          } catch {
            await execFileAsync(
              'ffmpeg',
              [
                '-y',
                '-f',
                'lavfi',
                '-i',
                'color=c=0x111116:s=1080x1080:r=1',
                '-i',
                inputPath,
                '-map',
                '0:v',
                '-map',
                '1:a',
                '-c:v',
                'libx264',
                '-tune',
                'stillimage',
                '-preset',
                'ultrafast',
                '-crf',
                '24',
                '-c:a',
                'aac',
                '-b:a',
                '256k',
                '-shortest',
                '-movflags',
                '+faststart',
                '-metadata',
                `title=${metaTitle}`,
                '-metadata',
                `artist=${metaArtist}`,
                outputPath,
              ],
              { timeout: 90000 }
            );
          }
        } else {
          await execFileAsync(
            'ffmpeg',
            [
              '-y',
              '-f',
              'lavfi',
              '-i',
              'color=c=0x111116:s=1080x1080:r=1',
              '-i',
              inputPath,
              '-map',
              '0:v',
              '-map',
              '1:a',
              '-c:v',
              'libx264',
              '-tune',
              'stillimage',
              '-preset',
              'ultrafast',
              '-crf',
              '24',
              '-c:a',
              'aac',
              '-b:a',
              '256k',
              '-shortest',
              '-movflags',
              '+faststart',
              '-metadata',
              `title=${metaTitle}`,
              '-metadata',
              `artist=${metaArtist}`,
              outputPath,
            ],
            { timeout: 90000 }
          );
        }
      }

      const outBuffer = await fs.readFile(outputPath);
      const mimeMap: Record<'mp3' | 'mp4' | 'm4a' | 'flac', string> = {
        mp3: 'audio/mpeg',
        mp4: 'video/mp4',
        m4a: 'audio/mp4',
        flac: 'audio/flac',
      };

      res.setHeader('Content-Type', mimeMap[format]);
      res.setHeader('Content-Length', String(outBuffer.length));
      res.setHeader('Content-Disposition', `attachment; filename="${finalFilename}"`);
      res.setHeader('X-Ronzai-Format', format);
      res.setHeader('X-Ronzai-Filename', encodeURIComponent(finalFilename));
      res.send(outBuffer);
    } catch (err) {
      console.error('Download error:', err);
      if (!res.headersSent) {
        res.status(500).json({ error: 'Failed to prepare track download' });
      }
    } finally {
      await Promise.allSettled(tempFiles.map((f) => fs.unlink(f).catch(() => {})));
    }
  });

  app.get('/api/music/sponsorblock/:videoId', async (req, res) => {
    const videoId = req.params.videoId;
    if (!videoId || !/^[a-zA-Z0-9_-]{6,20}$/.test(videoId)) {
      res.json({ segments: [] });
      return;
    }
    try {
      const url = `https://sponsor.ajay.app/api/skipSegments?videoID=${encodeURIComponent(videoId)}&category=music_offtopic`;
      const upstream = await fetch(url, { signal: AbortSignal.timeout(2500) });
      if (!upstream.ok) {
        res.json({ segments: [] });
        return;
      }
      const data = await upstream.json();
      const segments = Array.isArray(data)
        ? data
            .filter((s: any) => Array.isArray(s?.segment) && s.segment.length === 2)
            .map((s: any) => ({ start: Number(s.segment[0]), end: Number(s.segment[1]) }))
        : [];
      res.json({ segments });
    } catch {
      res.json({ segments: [] });
    }
  });

  // ============================================================================
  // Listen Together Triple-Transport Real-Time Engine (WebSocket + SSE + HTTP Poll)
  // ============================================================================
  interface ServerParticipant {
    id: string;
    name: string;
    isHost: boolean;
    joinedAt: number;
    lastSeenAt: number;
    disconnectedAt?: number;
    ws?: WebSocket;
    sseRes?: express.Response;
  }

  interface ServerChatMessage {
    id: string;
    senderId: string;
    senderName: string;
    text: string;
    createdAt: number;
    kind: 'chat' | 'system';
  }

  interface ServerRoom {
    code: string;
    hostId: string;
    participants: Map<string, ServerParticipant>;
    messages: ServerChatMessage[];
    track: Record<string, unknown> | null;
    isPlaying: boolean;
    positionSec: number;
    updatedAt: number;
  }

  interface ClientSession {
    id: string;
    roomCode: string | null;
    lastSeenAt: number;
    ws?: WebSocket;
    sseRes?: express.Response;
  }

  const rooms = new Map<string, ServerRoom>();
  const clientSessions = new Map<string, ClientSession>();
  const ROOM_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const DISCONNECT_GRACE_MS = 90_000;

  function sanitizeClientId(raw: unknown): string {
    if (typeof raw === 'string') {
      const clean = raw.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
      if (clean.length >= 8) return clean;
    }
    return crypto.randomUUID();
  }

  function getOrCreateSession(rawClientId?: unknown): ClientSession {
    const id = sanitizeClientId(rawClientId);
    let session = clientSessions.get(id);
    if (!session) {
      session = { id, roomCode: null, lastSeenAt: Date.now() };
      clientSessions.set(id, session);
    } else {
      session.lastSeenAt = Date.now();
    }
    // Reconcile roomCode from existing rooms if session was recreated
    if (!session.roomCode) {
      for (const room of rooms.values()) {
        if (room.participants.has(id)) {
          session.roomCode = room.code;
          break;
        }
      }
    }
    return session;
  }

  function generateRoomCode(): string {
    for (let attempt = 0; attempt < 20; attempt++) {
      let code = '';
      for (let i = 0; i < 8; i++) {
        code += ROOM_CODE_ALPHABET[crypto.randomInt(0, ROOM_CODE_ALPHABET.length)];
      }
      if (!rooms.has(code)) return code;
    }
    return crypto.randomBytes(4).toString('hex').toUpperCase();
  }

  function serializeRoom(room: ServerRoom) {
    return {
      code: room.code,
      hostId: room.hostId,
      participants: Array.from(room.participants.values()).map((p) => ({
        id: p.id,
        name: p.name,
        isHost: p.id === room.hostId,
        joinedAt: p.joinedAt,
      })),
      track: room.track,
      isPlaying: room.isPlaying,
      positionSec: room.positionSec,
      updatedAt: room.updatedAt,
    };
  }

  function sendToSession(
    session: { ws?: WebSocket; sseRes?: express.Response },
    payload: Record<string, unknown>
  ) {
    const encoded = JSON.stringify(payload);
    if (session.ws && session.ws.readyState === WebSocket.OPEN) {
      try {
        session.ws.send(encoded);
      } catch {
        // Ignore closed socket send errors
      }
    }
    if (session.sseRes && !session.sseRes.writableEnded) {
      try {
        session.sseRes.write(`data: ${encoded}\n\n`);
      } catch {
        // Ignore closed response stream errors
      }
    }
  }

  function broadcastToRoom(room: ServerRoom, payload: Record<string, unknown>, excludeId?: string) {
    for (const p of room.participants.values()) {
      if (excludeId && p.id === excludeId) continue;
      sendToSession(p, payload);
    }
  }

  function pushRoomMessage(room: ServerRoom, message: ServerChatMessage) {
    room.messages.push(message);
    if (room.messages.length > 50) {
      room.messages.splice(0, room.messages.length - 50);
    }
    broadcastToRoom(room, { type: 'room:chat', message });
  }

  function attachTransportToRoomParticipant(session: ClientSession) {
    if (!session.roomCode) return;
    const room = rooms.get(session.roomCode);
    if (!room) {
      session.roomCode = null;
      return;
    }
    const participant = room.participants.get(session.id);
    if (!participant) {
      session.roomCode = null;
      return;
    }
    participant.ws = session.ws;
    participant.sseRes = session.sseRes;
    participant.disconnectedAt = undefined;
    participant.lastSeenAt = Date.now();
    sendToSession(session, {
      type: 'room:state',
      room: serializeRoom(room),
      messages: room.messages,
      participantId: session.id,
    });
  }

  function leaveRoomForClient(clientId: string) {
    const session = clientSessions.get(clientId);
    const roomCode = session?.roomCode;
    if (session) session.roomCode = null;

    const targetRooms = roomCode && rooms.has(roomCode) ? [rooms.get(roomCode)!] : Array.from(rooms.values());
    for (const room of targetRooms) {
      const departing = room.participants.get(clientId);
      if (!departing) continue;
      room.participants.delete(clientId);

      if (room.participants.size === 0) {
        rooms.delete(room.code);
        continue;
      }

      if (room.hostId === clientId) {
        const nextHost = Array.from(room.participants.values())[0];
        if (nextHost) {
          room.hostId = nextHost.id;
          nextHost.isHost = true;
          pushRoomMessage(room, {
            id: crypto.randomUUID(),
            senderId: 'system',
            senderName: 'System',
            text: `${nextHost.name} is now the room host`,
            createdAt: Date.now(),
            kind: 'system',
          });
        }
      } else {
        pushRoomMessage(room, {
          id: crypto.randomUUID(),
          senderId: 'system',
          senderName: 'System',
          text: `${departing.name} left the room`,
          createdAt: Date.now(),
          kind: 'system',
        });
      }

      broadcastToRoom(room, { type: 'room:state', room: serializeRoom(room) });
    }
  }

  function createRoomForClient(
    session: ClientSession,
    displayNameRaw: unknown,
    initialTrackRaw: unknown,
    isPlayingRaw: unknown,
    positionSecRaw: unknown
  ) {
    leaveRoomForClient(session.id);
    const displayName =
      typeof displayNameRaw === 'string' && displayNameRaw.trim()
        ? displayNameRaw.trim().slice(0, 32)
        : 'Listener';
    const code = generateRoomCode();
    const initialTrack =
      initialTrackRaw && typeof initialTrackRaw === 'object'
        ? (initialTrackRaw as Record<string, unknown>)
        : null;
    const now = Date.now();
    const room: ServerRoom = {
      code,
      hostId: session.id,
      participants: new Map(),
      messages: [
        {
          id: crypto.randomUUID(),
          senderId: 'system',
          senderName: 'System',
          text: `${displayName} created the room`,
          createdAt: now,
          kind: 'system',
        },
      ],
      track: initialTrack,
      isPlaying: Boolean(isPlayingRaw),
      positionSec: Number.isFinite(Number(positionSecRaw)) ? Math.max(0, Number(positionSecRaw)) : 0,
      updatedAt: now,
    };
    room.participants.set(session.id, {
      id: session.id,
      name: displayName,
      isHost: true,
      joinedAt: now,
      lastSeenAt: now,
      ws: session.ws,
      sseRes: session.sseRes,
    });
    rooms.set(code, room);
    session.roomCode = code;
    const payload = {
      type: 'room:state',
      room: serializeRoom(room),
      messages: room.messages,
      participantId: session.id,
    };
    sendToSession(session, payload);
    return payload;
  }

  function joinRoomForClient(
    session: ClientSession,
    codeRaw: unknown,
    displayNameRaw: unknown
  ): { ok: true; payload: Record<string, unknown> } | { ok: false; error: string; status: number } {
    const cleanCode =
      typeof codeRaw === 'string'
        ? codeRaw.replace(/[^a-zA-Z0-9]/g, '').toUpperCase()
        : '';
    if (cleanCode.length !== 8) {
      return { ok: false, error: 'Enter a valid 8-character room code', status: 400 };
    }
    const targetRoom = rooms.get(cleanCode);
    if (!targetRoom) {
      return {
        ok: false,
        error: `Room "${cleanCode.slice(0, 4)} ${cleanCode.slice(4)}" was not found`,
        status: 404,
      };
    }

    const displayName =
      typeof displayNameRaw === 'string' && displayNameRaw.trim()
        ? displayNameRaw.trim().slice(0, 32)
        : 'Friend';
    const existing = targetRoom.participants.get(session.id);

    if (existing) {
      existing.name = displayName;
      existing.ws = session.ws;
      existing.sseRes = session.sseRes;
      existing.disconnectedAt = undefined;
      existing.lastSeenAt = Date.now();
      session.roomCode = cleanCode;
      const payload = {
        type: 'room:state',
        room: serializeRoom(targetRoom),
        messages: targetRoom.messages,
        participantId: session.id,
      };
      sendToSession(session, payload);
      return { ok: true, payload };
    }

    leaveRoomForClient(session.id);
    const now = Date.now();
    targetRoom.participants.set(session.id, {
      id: session.id,
      name: displayName,
      isHost: false,
      joinedAt: now,
      lastSeenAt: now,
      ws: session.ws,
      sseRes: session.sseRes,
    });
    session.roomCode = cleanCode;

    const payload = {
      type: 'room:state',
      room: serializeRoom(targetRoom),
      messages: targetRoom.messages,
      participantId: session.id,
    };
    sendToSession(session, payload);
    broadcastToRoom(
      targetRoom,
      { type: 'room:state', room: serializeRoom(targetRoom) },
      session.id
    );
    pushRoomMessage(targetRoom, {
      id: crypto.randomUUID(),
      senderId: 'system',
      senderName: 'System',
      text: `${displayName} joined the room`,
      createdAt: now,
      kind: 'system',
    });
    return { ok: true, payload };
  }

  function syncRoomForClient(session: ClientSession, msg: Record<string, unknown>) {
    if (!session.roomCode) return false;
    const room = rooms.get(session.roomCode);
    if (!room || room.hostId !== session.id) return false;

    const hostParticipant = room.participants.get(session.id);
    if (hostParticipant) {
      hostParticipant.lastSeenAt = Date.now();
      hostParticipant.disconnectedAt = undefined;
    }

    if ('track' in msg) {
      room.track =
        msg.track && typeof msg.track === 'object' ? (msg.track as Record<string, unknown>) : null;
    }
    if (typeof msg.isPlaying === 'boolean') {
      room.isPlaying = msg.isPlaying;
    }
    if (typeof msg.positionSec === 'number' && Number.isFinite(msg.positionSec)) {
      room.positionSec = Math.max(0, msg.positionSec);
    }
    room.updatedAt = Date.now();

    broadcastToRoom(
      room,
      {
        type: 'sync:state',
        roomCode: room.code,
        track: room.track,
        isPlaying: room.isPlaying,
        positionSec: room.positionSec,
        updatedAt: room.updatedAt,
      },
      session.id
    );
    return true;
  }

  function chatRoomForClient(session: ClientSession, textRaw: unknown) {
    if (!session.roomCode) return false;
    const room = rooms.get(session.roomCode);
    if (!room) return false;
    const sender = room.participants.get(session.id);
    const text = typeof textRaw === 'string' ? textRaw.trim().slice(0, 180) : '';
    if (!sender || !text) return false;
    sender.lastSeenAt = Date.now();
    sender.disconnectedAt = undefined;
    pushRoomMessage(room, {
      id: crypto.randomUUID(),
      senderId: session.id,
      senderName: sender.name,
      text,
      createdAt: Date.now(),
      kind: 'chat',
    });
    return true;
  }

  function markSessionTransportClosed(session: ClientSession, kind: 'ws' | 'sse') {
    if (kind === 'ws') session.ws = undefined;
    if (kind === 'sse') session.sseRes = undefined;
    if (session.ws || session.sseRes) return;

    if (session.roomCode) {
      const room = rooms.get(session.roomCode);
      const p = room?.participants.get(session.id);
      if (p) {
        p.ws = session.ws;
        p.sseRes = session.sseRes;
        p.disconnectedAt = Date.now();
      }
    }
  }

  // Sweep stale disconnected participants only after DISCONNECT_GRACE_MS (90s)
  const roomSweepInterval = setInterval(() => {
    const now = Date.now();
    for (const room of rooms.values()) {
      for (const p of room.participants.values()) {
        const hasLiveTransport =
          (p.ws && p.ws.readyState === WebSocket.OPEN) || (p.sseRes && !p.sseRes.writableEnded);
        if (!hasLiveTransport && now - p.lastSeenAt > DISCONNECT_GRACE_MS) {
          leaveRoomForClient(p.id);
        }
      }
    }
    for (const [id, session] of clientSessions.entries()) {
      const hasLiveTransport =
        (session.ws && session.ws.readyState === WebSocket.OPEN) ||
        (session.sseRes && !session.sseRes.writableEnded);
      if (!hasLiveTransport && !session.roomCode && now - session.lastSeenAt > DISCONNECT_GRACE_MS) {
        clientSessions.delete(id);
      }
    }
  }, 20000);

  // HTTP + SSE + Polling Listen Together routes (reliable behind Cloud Run & mobile networks)
  app.get('/api/listen-together/events', (req, res) => {
    const requestedId = typeof req.query.clientId === 'string' ? req.query.clientId : undefined;
    const session = getOrCreateSession(requestedId);
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders?.();
    // 2KB padding comment forces reverse proxies to flush SSE stream immediately
    res.write(`: ${' '.repeat(2048)}\n\n`);

    session.sseRes = res;
    session.lastSeenAt = Date.now();
    sendToSession(session, {
      type: 'welcome',
      participantId: session.id,
      serverName: 'Auronix Sync (Live SSE)',
    });
    attachTransportToRoomParticipant(session);

    const keepalive = setInterval(() => {
      if (!res.writableEnded) {
        session.lastSeenAt = Date.now();
        res.write(': keepalive\n\n');
      }
    }, 15000);

    req.on('close', () => {
      clearInterval(keepalive);
      if (session.sseRes === res) {
        markSessionTransportClosed(session, 'sse');
      }
    });
  });

  app.get('/api/listen-together/room/:code', (req, res) => {
    const cleanCode = String(req.params.code || '')
      .replace(/[^a-zA-Z0-9]/g, '')
      .toUpperCase();
    const room = rooms.get(cleanCode);
    if (!room) {
      res.status(404).json({ error: 'Room ended or not found' });
      return;
    }
    const clientId = typeof req.query.clientId === 'string' ? req.query.clientId : undefined;
    if (clientId) {
      const session = getOrCreateSession(clientId);
      const p = room.participants.get(session.id);
      if (p) {
        p.lastSeenAt = Date.now();
        p.disconnectedAt = undefined;
        session.roomCode = room.code;
      }
    }
    res.json({
      ok: true,
      room: serializeRoom(room),
      messages: room.messages,
      participantId: clientId || null,
    });
  });

  app.post('/api/listen-together/create', (req, res) => {
    const { clientId, displayName, track, isPlaying, positionSec } = req.body || {};
    const session = getOrCreateSession(clientId);
    const result = createRoomForClient(session, displayName, track, isPlaying, positionSec);
    res.json({ ok: true, ...result });
  });

  app.post('/api/listen-together/join', (req, res) => {
    const { clientId, code, displayName } = req.body || {};
    const session = getOrCreateSession(clientId);
    const result = joinRoomForClient(session, code, displayName);
    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }
    res.json({ ok: true, ...result.payload });
  });

  app.post('/api/listen-together/leave', (req, res) => {
    const { clientId } = req.body || {};
    if (typeof clientId === 'string') {
      const cleanId = sanitizeClientId(clientId);
      leaveRoomForClient(cleanId);
      const session = clientSessions.get(cleanId);
      if (session) sendToSession(session, { type: 'room:left' });
    }
    res.json({ ok: true });
  });

  app.post('/api/listen-together/sync', (req, res) => {
    const { clientId, roomCode, ...rest } = req.body || {};
    const session = getOrCreateSession(clientId);
    if (!session.roomCode && typeof roomCode === 'string') {
      const room = rooms.get(roomCode.toUpperCase());
      if (room?.participants.has(session.id)) {
        session.roomCode = room.code;
      }
    }
    const ok = syncRoomForClient(session, rest);
    res.json({ ok });
  });

  app.post('/api/listen-together/chat', (req, res) => {
    const { clientId, roomCode, text } = req.body || {};
    const session = getOrCreateSession(clientId);
    if (!session.roomCode && typeof roomCode === 'string') {
      const room = rooms.get(roomCode.toUpperCase());
      if (room?.participants.has(session.id)) {
        session.roomCode = room.code;
      }
    }
    const ok = chatRoomForClient(session, text);
    res.json({ ok });
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const server = http.createServer(app);

  const wss = new WebSocketServer({
    server,
    path: '/ws/listen-together',
    perMessageDeflate: false,
  });

  wss.on('connection', (ws, req) => {
    let requestedId: string | undefined;
    try {
      const parsedUrl = new URL(req.url || '/', 'http://localhost');
      requestedId = parsedUrl.searchParams.get('clientId') || undefined;
    } catch {
      // Ignore URL parse error
    }
    const session = getOrCreateSession(requestedId);
    session.ws = ws;
    session.lastSeenAt = Date.now();
    let isAlive = true;

    ws.on('pong', () => {
      isAlive = true;
      session.lastSeenAt = Date.now();
    });

    sendToSession(session, { type: 'welcome', participantId: session.id, serverName: 'Auronix Sync' });
    attachTransportToRoomParticipant(session);

    ws.on('message', (raw) => {
      session.lastSeenAt = Date.now();
      let msg: any;
      try {
        msg = JSON.parse(raw.toString());
      } catch {
        sendToSession(session, { type: 'room:error', error: 'Invalid message payload' });
        return;
      }

      if (!msg || typeof msg.type !== 'string') return;

      if (msg.type === 'room:create') {
        createRoomForClient(session, msg.displayName, msg.track, msg.isPlaying, msg.positionSec);
        return;
      }

      if (msg.type === 'room:join') {
        const res = joinRoomForClient(session, msg.code, msg.displayName);
        if (!res.ok) {
          sendToSession(session, { type: 'room:error', error: res.error });
        }
        return;
      }

      if (msg.type === 'room:leave') {
        leaveRoomForClient(session.id);
        sendToSession(session, { type: 'room:left' });
        return;
      }

      if (msg.type === 'sync:state') {
        syncRoomForClient(session, msg);
        return;
      }

      if (msg.type === 'room:chat') {
        chatRoomForClient(session, msg.text);
        return;
      }

      if (msg.type === 'room:ping') {
        isAlive = true;
        if (session.roomCode) {
          const room = rooms.get(session.roomCode);
          const p = room?.participants.get(session.id);
          if (p) {
            p.lastSeenAt = Date.now();
            p.disconnectedAt = undefined;
          }
        }
        sendToSession(session, { type: 'room:pong', ts: Date.now() });
      }
    });

    ws.on('close', () => {
      if (session.ws === ws) {
        markSessionTransportClosed(session, 'ws');
      }
    });

    (ws as any).__isAlive = () => isAlive;
    (ws as any).__resetAlive = () => {
      isAlive = false;
    };
  });

  const wsHeartbeat = setInterval(() => {
    for (const client of wss.clients) {
      const checkAlive = (client as any).__isAlive;
      const resetAlive = (client as any).__resetAlive;
      if (typeof checkAlive === 'function' && !checkAlive()) {
        client.terminate();
        continue;
      }
      if (typeof resetAlive === 'function') resetAlive();
      client.ping();
    }
  }, 20000);

  wss.on('close', () => {
    clearInterval(wsHeartbeat);
    clearInterval(roomSweepInterval);
  });

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Auronix server listening on http://localhost:${PORT}`);
  });
}

startServer();

