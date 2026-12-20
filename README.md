# Shaohe Wang Lab website

The [lab website](https://shaohewanglab.org) uses Jekyll. Most edits belong in Markdown or YAML. Jekyll generates the HTML in `_site/`.

## Preview locally

From the repository root, use Ruby with Bundler. The preview was tested with Ruby 3.3. On Apple Silicon with Homebrew Ruby, run `export PATH="/opt/homebrew/opt/ruby/bin:$PATH"` before the first install.

```sh
bundle install
./scripts/preview
```

Open [the local site](http://127.0.0.1:4017/). Save edits and refresh the browser. Restart the server after changes to `_config.yml`. Stop it with Control-C. To use a different port, run `PORT=4001 ./scripts/preview`. The preview keeps analytics off.

## Common edits

Use a serial comma before the final “and” or “or” in lists of three or more items. Preserve the original punctuation in published titles, official names, and quotations.

| To update | Edit |
| --- | --- |
| Homepage headline, introduction, and research overview | [Homepage](./index.md) |
| Papers and preprint announcements | [Publications](./_data/publications.yml) |
| Lab milestones and other news | [News](./_data/news.yml) |
| Research topics, captions, and related papers | [Research](./_research/) |
| Profiles and alumni | [Team](./_team/) and [alumni](./_data/alumni.yml) |
| Opportunities and application materials | [Join the lab](./join.html) |
| Lab life and resource links | [Gallery](./_data/gallery.yml) and [resources](./_data/resources.yml) |
| Menu, colors, and site details | [Navigation](./_data/navigation.yml), [palette](./_data/style.yml), and [configuration](./_config.yml) |

### Links

Use relative paths such as `/publications/#morales-2026` for lab pages and full URLs for external websites. The default layout opens external websites in a new tab, including links in Markdown. In HTML, use double quotes around URLs and let the layout set the target.

For the lab email, use `{% include email.html %}`. Update `email.user` and `email.domain` in `_config.yml` when the address changes. The browser turns the readable `{at}` version into a clickable email link. The address is still public.

### Add a paper once

Copy a record in `_data/publications.yml`. Give the paper a unique, stable `id` and a quoted date like `"2026-12-14"`. The list sorts by date. Keep the author order and set `lab`, `corresponding`, or `equal` where appropriate. Use `resources` for links to code, plasmids, or other material.

To announce a preprint, include `announce: true`, `news_name`, and `news_topic`. For bioRxiv, use the full-text URL with its version and `.full` suffix. Lab news and Selected publications share that URL. To link the paper from a research page, add its ID to the page’s `reading` list.

Other announcements go in `_data/news.yml`. The homepage shows up to five items, including the pinned lab opening. Further active items appear under **Earlier news**. Set `announce: false` to hide a row. All files in a public repository are readable, including comments and hidden items.

### Change a movie or topic

Each file in `_research/` creates a project page and a direct link to it on the homepage. Its filename determines the page URL. Set `order` to change the sequence.

The homepage uses `overview.still` for the decorative banner. The purple tint and crop come from [the home styles](./_includes/home-styles.css). To replace the still, put a WebP with a light background in `assets/media/`, update the filename in `index.md`, and check the crop on a phone and desktop.

The homepage features the `overview` movie from `index.md`. Both the overview and individual project movies play once when they come into view, then offer **Replay**. Visitors who prefer reduced motion can start playback with **Play**. The **Research overview** link on each project page returns to the homepage.

Store a silent MP4 and a matching WebP poster in `assets/media/`. Set `movie` to the filename without the extension. Update `seconds` and `caption`. Captions support Markdown links. Set `movie_by` to the name on a team profile to link the credit to that person. For a separate citation or other attribution, add `credit`. To link it to a publication, set `source_paper` to the paper’s ID. Check the scale bar, time labels, and credits at phone size. Use the same aspect ratio for the poster and the movie so the player keeps its shape when playback begins.

Keep local movie candidates in `_movie-options/`. The site and Git ignore that folder and files ending in `_annotated.mp4` in `assets/media/`. Use a separate name for the compressed web copy.

### Update people and photos

Copy a current profile in `_team/` and keep `layout: person` and `status: current`. Set `order` and use a square portrait in `assets/media/people/`. A larger `profile_image` is optional. When someone leaves, remove the current profile from the collection and add their public details to `_data/alumni.yml`.

For each gallery item, supply `name-small.webp` and `name.webp` in `assets/media/gallery/`. Set `image: name` and write a descriptive caption. Use `wide: true` for panoramas.

Keep the originals in the lab archive. You can use `assets/img/` for local copies while preparing photos. Git and Jekyll ignore that directory, so new clones won't include it. Use the optimized files in `assets/media/` for website links. Jekyll also excludes bibliography files and movie preparation files from the build.

## Interactive branching analytics

The production site sends four Google Analytics events. In **Reports → Engagement → Events**, filter by `branching_` and use **Total users** for distinct visitors or **Event count** for occurrences.

| Event | When it counts |
| --- | --- |
| `branching_link_view` | Once per homepage load when at least half the invitation is visible in a foreground tab, or when a visitor activates it first |
| `branching_link_click` | Each activation of the homepage invitation, including keyboard and middle clicks |
| `branching_gland_complete` | The first time the whole-gland result appears after a prediction |
| `branching_bud_complete` | The first time the single-bud result appears after a prediction |

Each exercise counts independently once per page load. Switching exercises, replaying, scrubbing, and using **Start over** do not add repeat completions. Visitors can also reach either exercise directly. The events omit guesses, mark counts, and coordinates. Analytics stays off in local previews.

## Check the site

```sh
bundle exec jekyll build --strict_front_matter
python3 scripts/check_site.py
```

The optional Python 3 check tests local links, media, anchors, page headings, and link targets in the build. Check external destinations and movie playback in a browser.

## Credits and reuse

The site uses [Source Sans 3](./assets/fonts/source-sans-3-LICENSE.txt), self-hosted from Fontsource (Latin variable, 5.3.2).

The original site used the Agency Jekyll theme under the [MIT license](./LIBRARY-LICENSE.txt). The site code may be used as a template. Please obtain explicit permission from the author before reusing lab images or videos.
