# MP3 Audio Editor

## Description

MP3 Audio Editor is a web application built with Vite and React that allows users to upload, trim, and enhance audio files directly in the browser. It provides an intuitive interface for visualizing waveforms, selecting specific timeframes, and applying various audio effects.

## Features

- **Audio Upload**: Upload MP3 files for editing.
- **Waveform Visualization**: Display and interact with audio waveforms. Click anywhere on the waveform to seek to that position.
- **Audio Trimming**: Select and trim specific sections of the audio using draggable start/end markers.
- **Volume Control**: Adjust the volume of the audio.
- **Fade Effects**: Apply fade-in and fade-out effects.
- **Bitrate Selection**: Choose the bitrate for exporting audio files.
- **ID3 Tags Viewer & Editor**: Read embedded ID3 tags (and embedded cover art, without any external lookups) from uploaded MP3 files, edit text fields, clear individual fields or all tags at once, remove embedded cover art, and write updated tags on export.
- **Non-blocking MP3 Export**: MP3 encoding runs in a dedicated Web Worker with live progress reporting and cancellation so the UI stays responsive even for large files.
- **Responsive Design**: Works seamlessly on desktop and mobile devices.
- **Adaptive Editor Width**: On wide screens the waveform and drag & drop areas expand to roughly 90% of the window width, keeping left and right margins small while never shrinking below the original width.
- **Static & Edge-Ready**: Built for fast static delivery on Cloudflare.
- **SEO-Ready**: Descriptive title and meta description, canonical URL, Open Graph and Twitter Card tags, JSON-LD structured data, a web manifest, and `sitemap.xml` / `robots.txt` for crawlers.
- **Compact Single-Line Footer**: A concise footer with the copyright notice, links to the Personal Page and Portfolio, and a dark mode toggle.

## Technologies Used

- [Vite](https://vite.dev/) (Bundler & dev server)
- [React](https://react.dev/)
- [TypeScript](https://www.typescriptlang.org/)
- [Tailwind CSS](https://tailwindcss.com/)
- [WaveSurfer.js](https://wavesurfer.xyz/) (waveform visualization)
- [LameJS](https://github.com/higuma/web-audio-recorder-js) (MP3 encoding)
- [music-metadata](https://github.com/Borewit/music-metadata) & [browser-id3-writer](https://github.com/egoroof/browser-id3-writer) (ID3 tag reading & writing)
- [Cloudflare Workers / Pages](https://developers.cloudflare.com/) & [Wrangler](https://developers.cloudflare.com/workers/wrangler/)

## Getting Started

### Prerequisites

- Node.js (v20 or later, v24 recommended)
- npm (v10 or later)

### Installation

1. Clone the repository:
   ```bash
   git clone https://github.com/louisvolant/mp3-tool.git
   ```

2. Navigate to the project directory:
   ```bash
   cd mp3-tool
   ```

3. Install dependencies:
   ```bash
   npm install
   ```

4. Run the development server:
   ```bash
   npm run dev
   ```

5. Open [http://localhost:3000](http://localhost:3000) in your browser.

## Usage

- Upload an MP3 file by dragging and dropping it into the designated area or by clicking to browse.
- Use the waveform display to select the portion of the audio you want to trim.
- Adjust the volume, apply fade effects, and select the desired bitrate.
- Save the modified audio file by clicking the "Save Modified MP3" button.

## Building for Production

To create a static production build exported to the `dist/` directory:

```bash
npm run build
```

## Cloudflare Deployment

This project is configured for seamless deployment to Cloudflare using Cloudflare Workers (Static Assets) or Cloudflare Pages.

### Wrangler Configuration (`wrangler.toml`)

The project includes a `wrangler.toml` file configured with:
- `keep_vars = true`: Prevents Wrangler deployments from overwriting or deleting environment variables defined in the Cloudflare Dashboard.
- `[assets]`: Points directly to `./dist` with automatic trailing slash and 404 page routing.

### Deploying via Wrangler (Cloudflare Workers)

1. Authenticate with your Cloudflare account (if not already logged in):
   ```bash
   npx wrangler login
   ```

2. Preview locally using Wrangler:
   ```bash
   npm run preview
   ```

3. Build and deploy to Cloudflare:
   ```bash
   npm run deploy
   ```

### Deploying to Cloudflare Pages

#### Option A: Via CLI
```bash
npm run deploy:pages
```

#### Option B: Via Cloudflare Dashboard (Git Integration)
1. Go to **Workers & Pages** in your Cloudflare dashboard.
2. Click **Create application** > **Pages** > **Connect to Git**.
3. Select this repository.
4. Set the build configuration:
   - **Framework preset**: `Vite`
   - **Build command**: `npm run build`
   - **Build output directory**: `dist`
5. Click **Save and Deploy**.

## End-to-End Testing

End-to-end tests are written with [Playwright](https://playwright.dev/) and live in the
`e2e/` directory. They cover the landing page, theming, audio upload (both the file
picker and drag & drop), the editor controls, and the responsive editor width.

```bash
# Install the Chromium browser used by the tests (first run only)
npx playwright install chromium

# Run the suite (starts the Next.js dev server automatically)
npm run test:e2e

# Run in interactive UI mode
npm run test:e2e:ui

# Open the last HTML report
npm run test:e2e:report
```

The suite relies on a small generated MP3 fixture located at
`e2e/fixtures/sample.mp3`.

## SEO

Search engine essentials are configured directly in `index.html` and static files in `public/`:

- **Title & description**: descriptive `<title>` and `<meta name="description">` defined in `index.html`.
- **Canonical URL**: `<link rel="canonical">` pointing to the production domain.
- **Open Graph & Twitter Cards**: share previews with `og:*` and `twitter:*` tags and a dedicated 1200×630 image (`public/og-image.png`).
- **Structured data**: JSON-LD `SoftwareApplication` schema embedded in `index.html`.
- **Web manifest**: static `public/manifest.webmanifest` served at `/manifest.webmanifest`.
- **Crawler files**: `public/robots.txt` references the static `public/sitemap.xml` served at `/sitemap.xml`.

The Open Graph image can be regenerated (after a branding change) with:

```bash
npm run og:image
```

The end-to-end tests in `e2e/seo.spec.ts` assert these tags are present, valid, and served correctly.

## Type Checking & Linting

Before pushing your changes, run type checking and linting:

```bash
# Type check and build
npm run build

# Run ESLint
npm run lint

# TypeScript check without build
npx tsc --noEmit
```

## Footer Links

The footer is kept on a single line and links to the author's pages:

- **Personal Page**: [louisvolant.com](https://www.louisvolant.com)
- **Portfolio**: [louisvolant.com/portfolio](https://www.louisvolant.com/portfolio)

## Related Projects

Other projects from the same author, kept here for reference:

- **Password Keeper**: [securaised.net](https://www.securaised.net)
- **Skipass Checker**: [skipass-earlybird-checker.louisvolant.com](https://skipass-earlybird-checker.louisvolant.com)
- **Sun Over The Cloud**: [sunoverthe.cloud](https://sunoverthe.cloud)
- **Build My CV**: [buildmycv.net](https://buildmycv.net)
- **My 20 years old blog**: [abricocotier.fr](https://www.abricocotier.fr)
- **Currency Converter**: [currency-converter.louisvolant.com](https://currency-converter.louisvolant.com)
- **Whois**: [whois.louisvolant.com](https://whois.louisvolant.com)
- **MyFilmList**: [myfilmlist.net](https://www.myfilmlist.net)
- **FuelStats**: [fuelstats.net](https://www.fuelstats.net)
- **OpenSkipass**: [openskipass.com](https://www.openskipass.com)

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## Acknowledgments

- [Vite](https://vite.dev/)
- [React](https://react.dev/)
- [WaveSurfer.js](https://wavesurfer.xyz/)
- [Cloudflare](https://developers.cloudflare.com/)
