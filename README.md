# Scribe

Scribe is a tool for converting YouTube videos into eBooks that you can read on any device. You can install Scribe as a command-line application or self-hosted web service.

Scribe uses the [YouTube Video API](https://serpapi.com/youtube-video-api) and [YouTube Video Transcript API](https://serpapi.com/youtube-video-transcript) from [SerpApi](https://serpapi.com/) to retrieve video information and transcripts. Alternatively, video information and a lower-quality transcript can be fetched with [yt-dlp](https://github.com/yt-dlp/yt-dlp).

**Features:**
- Save books as ePub format, ideal for most e-readers and [Send to Kindle](https://www.amazon.com/sendtokindle)
- Save books as Markdown, HTML, RTF, or TXT format for wider compatibility
- Transcribed text comes directly from YouTube, and is not summarized or modified
- Chapters from YouTube are saved as book chapters (YouTube's AI-generated chapters are ignored)
- Timestamp links are added for quickly checking a section in the original video

This is still in early development!

**CLI usage:**

```shell
node src/cli.js 'https://youtu.be/gzF7aHxk4Y4' -format epub -lang en-GB -o "New Vegas.epub"
```

Use `-help` to see all arguments.