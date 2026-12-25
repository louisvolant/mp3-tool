import { test, expect, Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { ID3Writer, type ImageType } from 'browser-id3-writer';

const COVER_FRONT_IMAGE_TYPE = 0x03 as ImageType;
import { parseBuffer } from 'music-metadata';

const SAMPLE_MP3 = fileURLToPath(new URL('./fixtures/sample.mp3', import.meta.url));

/** Upload the sample MP3 through the hidden file input. */
async function uploadSample(page: Page) {
  await page.locator('#audio-upload').setInputFiles({
    name: 'sample.mp3',
    mimeType: 'audio/mpeg',
    buffer: readFileSync(SAMPLE_MP3),
  });
}

test.describe('Audio editor', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
  });

  test('loads an MP3 and replaces the drop zone with the editor', async ({ page }) => {
    await uploadSample(page);

    // The drop zone is replaced...
    await expect(page.getByText('Drag & drop an MP3 file here')).toBeHidden();
    // ...the uploaded file name is displayed...
    await expect(page.getByText('sample.mp3', { exact: true })).toBeVisible();
    // ...and the editing controls are rendered.
    await expect(page.getByRole('button', { name: /Play/ })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Stop' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Clear Selection' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Preview Trim' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Save Modified MP3' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Reset' })).toBeVisible();
  });

  test('decodes the audio and shows the waveform timing markers', async ({ page }) => {
    await uploadSample(page);

    // showTimingMarkers flips to true once WaveSurfer has decoded the file.
    await expect(page.getByText('Start Trim')).toBeVisible({ timeout: 15_000 });
    await expect(page.getByText('End Trim')).toBeVisible();
    await expect(page.getByText('Current')).toBeVisible();
    await expect(page.getByText(/Selected Duration:/)).toBeVisible();
  });

  test('accepts an MP3 dropped onto the drop zone', async ({ page }) => {
    const buffer = readFileSync(SAMPLE_MP3);
    const dataTransfer = await page.evaluateHandle(
      ({ data, name }) => {
        const dt = new DataTransfer();
        dt.items.add(new File([new Uint8Array(data)], name, { type: 'audio/mpeg' }));
        return dt;
      },
      { data: Array.from(buffer), name: 'dropped.mp3' }
    );

    await page.getByText('Drag & drop an MP3 file here').dispatchEvent('drop', { dataTransfer });
    await dataTransfer.dispose();

    await expect(page.getByText('dropped.mp3', { exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Save Modified MP3' })).toBeVisible();
  });

  test('updates the export settings selects', async ({ page }) => {
    await uploadSample(page);

    const fadeIn = page.locator('xpath=//label[normalize-space()="Fade In"]/following-sibling::select');
    const fadeOut = page.locator('xpath=//label[normalize-space()="Fade Out"]/following-sibling::select');
    const bitrate = page.locator('xpath=//label[normalize-space()="MP3 Bitrate"]/following-sibling::select');

    await fadeIn.selectOption('2');
    await fadeOut.selectOption('3');
    await bitrate.selectOption('320');

    await expect(fadeIn).toHaveValue('2');
    await expect(fadeOut).toHaveValue('3');
    await expect(bitrate).toHaveValue('320');
  });

  test('resets the editor back to the drop zone', async ({ page }) => {
    await uploadSample(page);
    await expect(page.getByRole('button', { name: 'Reset' })).toBeVisible();

    await page.getByRole('button', { name: 'Reset' }).click();

    await expect(page.getByText('Drag & drop an MP3 file here')).toBeVisible();
    await expect(page.getByText('sample.mp3', { exact: true })).toBeHidden();
    await expect(page.getByRole('button', { name: 'Save Modified MP3' })).toBeHidden();
  });

  test('exports a modified MP3 using the local lamejs bundle', async ({ page }) => {
    await uploadSample(page);
    await expect(page.getByText('Start Trim')).toBeVisible({ timeout: 15_000 });

    // Wait until local /lame.min.js has populated window.lamejs.Mp3Encoder
    await page.waitForFunction(() => Boolean((window as Window & { lamejs?: { Mp3Encoder?: unknown } }).lamejs?.Mp3Encoder));

    const downloadPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Save Modified MP3' }).click();
    const download = await downloadPromise;

    expect(download.suggestedFilename()).toBe('sample_modified.mp3');
  });

  test('reads, edits, clears and exports ID3 tags including embedded cover removal', async ({ page }) => {
    // 1x1 PNG pixel used as a tiny embedded cover fixture
    const tinyPng = Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
      'base64'
    );
    const rawMp3 = readFileSync(SAMPLE_MP3);
    const writer = new ID3Writer(rawMp3.buffer.slice(rawMp3.byteOffset, rawMp3.byteOffset + rawMp3.byteLength));
    writer
      .setFrame('TIT2', 'Original Title')
      .setFrame('TPE1', ['Original Artist'])
      .setFrame('TALB', 'Original Album')
      .setFrame('TYER', 2024)
      .setFrame('TRCK', '2/10')
      .setFrame('TCON', ['Ambient'])
      .setFrame('COMM', { description: '', text: 'Original comment' })
      .setFrame('APIC', {
        type: COVER_FRONT_IMAGE_TYPE,
        data: tinyPng.buffer.slice(tinyPng.byteOffset, tinyPng.byteOffset + tinyPng.byteLength),
        description: 'Cover',
      });
    const taggedBuffer = Buffer.from(writer.addTag());

    await page.locator('#audio-upload').setInputFiles({
      name: 'tagged.mp3',
      mimeType: 'audio/mpeg',
      buffer: taggedBuffer,
    });
    await expect(page.getByText('Start Trim')).toBeVisible({ timeout: 15_000 });

    // Panel shows a summary of the embedded tags
    const toggle = page.getByRole('button', { name: /ID3 Tags/ });
    await expect(toggle).toContainText('Original Artist — Original Title');
    await toggle.click();

    await expect(page.locator('#id3-title')).toHaveValue('Original Title');
    await expect(page.locator('#id3-artist')).toHaveValue('Original Artist');
    await expect(page.locator('#id3-album')).toHaveValue('Original Album');
    await expect(page.locator('#id3-year')).toHaveValue('2024');
    await expect(page.locator('#id3-track')).toHaveValue('2/10');
    await expect(page.locator('#id3-genre')).toHaveValue('Ambient');
    await expect(page.locator('#id3-comment')).toHaveValue('Original comment');
    await expect(page.locator('img[alt="Embedded cover art"]')).toBeVisible();

    // Remove embedded cover art and clear one field individually
    await page.getByRole('button', { name: 'Remove Cover' }).click();
    await expect(page.locator('img[alt="Embedded cover art"]')).toBeHidden();

    await page.getByRole('button', { name: 'Clear Album' }).click();
    await expect(page.locator('#id3-album')).toHaveValue('');

    // Edit title and artist, then export and verify written ID3 tags
    await page.locator('#id3-title').fill('Updated Title');
    await page.locator('#id3-artist').fill('Updated Artist');

    await page.waitForFunction(() => Boolean((window as Window & { lamejs?: { Mp3Encoder?: unknown } }).lamejs?.Mp3Encoder));
    const downloadPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Save Modified MP3' }).click();
    const download = await downloadPromise;

    const downloadPath = await download.path();
    expect(downloadPath).toBeTruthy();
    const exportedBytes = readFileSync(downloadPath!);
    const metadata = await parseBuffer(exportedBytes, { mimeType: 'audio/mpeg' });
    expect(metadata.common.title).toBe('Updated Title');
    expect(metadata.common.artist).toBe('Updated Artist');
    expect(metadata.common.album).toBeUndefined();
    expect(metadata.common.year).toBe(2024);
    expect(metadata.common.picture).toBeUndefined();

    // Clear all tags at once
    await page.getByRole('button', { name: 'Clear All Tags' }).click();
    await expect(page.locator('#id3-title')).toHaveValue('');
    await expect(page.locator('#id3-artist')).toHaveValue('');
    await expect(page.locator('#id3-comment')).toHaveValue('');
    await expect(page.getByRole('button', { name: 'Clear All Tags' })).toBeDisabled();
  });
});
