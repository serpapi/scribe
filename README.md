# Scribe

![Scribe NPM version](https://img.shields.io/npm/v/serpapi-scribe) ![Scribe NPM download count](https://img.shields.io/npm/d18m/serpapi-scribe?label=npm%20downloads
) ![Scribe Docker pulls](https://img.shields.io/docker/pulls/serpapi/scribe)

Scribe is a tool for converting YouTube videos into eBooks that you can read on any device. You can install Scribe as a command-line application or self-hosted web service.

Scribe uses the [YouTube Video API](https://serpapi.com/youtube-video-api) and [YouTube Video Transcript API](https://serpapi.com/youtube-video-transcript) from [SerpApi](https://serpapi.com/) to retrieve video information and transcripts. Alternatively, [yt-dlp](https://github.com/yt-dlp/yt-dlp) can provide lower-quality transcripts with no API required.

![Scribe web UI and terminal CLI](screenshot.png)

## Features

- Save books as ePub format, ideal for most e-readers and [Send to Kindle](https://www.amazon.com/sendtokindle)
- Save books as Markdown, HTML, RTF, or TXT format for wider compatibility
- Works on Windows, macOS, Linux, and Docker Engine
- Easy setup on NAS and homelab setups with Docker Compose
- Transcribed text comes directly from YouTube, and is not summarized or modified
- Chapters from YouTube are saved as book chapters, and YouTube's AI-generated chapters are ignored
- Timestamp links are added for quickly checking a section in the original video
- Available on [NPM](https://www.npmjs.com/package/serpapi-scribe) and [Docker Hub](https://hub.docker.com/repository/docker/serpapi/scribe/)

## How to install Scribe

Scribe works on Windows, macOS, and Linux, with the Node.js runtime, and also requires [Pandoc](https://pandoc.org/installing.html) to be installed. The [yt-dlp](https://github.com/yt-dlp/yt-dlp#installation) application is only needed if you want to use the yt-dlp engine instead of SerpApi.

### Windows

Press the `Win + X` keyboard shortcut, and select Windows PowerShell (Admin) or Terminal (Admin). Next, copy the below command to install all dependencies (Node, Pandoc, and yt-dlp), paste it into the window (Ctrl+V), and press the Enter/Return key:

```ps
winget install -e --source winget OpenJS.NodeJS.LTS JohnMacFarlane.Pandoc yt-dlp.yt-dlp
```

This will install Node.js, Pandoc, and yt-dlp so you can use all available features.

Next, open a new PowerShell Admin window or Terminal tab, then run this command:

```ps
npm install -g serpapi-scribe
```

If you get an error that running scripts is disabled, use this command to allow signed scripts, then try the install command again:

```ps
Set-ExecutionPolicy RemoteSigned
```

You can run `scribe --help` to verify Scribe is installed.

### Linux

The process for installing Node.js, NPM, and Pandoc varies by distribution. Here's how to do it on Ubuntu-like distros:

```sh
sudo apt install nodejs npm pandoc
```

If you want to use the yt-dlp engine, then [install yt-dlp](https://github.com/yt-dlp/yt-dlp#installation) as well. Finally, install Scribe from NPM:

```sh
npm install -g serpapi-scribe
```

You can run `scribe --help` to verify Scribe is installed.

### macOS

Install the [Homebrew package manager](https://brew.sh), then open a new Terminal window/tab and run this command:

```sh
brew install node pandoc yt-dlp
```

This will install Node.js, Pandoc, and yt-dlp so you can use all available features. Then, install Scribe from NPM:

```sh
npm install -g serpapi-scribe
```

You can run `scribe --help` to verify Scribe is installed.

### Docker Compose

The Docker image runs Scribe as a web application, with all dependencies already installed. If you are already familiar with Docker Compose, see the [sample Docker Compose configuration](compose.yaml).

You need [Docker Compose installed](https://docs.docker.com/compose/install/) on your device. On some platforms, Docker Engine only runs while the Docker Desktop application is opened.

Create a folder somewhere to store the project, then open a Terminal/PowerShell window in that location. You can do that by running `cd` followed by the path, like this:

```sh
cd /path/to/my/scribe/installation
```

Next, save the [Docker Compose configuration](compose.yaml) to the folder as `compose.yaml`, using curl or another tool:

```sh
curl --output compose.yaml "https://raw.githubusercontent.com/serpapi/scribe/refs/heads/master/compose.yaml"
```

You can open the `compose.yaml` file in any text editor to see the available options. For example, pasting your own API key in the `SERPAPI_KEY` environment variable is required for the SerpApi engine.

Finally, start the container:

```sh
docker compose up
```

The web UI will be live at `http://localhost:8000` in a web browser. You can access the web app on your network's other devices by replacing `localhost` with the local IP address of the host, such as `192.168.1.200`.

If the yt-dlp engine stops working, stop the container and start it again, which will check for yt-dlp updates during startup.

## How to use the CLI app

In your system's Terminal application or PowerShell, the basic usage is running `scribe` with a YouTube video URL at the end, like this:

```shell
scribe "https://youtu.be/gzF7aHxk4Y4"
```

SerpApi is the default engine for retrieving video information and transcripts. It requires [creating a free SerpApi account](https://serpapi.com/users/sign_up) and copying your [API key](https://serpapi.com/manage-api-key) into Scribe when requested.

If you want to use the yt-dlp engine instead, which does not require an account but creates lower-quality transcripts, add `--engine ytdlp` to the command:

```shell
scribe --engine ytdlp "https://youtu.be/gzF7aHxk4Y4"
```

This saves a video in HTML format, with requested text in US English, using the SerpApi engine:

```shell
scribe --engine serpapi --format html --lang en-us "https://youtu.be/gzF7aHxk4Y4"
```

You can use `-o` or `--output` to set a custom output location, like this:

```shell
scribe --format epub -o "/Users/bob/Desktop/mybook.epub" "https://youtu.be/gzF7aHxk4Y4"
```

See `scribe --help` for all available options.

## How to use the web app

If you use the Docker image, the web app is accessible at `http://localhost:80`. The [sample Docker Compose file](compose.yaml) uses port `8000` for external connections, so if you don't change that, it's available at `http://localhost:8000`.

If you use [the NPM package](#how-to-install-scribe), you can start the web server with the `scribe-web` command, and optionally specify a port:

```shell
scribe-web --port 8120
```

The SerpApi engine requires a [SerpApi API key](https://serpapi.com/manage-api-key) in the `SERPAPI_KEY` environment variable. The yt-dlp engine requires [yt-dlp](https://github.com/yt-dlp/yt-dlp#installation) to be installed.

You can access the web app on your network's other devices by replacing `localhost` with the local IP address of the host, such as `192.168.1.200`.