# Skylight Control website

The website of [Skylight Control](https://github.com/COPPSARY/skylight-control), one small panel for the fans, graphics,
screen, battery and lights of your laptop. Teal wind blows through every page, and a working copy of the panel controls it.

Address: https://coppsary.github.io/skylight-control.website/

## Run it

Needs Node 24.

```
npm install
npm run dev        # http://localhost:4321/skylight-control.website/
npm run build      # writes the finished site to dist
npm run preview    # serves dist
```

It is built with [Astro](https://astro.build) and [GSAP](https://gsap.com), like the
[website of Skylight](https://github.com/COPPSARY/skylight.website). There is no framework in the browser.

## Where things are

| Folder | What |
|---|---|
| `src/pages` | One file per page |
| `src/data` | Addresses, measurements, features, and a saved copy of the releases |
| `src/wind` | The wind behind the pages, drawn with WebGL. Without it there is a plain gradient |
| `src/panel` | The panel: springs, draggable buttons, the fan curve's rules, the questions |
| `src/bar` | The pill at the top, which opens into the menu |
| `src/scenes` | What the home page does while one scrolls |
| `src/assets/shots` | Pictures of the real app |

Springs, icons, sizes and the words of the questions follow the app's own code. If they change there, change them here.

## Publish

Every push to `main` publishes the site, after the tests passed. Pull requests are only tested. To start it
yourself, open Actions, then "Publish the site", then "Run workflow".

A new release of the app, or a change to its notes, publishes the site too. "Look for a release" compares them every 15
minutes. The app's repository can start it at once, if it has the secret `WEBSITE_TOKEN` that its `website.yml` tells of.
The site is also built once a day.

If publishing fails, an issue opens by itself. It closes when publishing works again.

Once, in the settings of this repository: Pages, then Source, then "GitHub Actions". On GitHub's free plan the
repository has to be public.

### After a release of the app

The version, size, checksum, changelog and feed follow by themselves, if the newest release has the file
`SkylightControlSetup.exe`. If it has not, publishing stops and the site stays as it was. These are written by hand:

- `src/data/site.ts`: memory figures, the laptop it was tested on, and `MESSAGES`, the first versions of both
  apps that show messages in the island. Until both are set, the site says that they are still to come.
- `src/data/features.ts`, `src/pages/compatibility.astro`, and the pictures in `src/assets/shots`.

### Own domain

1. In `astro.config.mjs`, set `site` to the domain and `base` to `/`.
2. Put the domain in a file named `public/CNAME`.
3. Set the domain in the Pages settings.

## Scripts

| Command | What |
|---|---|
| `npm run check` | Types |
| `npm test` | Springs, the rules of the fan curve, and release notes |
| `npm run e2e` | Behaviour, links and accessibility, in Chrome. Needs `npm run preview -- --port 4322` |
| `node scripts/contrast.mjs` | Measures every text against the wind behind it. Needs `npm run dev` |
| `node scripts/speed.mjs` | Lighthouse. Run it alone, on the same preview as `e2e` |
| `node scripts/shots.mjs phone /features/` | Takes pictures of pages, into `.shots` |
| `node scripts/phone.mjs` | Looks for things that stick out or lie on each other, on six sizes of phone. Needs `npm run dev` |
| `npm run releases` | Saves the app's releases for the changelog |
| `node scripts/live.mjs <address>` | Checks that every page of the published site is there |
| `npm run og` | Makes the share images. Needs `npm run dev` |
| `node scripts/icons.mjs <path to icons.rs>` | Takes the icons from the app's code |

## License

[GPL-3.0-only](LICENSE), like the app. The font is Inter, under the SIL Open Font License (`public/fonts/inter-license.txt`).

Skylight Control is made by COPPSARY and is not affiliated with the makers of the laptops and accessories it works with.
