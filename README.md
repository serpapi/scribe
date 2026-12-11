# Scribe

Scribe is a tool for converting YouTube videos into eBooks that you can read on any device. You can install Scribe as a command-line application or self-hosted web service.

Scribe uses the [YouTube Video API](https://serpapi.com/youtube-video-api) and [YouTube Video Transcript API](https://serpapi.com/youtube-video-transcript) from [SerpApi](https://serpapi.com/) to retrieve video information and transcripts. Alternatively, video information and a lower-quality transcript can be fetched with [yt-dlp](https://github.com/yt-dlp/yt-dlp).

**Features:**
- Save books as ePub format, ideal for most e-readers and [Send to Kindle](https://www.amazon.com/sendtokindle)
- Save books as Markdown, HTML, RTF, or TXT format for wider compatibility
- Transcribed text comes directly from YouTube, and is not summarized or modified
- Chapters from YouTube are saved as book chapters (YouTube's AI-generated chapters are ignored)
- Timestamp links are added for quickly checking a section in the original video

## Requirements

[Pandoc](https://pandoc.org/installing.html) must be installed, Scribe uses it for exporting to all file formats.

If you want to use the SerpApi engine with the higher-quality transcription, [register for a free SerpApi account](https://serpapi.com/users/sign_up). You can log in with `scribe --login`, which saves the API key to `.scribe-settings` in your home directory.

The yt-dlp engine requires [installing yt-dlp](https://github.com/yt-dlp/yt-dlp#installation).

## How to use the CLI app

In your system's Terminal application or PowerShell, you can run the help command to see all available options:

```shell
scribe --help
```

The basic usage is just adding a YouTube video URL to the end of the command, like this:

```shell
scribe "https://youtu.be/gzF7aHxk4Y4"
```

This saves a video in HTML format, with requested text in US English, using the SerpApi engine:

```shell
scribe --engine serpapi --format html --lang en-us "https://youtu.be/gzF7aHxk4Y4"
```

You can use `-o` or `--output` to set a custom output location, like this:

```shell
scribe --format epub -o "/Users/bob/Desktop/mybook.epub" "https://youtu.be/gzF7aHxk4Y4"
```

See the `--help` for all available options.

## How to host the web app

You can start the web server with the `scribe-web` command, and optionally specify a port:

```sh
byline-web --port 8120
```