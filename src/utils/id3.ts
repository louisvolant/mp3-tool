import { parseBlob, selectCover } from 'music-metadata';
import { ID3Writer, type ImageType } from 'browser-id3-writer';

// ID3v2.3 APIC picture type for front cover (avoids ambient const enum under isolatedModules)
const COVER_FRONT_IMAGE_TYPE = 0x03 as ImageType;

export interface Id3Cover {
  data: Uint8Array;
  format: string;
  description?: string;
}

export interface Id3Tags {
  title: string;
  artist: string;
  album: string;
  year: string;
  track: string;
  genre: string;
  comment: string;
  cover: Id3Cover | null;
}

export type Id3TextField = Exclude<keyof Id3Tags, 'cover'>;

export const EMPTY_ID3_TAGS: Id3Tags = {
  title: '',
  artist: '',
  album: '',
  year: '',
  track: '',
  genre: '',
  comment: '',
  cover: null,
};

/** Return true when at least one text field or embedded cover is present. */
export function hasAnyId3Tag(tags: Id3Tags): boolean {
  return Boolean(
    tags.title.trim() ||
      tags.artist.trim() ||
      tags.album.trim() ||
      tags.year.trim() ||
      tags.track.trim() ||
      tags.genre.trim() ||
      tags.comment.trim() ||
      tags.cover
  );
}

/**
 * Read ID3 tags (and any embedded cover art) strictly from the local file.
 * Never performs any network request.
 */
export async function readId3Tags(
  file: File
): Promise<{ tags: Id3Tags; hasExistingTags: boolean }> {
  try {
    const metadata = await parseBlob(file);
    const { common } = metadata;

    const track =
      common.trackNumber != null
        ? common.trackTotal != null
          ? `${common.trackNumber}/${common.trackTotal}`
          : String(common.trackNumber)
        : '';

    const commentText =
      common.comments
        ?.map((c) => c.text)
        .filter((text): text is string => Boolean(text))
        .join('\n') ?? '';

    const picture = selectCover(common.picture);
    const cover: Id3Cover | null = picture
      ? {
          data: new Uint8Array(picture.data),
          format: picture.format,
          description: picture.description,
        }
      : null;

    const tags: Id3Tags = {
      title: common.title ?? '',
      artist: common.artist ?? '',
      album: common.album ?? '',
      year: common.year != null ? String(common.year) : '',
      track,
      genre: common.genres?.join(', ') ?? '',
      comment: commentText,
      cover,
    };

    return {
      tags,
      hasExistingTags: hasAnyId3Tag(tags),
    };
  } catch (error) {
    console.warn('Could not read ID3 tags:', error);
    return {
      tags: { ...EMPTY_ID3_TAGS },
      hasExistingTags: false,
    };
  }
}

/**
 * Write ID3v2.3 tags to an encoded MP3 ArrayBuffer.
 * If all fields and cover are empty, returns the original buffer untouched.
 */
export function writeId3Tags(mp3Buffer: ArrayBuffer, tags: Id3Tags): ArrayBuffer {
  if (!hasAnyId3Tag(tags)) {
    return mp3Buffer;
  }

  const writer = new ID3Writer(mp3Buffer);

  const title = tags.title.trim();
  const artist = tags.artist.trim();
  const album = tags.album.trim();
  const year = tags.year.trim();
  const track = tags.track.trim();
  const genre = tags.genre.trim();
  const comment = tags.comment.trim();

  if (title) writer.setFrame('TIT2', title);
  if (artist) {
    const artists = artist
      .split('/')
      .map((item) => item.trim())
      .filter(Boolean);
    writer.setFrame('TPE1', artists.length > 0 ? artists : [artist]);
  }
  if (album) writer.setFrame('TALB', album);
  if (year) {
    const parsedYear = Number.parseInt(year, 10);
    if (!Number.isNaN(parsedYear) && parsedYear > 0) {
      writer.setFrame('TYER', parsedYear);
    }
  }
  if (track) writer.setFrame('TRCK', track);
  if (genre) {
    const genres = genre
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);
    writer.setFrame('TCON', genres.length > 0 ? genres : [genre]);
  }
  if (comment) {
    writer.setFrame('COMM', {
      description: '',
      text: comment,
    });
  }
  if (tags.cover) {
    writer.setFrame('APIC', {
      type: COVER_FRONT_IMAGE_TYPE,
      data: tags.cover.data.buffer.slice(
        tags.cover.data.byteOffset,
        tags.cover.data.byteOffset + tags.cover.data.byteLength
      ),
      description: tags.cover.description ?? 'Cover',
    });
  }

  return writer.addTag();
}
