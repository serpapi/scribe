#!/usr/bin/env node

// Web interface/server for Scribe

import express, { json } from "express";
import serveStatic from "serve-static";
import path from 'path';
import fs from 'fs';
import { env } from 'node:process';
import { getArgs, supportedEngines, outputFormats, serpLangs, checkCmdExists, youtubeRegex, getSerpVideoInfo, getYtdlpVideoInfo, getAccountInfo, getSerpTranscript, getYtdlpTranscript, saveFile } from "./main.js";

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

// Check if SerpApi is available
if (!(env.SERPAPI_KEY)) {
    console.log("[Server] API key for SerpApi not found in SERPAPI_KEY environment variable")
}

// Set up serve-static middleware to serve files from the 'public' folder
app.use(serveStatic(publicDir));

// Middleware to parse URL-encoded bodies (from HTML forms)
app.use(express.urlencoded({ extended: true }));

/**
 * Gets the list of saved books.
 * @returns {Array} List of file names for saved books.
 */
function getFileList() {
    const allowedExtensions = new Set(outputFormats.map(f => `.${f.ext}`));
    const files = fs.readdirSync(booksDir, { withFileTypes: true })
        .filter(dirent => {
            // Filter out directories
            if (!dirent.isFile()) return false;
            // Check file extension
            const ext = path.extname(dirent.name).toLowerCase();
            return allowedExtensions.has(ext);
        })
        .map(dirent => dirent.name); // Return just the filenames
    return files;
}

/**
 * Save a book from a POST request.
 * @param {Request} req The HTTP request object from the client.
 * @returns {Promise<object>} An object containing a "success" key if successful with the file path, or an "error" key if unsuccessful that contains a message.
 */
async function saveBook(req) {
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
        videoId: videoId,
        engine: req.body.engine,
        serpApiKey: env.SERPAPI_KEY,
        outputFormat: req.body.format,
        videoLang: req.body.language
    }
    // Check that the selected engine is available
    if (settings.engine === "serpapi") {
        if (settings.serpApiKey) {
            // Check account is valid
            let accountData;
            try {
                accountData = await getAccountInfo(settings.serpApiKey);
            } catch (e) {
                console.log(`[${videoId}] Error logging into SerpApi: ${e.message}`);
                returnData["error"] = `Error logging into SerpApi: ${e.message}`;
                return returnData;
            }
            console.log(`[${videoId}] Logged in with SerpApi account: ${accountData["account_email"] || "(unknown email)"}`);
            // Check if there are enough searches left
            if (accountData?.total_searches_left !== undefined && accountData.total_searches_left < 2) {
                console.log(`[${videoId}] Not enough SerpApi searches remaining! Check your account here: https://serpapi.com/dashboard`);
                returnData["error"] = `Not enough SerpApi searches remaining! Check your account here: https://serpapi.com/dashboard`;
                return returnData;
            }
        } else {
            console.log(`[${videoId}] Could not find an API key for SerpApi in the SERPAPI_KEY environment variable.`);
            returnData["error"] = "Could not find an API key for SerpApi in the SERPAPI_KEY environment variable."
            return returnData;
        }
    } else if (settings.engine === "ytdlp") {
        if (!ytdlpInstalled) {
            returnData["error"] = "Could not find an installation of yt-dlp on the server."
            return returnData;
        }
    }
    // Get video information with the requested engine
    let videoInfo, bookText;
    console.log(`[${videoId}] Fetching video information...`);
    try {
        if (settings.engine === "serpapi") {
            videoInfo = await getSerpVideoInfo(settings.videoId, settings.serpApiKey, settings.videoLang);
        } else if (settings.engine === "ytdlp") {
            videoInfo = getYtdlpVideoInfo(settings.videoId);
        }
        settings = { ...settings, ...videoInfo };
    } catch (e) {
        console.log(`[${videoId}] Error fetching video information:`, e);
        returnData["error"] = `Error fetching video information: ${e.message}`;
        return returnData;
    }
    // Set file title based on title, creator, and video ID
    const fileName = `${settings.videoTitle} - ${settings.videoCreator} - ${videoId}.${settings.outputFormat}`;
    settings.outputPath = path.resolve(booksDir, fileName);
    // Get video transcript with the requested engine
    console.log(`[${videoId}] Fetching video transcript...`);
    try {
        if (settings.engine === "serpapi") {
            bookText = await getSerpTranscript(settings);
        } else if (settings.engine === "ytdlp") {
            bookText = await getYtdlpTranscript(settings);
        }
    } catch (e) {
        console.log(`[${videoId}] Error fetching video transcript:`, e);
        returnData["error"] = `Error fetching video transcript: ${e.message}`;
        return returnData;
    }
    // Write file
    let savedFilePath;
    try {
        savedFilePath = saveFile(settings, bookText);
        console.log(`[${videoId}] Saved file: ${savedFilePath}`);
    } catch (e) {
        console.log(`[${videoId}] Error saving file:`, e);
        returnData["error"] = `Error saving file: ${e.message}`;
        return returnData;
    }
    // Return a success confirmation
    returnData["success"] = path.basename(savedFilePath);
    return returnData;
}

// Set up home page
app.get(['/', '/index.html'], function (req, res) {
    res.render("index", {
        userLang: setLang(req.headers),
        outputFormats: outputFormats,
        supportedEngines: supportedEngines,
        supportedLangs: serpLangs,
        library: getFileList()
    });
});

// Handle book generation requests
app.post("/", async function (req, res) {
    const convert = await saveBook(req);
    // Send result page
    res.render("index", {
        userLang: setLang(req.headers),
        outputFormats: outputFormats,
        supportedEngines: supportedEngines,
        supportedLangs: serpLangs,
        errorMessage: convert?.error,
        library: getFileList(),
        latestBook: convert?.success
    });
});

// Handle book download requests
app.get('/download/:book', function (req, res) {
    const requestedBook = req.params.book;
    const bookFile = path.join(booksDir, requestedBook);
    if (fs.existsSync(bookFile)) {
        res.download(bookFile);
        console.log(`[Server] Downloading book: ${requestedBook}`);
    } else {
        res.status(404).send("File not found.");
    }
})

// Handle book deletion requests
app.post("/delete", function (req, res) {
    const requestedBook = req.body.book;
    const bookFile = path.join(booksDir, requestedBook);
    if (fs.existsSync(bookFile)) {
        fs.rmSync(bookFile);
        console.log(`[Server] Deleted book: ${requestedBook}`);
    }
    // Redirect to home page when complete
    res.redirect("/");
})

// Start the HTTP server
const port = (args?.port || args?.p || 3500);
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