# Ziyad Portfolio

Bilingual portfolio (English at `/`, Arabic at `/?lang=ar`) built with Next.js, React and three.js. The homepage is a journey through space: the launch site, the experience station, the project orbit and a signal to answer it. Every project also has its own page, and a Digital Twin answers on demand.

## Local development

```bash
npm install
cp .env.example .env
npm run dev
```

Use Node.js `^20.19.0`, `^22.13.0`, or `>=24.0.0`.

- `OPENROUTER_API_KEY`: required for Digital Twin replies.
- `OPENROUTER_MODEL`: optional model override; defaults are in `src/lib/openrouter.ts`.
- `NEXT_PUBLIC_SITE_URL`: production origin for canonical URLs, sitemap and metadata.

## Checks

`npm run build`, `npm run lint`, `npm run test`, `npm run test:e2e`, `npm run format:check`.

## Source

- `src/data/portfolio.ts`: project and career facts shared with the twin.
- `src/components/space`: the homepage; `scene` holds the three.js part.
- `src/components/portfolio`: frame of the project pages, chat dialog and project artwork.
- `src/app/[locale]/projects/[slug]/page.tsx`: project pages.
- `src/components/spec/IrtiwaShowcase.tsx`: reversible scroll animation using original app contours.
- `src/i18n`: Arabic and English copy.

Project graphics use original local assets; see `public/projects/README.md`. The 3D models come from `blender`; see `public/space/README.md`.

The public résumé at `public/ziyad-jaber-alhdriti-cv.pdf` is the phone-free version. Preserve that when replacing it.
