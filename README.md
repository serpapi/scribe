# Scribe

Scribe is a tool for converting YouTube videos into eBooks that you can read on any device. You can install Scribe as a command-line application or self-hosted web service.

Scribe uses the [YouTube Video API](https://serpapi.com/youtube-video-api) and [YouTube Video Transcript API](https://serpapi.com/youtube-video-transcript) from [SerpApi](https://serpapi.com/) to retrieve video information and transcripts. Alternatively, video information and a lower-quality transcript can be fetched with [yt-dlp](https://github.com/yt-dlp/yt-dlp).

![ByScribeline NPM version](https://img.shields.io/npm/v/serpapi-scribe) ![Scribe download count](https://img.shields.io/npm/d18m/serpapi-scribe)

**Features:**
- Save books as ePub format, ideal for most e-readers and [Send to Kindle](https://www.amazon.com/sendtokindle)
- Save books as Markdown, HTML, RTF, or TXT format for wider compatibility
- Transcribed text comes directly from YouTube, and is not summarized or modified
- Chapters from YouTube are saved as book chapters (YouTube's AI-generated chapters are ignored)
- Timestamp links are added for quickly checking a section in the original video

## How to install Scribe

Scribe works on Windows, macOS, and Linux, with the Node.js runtime. Besides Node.js, you also need [Pandoc](https://pandoc.org/installing.html) installed, and [yt-dlp](https://github.com/yt-dlp/yt-dlp#installation) if you want to use the yt-dlp engine.

### Windows

Press the `Win + X` keyboard shortcut, and select Windows PowerShell (Admin) or Terminal (Admin). Next, copy the below command that installs Node.js and Pandoc, paste it into the window (Ctrl+V), and press the Enter/Return key:

```ps
winget install -e --source winget OpenJS.NodeJS.LTS JohnMacFarlane.Pandoc
```

Open a new PowerShell Admin window or Terminal tab, then run this command:

```sh
npm install -g serpapi-scribe
```

If you get an error that running scripts is disabled, use this command to allow signed scripts, then try the install command again:

```sh
Set-ExecutionPolicy RemoteSigned
```

You can run `scribe --help` to verify Scribe is installed.

### Linux

The process for installing Node.js, NPM, and Pandoc varies by distribution. Here's how to do it on Ubuntu-like distros:

```sh
sudo apt install nodejs npm pandoc
```

Then, install Scribe from NPM:

```sh
npm install -g serpapi-scribe
```

You can run `scribe --help` to verify Scribe is installed.

### macOS

Install the [Homebrew package manager](https://brew.sh), then open a new Terminal window/tab and run this command to install Node.js, NPM, and Pandoc:

```
brew install node pandoc
```

Then, install Scribe from NPM:

```sh
npm install -g serpapi-scribe
```

You can run `scribe --help` to verify Scribe is installed.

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

After [installing the NPM package](#how-to-install-scribe), you can start the web server with the `scribe-web` command, and optionally specify a port:

```shell
scribe-web --port 8120
```

The SerpApi engine requires a [SerpApi API key](https://serpapi.com/manage-api-key) in the `SERPAPI_KEY` environment variable. The yt-dlp engine requires [yt-dlp](https://github.com/yt-dlp/yt-dlp#installation) to be installed.