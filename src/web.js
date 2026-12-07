#!/usr/bin/env node

// Web interface/server for Scribe

import express, { json } from "express";
import serveStatic from "serve-static";
import path from 'path';
import fs from 'fs';
import { loadEnvFile, env } from 'node:process';
import { getArgs, supportedEngines, outputFormats, serpLangs, checkCmdExists, youtubeRegex, getYtdlpVideoInfo } from "./main.js";

const publicDir = path.resolve(import.meta.dirname, '../public');
const booksDir = path.resolve(import.meta.dirname, '../books');
const args = getArgs();

/**
 * Set the default language for the YouTube transcript, based on the user's web browser and the supported languages.
 * @param {*} headers Headers from the HTP request.
 * @returns {string} The language string to set as the default, like "en-US".
 */
function setLang(headers) {
    if ("accept-language" in headers) {
        const list = headers["accept-language"].split(/,|\;/);
        for (const supportedLang of list) {
            for (const thisLang of Object.keys(serpLangs)) {
                if (supportedLang === serpLangs[thisLang]["language_code"]) {
                    return serpLangs[thisLang]["language_code"];
                }
            }
        }
    }
    return "en-US";
}

// Check that Pandoc is installed
const pandocInstalled = checkCmdExists("pandoc");
if (!pandocInstalled) {
    console.log("Pandoc is required but is not installed. Get it from here: https://pandoc.org/installing.html\n");
    process.exit(1);
}

// Check that yt-dlp is installed
const ytdlpInstalled = checkCmdExists("yt-dlp");

// Initialize Express and EJS view engine
const app = express();
app.set("views", path.resolve(import.meta.dirname, "./views"));
app.set("view engine", "ejs");

// Create folder for book storage, if it doesn't already exist
if (!(fs.existsSync(booksDir))) {
    fs.mkdirSync(booksDir)
}

// Set up serve-static middleware to serve files from the 'public' folder
app.use(serveStatic(publicDir));

// Middleware to parse URL-encoded bodies (from HTML forms)
app.use(express.urlencoded({ extended: true }));

async function saveBook(req) {
    let videoInfo, bookText;
    let returnData = {};
    // Check for a valid video URL
    const videoId = youtubeRegex.exec(req.body.url)?.groups?.videoID;
    if (videoId) {
        console.log(`[${videoId}] Starting book conversion...`);
    } else {
        returnData["error"] = "Could not extract video ID from URL."
        return returnData;
    }
    // Set initial conversion settings
    let settings = {
        videoUrl: videoId,
        engine: req.body.engine,
        serpApiKey: env.SERPAPI_KEY,
        outputFormats: req.body.format,
        videoLang: req.body.language
    }
    // Check that SerpApi is available if that engine is selected
    if (settings.engine === "serpapi") {
        if (settings.serpApiKey) {
            // Check account works
            let accountData;
            try {
                accountData = await getAccountInfo(settings.serpApiKey);
            } catch (e) {
                console.log(`[${videoId}] Error logging into SerpApi: ${e.message}`);
                returnData["error"] = `Error logging into SerpApi: ${e.message}`;
                return returnData;
            }
            console.log(`[${videoId}] Logged in with SerpApi account: ${accountData["account_email"] || "(unknown email)"}`);
        } else {
            returnData["error"] = "Could not find an API key for SerpApi in the SERPAPI_KEY environment variable."
            return returnData;
        }
    }
    // Check if yt-dlp is available if that engine is selected
    if (settings.engine === "ytdlp") {
        if (!ytdlpInstalled) {
            returnData["error"] = "Could not find an installation of yt-dlp on the server."
            return returnData;
        }
    }
    // Get the video transcript with the requested engine
    return returnData;
}

// Set up home page
app.get(['/', '/index.html'], function (req, res) {
    // TODO: Only show engines that are working on initialization, auto-select language from browser's setting
    res.render("index", {
        userLang: setLang(req.headers),
        outputFormats: outputFormats,
        supportedEngines: supportedEngines,
        supportedLangs: serpLangs,
    });
});

// Handle requests
app.post("/", async function (req, res) {
    const convert = await saveBook(req);
    // Send result page
    res.render("index", {
        userLang: setLang(req.headers),
        outputFormats: outputFormats,
        supportedEngines: supportedEngines,
        supportedLangs: serpLangs,
        errorMessage: convert?.error
    });
});

// Start the HTTP server
const port = (args?.port || 3500);
app.listen(port, () => {
    console.log(`[Server] Web UI is running: http://localhost:${port}`);
});

// Listen for termination signals
const gracefulShutdown = () => {
    console.log('[Server] Received shutdown signal, closing server...');
    process.exit(0);
};
process.on('SIGINT', gracefulShutdown);
process.on('SIGTERM', gracefulShutdown);