# Charnita Davis — Instructional Design Portfolio

A static portfolio site made with plain HTML, CSS and JavaScript. There's no build step and no framework, and it runs on any static host (GitHub Pages, Netlify, Cloudflare Pages and others).

## Preview locally

The pages load their content from the `data/` folder, and browsers block that when a file is opened directly. Run a small local server from this folder instead:

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000.

## Folder structure

```
index.html        Home
projects.html     Case study gallery
project.html      Case study TEMPLATE (project.html?id=<project-id>)
samples.html      Filterable work samples
sample.html       Work sample TEMPLATE (sample.html?id=<sample-id>)
about.html        About Me (edit text directly in this file)
resume.html       Résumé page
data/
  site.json       Contact details and résumé PDF path
  projects.json   All case studies
  samples.json    All work samples + filter categories
  resume.json     Experience, education, certifications, skills
  templates/      Blank entries to copy when adding a project or sample
assets/
  css/styles.css  The whole design system (colors and type are at the top)
  js/app.js       Navigation, rendering, filters, media viewer
  images/         Thumbnails, headshot, project images
  docs/           PDFs (résumé, job aids, guides)
  video/          Video files and caption (.vtt) files
  elearning/      Published HTML5 eLearning folders
```

## Placeholders

Any text in **[square brackets]** is a placeholder. It shows on the page with a dashed terracotta outline until you replace it. To finish the site, search the project for `[` and replace each one.

## Add, edit or remove a case study

1. Copy `data/templates/project-template.json` into the `projects` list in `data/projects.json`.
2. Give it a unique `id` (lowercase, with hyphens). The page URL becomes `project.html?id=your-id`.
3. Fill in the fields:
   - `order` sets the position in the gallery, and `featured: true` puts it on the home page (the first 3 are shown).
   - `summary`, `overview`, `challenge`, `audience` and `role`: text fields can be a single string or a list of paragraphs.
   - `atAGlance` fills the sidebar (role, audience, timeline, tools, deliverables).
   - `process` is a list of `{ "phase", "description" }` steps.
   - `deliverables` is a list of `{ "title", "description", "sampleId" }`. `sampleId` links to a work sample.
   - `media` is an optional list of embedded previews (see *Media types* below).
   - `results` holds `metrics` (value + label) and a `summary`. Only include results you can verify.
4. To remove a project, delete its entry. To hide a section, delete its field or leave it empty, and the template skips it.

## Add, edit or remove a work sample

1. Copy `data/templates/sample-template.json` into the `samples` list in `data/samples.json`.
2. Set `category` to one of the category `id`s at the top of `samples.json`. Add a new category there to get a new filter button (categories with no samples are hidden).
3. Set `media`, and optionally `downloads`, `tools`, `notes` and `relatedProject` (a project `id`).

Filtered views can be linked directly, e.g. `samples.html?type=job-aid`.

## Media types

Each `media` object has a `type`:

| type    | Use for | Example |
|---------|---------|---------|
| `html5` | Published Storyline / Rise / Captivate / custom HTML courses | `{ "type": "html5", "src": "assets/elearning/my-course/story.html", "title": "..." }` |
| `pdf`   | Job aids, guides, storyboards as PDF | `{ "type": "pdf", "src": "assets/docs/job-aid.pdf", "title": "..." }` |
| `video` | Self-hosted MP4 with captions | `{ "type": "video", "src": "assets/video/intro.mp4", "poster": "assets/images/intro.jpg", "captions": "assets/video/intro.vtt" }` |
| `embed` | YouTube / Vimeo | `{ "type": "embed", "src": "https://www.youtube-nocookie.com/embed/VIDEO_ID", "title": "..." }` |
| `image` | Screenshots, storyboard pages (opens larger on click) | `{ "type": "image", "images": [{ "src": "...", "alt": "...", "caption": "..." }] }` |

Any media can have a `caption`. If `src` is empty, a labeled placeholder box is shown.

**eLearning:** copy your whole published output folder into `assets/elearning/` and point `src` at its launch file. The folder `assets/elearning/demo-module/` is a demo placeholder. Delete it once you've added your own.

**Downloads:** `"downloads": [{ "label": "Job aid (PDF)", "src": "assets/docs/job-aid.pdf", "format": "PDF", "size": "240 KB" }]`

## Other updates

- **Headshot:** add your photo (4:5 ratio works best) to `assets/images/` and update the `<img>` in `index.html` and `about.html`, including the `alt` text.
- **Contact details:** edit `data/site.json`.
- **Résumé PDF:** save it as `assets/docs/Charnita-Davis-Resume.pdf`, or change `resumePdf` in `site.json`. The download button turns on automatically once the file exists.
- **Core capabilities (home page):** these are in `index.html`. Edit them to reflect your strengths.
- **Colors and fonts:** these are set by the variables at the top of `assets/css/styles.css`.

## Accessibility checklist when adding content

- Write meaningful `alt` text for every image (describe what matters, not "image of").
- Provide captions (`.vtt`) for videos.
- Give every embedded module and PDF a descriptive `title`.

## Fonts

Fraunces and Source Sans 3 are self-hosted in `assets/fonts/` under the SIL Open Font License.
