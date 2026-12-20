import { NextRequest, NextResponse } from 'next/server'
import { writeFile, mkdir } from 'fs/promises'
import { join, extname } from 'path'
import { requireAdmin } from '@/lib/admin-guard'

const IMAGE_EXTS = new Set(['.jpg', '.jpeg', '.png', '.gif', '.webp', '.avif'])
const VIDEO_EXTS = new Set(['.mp4', '.webm', '.mov', '.avi', '.mkv', '.ogv'])
const ALLOWED    = new Set([...IMAGE_EXTS, ...VIDEO_EXTS, '.svg'])
const MAX_BYTES  = 200 * 1024 * 1024

const startsWith = (b: Buffer, sig: number[], at = 0) => sig.every((x, i) => b[at + i] === x)

/** True if the bytes are really the kind of file the extension says. */
function contentMatchesExtension(b: Buffer, ext: string): boolean {
  switch (ext) {
    case '.jpg': case '.jpeg': return startsWith(b, [0xff, 0xd8, 0xff])
    case '.png':  return startsWith(b, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
    case '.gif':  return b.subarray(0, 6).toString('latin1') === 'GIF87a' || b.subarray(0, 6).toString('latin1') === 'GIF89a'
    case '.webp': return b.subarray(0, 4).toString('latin1') === 'RIFF' && b.subarray(8, 12).toString('latin1') === 'WEBP'
    case '.avi':  return b.subarray(0, 4).toString('latin1') === 'RIFF' && b.subarray(8, 11).toString('latin1') === 'AVI'
    case '.avif': case '.mp4': case '.mov': return b.subarray(4, 8).toString('latin1') === 'ftyp'
    case '.webm': case '.mkv': return startsWith(b, [0x1a, 0x45, 0xdf, 0xa3])
    case '.ogv':  return b.subarray(0, 4).toString('latin1') === 'OggS'
    case '.svg': {
      // SVG is text and can carry scripts: only plain drawings are accepted.
      const text = b.toString('utf8')
      return /<svg[\s>]/i.test(text)
        && !/<script|<foreignObject|<iframe|<embed|<object|\son[a-z]+\s*=|javascript:|<!ENTITY|xlink:href\s*=\s*["']?(?!#)/i.test(text)
    }
    default: return false
  }
}

export async function POST(req: NextRequest) {
  const g = await requireAdmin(req, ['products', 'settings', 'builder', 'blog'])
  if (!g.ok) return g.res

  const form = await req.formData()
  const file = form.get('file') as File | null
  if (!file) return NextResponse.json({ error: 'No file provided' }, { status: 400 })

  const ext = extname(file.name).toLowerCase()
  if (!ALLOWED.has(ext)) return NextResponse.json({ error: 'File type not allowed' }, { status: 400 })
  if (file.size > MAX_BYTES) return NextResponse.json({ error: 'File too large' }, { status: 400 })

  const buffer     = Buffer.from(await file.arrayBuffer())

  // The file name can say anything: check the first bytes to see what the file really is.
  if (!contentMatchesExtension(buffer, ext)) {
    return NextResponse.json({ error: 'The file content does not match its type' }, { status: 400 })
  }
  const filename   = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}${ext}`

  // ── Auto-compress images with Sharp ─────────────────────────────────────────
  let finalBuffer: Buffer = buffer
  let finalExt     = ext
  let finalSize    = buffer.length

  if (IMAGE_EXTS.has(ext) && ext !== '.svg' && ext !== '.gif') {
    try {
      const sharp = (await import('sharp')).default
      const compressed = await sharp(buffer)
        .resize({ width: 2400, withoutEnlargement: true })
        .webp({ quality: 82 })
        .toBuffer()

      if (compressed.length < buffer.length) {
        finalBuffer = Buffer.from(compressed)
        finalExt    = '.webp'
        finalSize   = compressed.length
        console.log(`[Upload] ${file.name}: ${Math.round(buffer.length/1024)}KB → ${Math.round(finalSize/1024)}KB WebP (${Math.round((1-finalSize/buffer.length)*100)}% saved)`)
      }
    } catch {
      // Sharp failed — use original
    }
  }

  const finalFilename = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}${finalExt}`

  // ── Vercel Blob (production) or local filesystem (dev) ───────────────────────
  let url: string

  if (process.env.BLOB_READ_WRITE_TOKEN) {
    // Production: upload to Vercel Blob (persistent cloud storage)
    const { put } = await import('@vercel/blob')
    const blob = await put(`uploads/${finalFilename}`, finalBuffer, {
      access: 'public',
      contentType: finalExt === '.webp' ? 'image/webp'
                 : finalExt === '.mp4'  ? 'video/mp4'
                 : 'application/octet-stream',
    })
    url = blob.url
  } else {
    // Development: save to public/uploads/
    const uploadDir = join(process.cwd(), 'public', 'uploads')
    await mkdir(uploadDir, { recursive: true })
    await writeFile(join(uploadDir, finalFilename), finalBuffer)
    url = `/uploads/${finalFilename}`
  }

  return NextResponse.json({
    url,
    originalSizeKB:   Math.round(buffer.length / 1024),
    compressedSizeKB: Math.round(finalSize / 1024),
    format:           finalExt.slice(1),
  })
}
