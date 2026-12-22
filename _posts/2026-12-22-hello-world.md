---
# ── Front matter: everything between the --- lines is post settings ──
title: "Hello, world: how this blog works"
subtitle: "A reference post showing every element I can use: text, photos, galleries, GIFs, videos, code and more."
date: 2026-12-22
tags: [meta, maglev]
cover: /img/blog/cover.jpg        # optional: shown at the top and as the list thumbnail
cover_alt: "Night street"
---

This is the first post, and it doubles as a **template**. Copy this file, rename it to
`YYYY-MM-DD-your-title.md` inside `_posts/`, change the front matter, and write. Everything
below is a working example of something you can put in a post.

## Text basics

Regular paragraphs are just text. You can use **bold**, *italics*, ~~strikethrough~~,
`inline code`, and [links](/portfolio/). A blank line starts a new paragraph.

> Blockquotes are good for pulling out a thought, or quoting someone else.

### Lists

- Bullet points start with a dash
- Like this
  - Indent two spaces to nest

1. Numbered lists
2. Count themselves
3. Automatically

- [x] Task lists work too
- [ ] Like a to-do list

---

## Photos

A single photo with a caption (click to open full size):

{% include figure.html src="/img/about/jack.jpg" caption="A single photo with a caption" %}

Or the plain Markdown way, with no caption:

![Alt text describing the photo](/img/hems.jpg)

### Photo dump (gallery)

List as many images as you want, separated by commas. They tile into a square grid:

{% include gallery.html images="/img/lathe/image38.jpg, /img/lathe/image10.jpg, /img/lathe/image2.jpg, /img/segway.png, /img/maglev.png, /img/drone.png" caption="A photo dump: anything goes" %}

## GIFs

GIFs work exactly like photos:

{% include figure.html src="/img/blog/example.gif" caption="A GIF from my maglev digital twin" %}

## Videos

A video file from the repo, looping silently like a GIF (smaller and smoother than a real GIF):

{% include video.html src="/img/blog/example.mp4" loop=true caption="Looping MP4, no controls" %}

The same file with play controls instead:

{% include video.html src="/img/blog/example.mp4" caption="MP4 with controls" %}

A YouTube video (use the ID from the URL, the part after `v=`):

{% include youtube.html id="guSZPlWsTD4" caption="HEMS demo on YouTube" %}

## Callouts

{% include callout.html label="tip" text="Callouts highlight a side note. **Markdown** works inside them." %}

## Code

```python
def pd_control(error, d_error, kp=12.0, kd=0.8):
    """The whole maglev controller, basically."""
    return kp * error + kd * d_error
```

## Tables

| System        | Lyapunov function | V̇ |
|---------------|-------------------|----|
| ẋ = −x³ + y, ẏ = −x − y³ | x² + y² | −2(x⁴ + y⁴) |
| ẋ = y, ẏ = −x³ − y       | x⁴/4 + y²/2 | −y² |

## Footnotes

Footnotes are handy for side comments.[^1]

[^1]: Like this one. It shows up at the bottom of the post.

---

## Cheat sheet

The raw syntax for the special elements above:

```liquid
{% raw %}{% include figure.html src="/img/blog/photo.jpg" caption="Caption" %}
{% include gallery.html images="/img/blog/a.jpg, /img/blog/b.jpg" caption="Caption" %}
{% include video.html src="/img/blog/clip.mp4" loop=true caption="Looping clip" %}
{% include video.html src="/img/blog/clip.mp4" caption="Clip with controls" %}
{% include youtube.html id="VIDEO_ID" caption="Caption" %}
{% include callout.html label="note" text="Some **markdown** text" %}{% endraw %}
```

Put photos and videos for posts in `img/blog/` (a folder per post keeps things tidy, like
`img/blog/2026-12-22/`). Then commit and push, and GitHub Pages rebuilds the site in about a minute.
