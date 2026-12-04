#!/usr/bin/env node

// CLI for Scribe

import os from "node:os";
import * as readline from 'node:readline/promises';
import path from 'path';
import { checkCmdExists, getAccountInfo, getSerpTranscript, getSerpVideoInfo, saveFile, outputFormats, serpLangs, supportedEngines, getYtdlpVideoInfo, getYtdlpTranscript } from './main.js';
import { loadEnvFile, env, stdin, stdout } from 'node:process';
import fs from 'node:fs';

const rl = readline.createInterface({ input: stdin, output: stdout });

// Regex to find video ID in a YouTube URL, demo: https://regex101.com/r/0Plpyd/1
const youtubeRegex = /^.*(youtu\.be\/|embed\/|shorts\/|\?v=|\&v=)(?<videoID>[^#\&\?]*).*/;

// Load environment variables
const envFilePath = path.resolve(os.homedir(), ".scribe-settings");
if (fs.existsSync(envFilePath)) {
    loadEnvFile(envFilePath);
}

/**
 * Get the list of arguments from command line and parse them as an object.
 * @returns {object}
 */
function getArgs() {
    const array = process.argv;
    const result = {};
    for (let i = 0; i < array.length; i++) {
        const currentItem = array[i];
        if (currentItem.startsWith('-')) {
            // Remove all leading dashes
            const cleanKey = currentItem.replace(/^-+/, '');
            // Get the value and store it
            const nextValue = array[i + 1];
            result[cleanKey] = nextValue;
        } else if (currentItem.startsWith('http')) {
            result['url'] = currentItem;
        }
    }
    return result;
}

/**
 * Prompt the user for text input using the active readline interface.
 * @param {String} query The question to display in the CLI.
 * @returns {String} The response, with any surrounding quotation marks ('' and "") removed.
 */
async function askUser(query) {
    const response = await rl.question(query + " ");
    return response.replace(/^(['"])(.*)\1$/, '$2').trim();
}

/**
 * Show help information in the console.
 */
function showHelp() {
    const helpMessage = `Usage: scribe "https://youtu.be/gzF7aHxk4Y4" [options...]

OPTIONS:
-engine "serpapi"          Engine to fetch video information and transcript. Must be
                           one of these: ${supportedEngines.join(", ")}.
-o "/path/to/book.epub"    Path for the exported file.
-format epub               The exported file format. Must be one of these formats:
                           ${outputFormats.join(", ")}.
-lang "en-us"              The requested language for the video transcript. The video
                           may only be available in its original language.
-login                     Log in with SerpApi and save API key to ~/.scribe-settings

More information about Scribe:
https://github.com/serpapi/scribe
`;
    console.log(helpMessage);
}

/**
 * Prompts the user for an API key, and saves it to the settings file.
 * @param {string} envPath Full path to settings/env file
 * @returns New API key
 */
async function saveApiKey(pathToFile) {
    const apiKey = await askUser("Paste your API key from the https://serpapi.com/manage-api-key page:");
    fs.writeFileSync(pathToFile, `SERPAPI_KEY=${apiKey}\nINFO=DO NOT SHARE THIS FILE!`);
    console.log(`Saved API key to ${pathToFile}`);
    return apiKey;
}

async function main() {
    const args = getArgs();
    let settings = {};
    // Show help message if requested or missing parameters
    if (!args.hasOwnProperty("url") || args.hasOwnProperty("help")) {
        showHelp();
        return;
    }
    // Check that Pandoc is installed
    const pandocInstalled = checkCmdExists("pandoc");
    if (!pandocInstalled) {
        console.log("Pandoc is required but is not installed. Get it from here: https://pandoc.org/installing.html\n");
        process.exit(1);
    }
    // Pick the engine for video data and transcription
    if (!args.hasOwnProperty("engine")) {
        console.log("No engine specified, defaulting to SerpApi.");
        settings.engine = "serpapi";
    } else if (supportedEngines.includes(args.engine)) {
        settings.engine = args.engine;
    } else {
        console.log(`Invalid engine, try again with one of these options: ${supportedEngines.join(', ')}`);
        process.exit(1);
    }
    // Check that selected engine is available and working
    if (settings.engine === "serpapi") {
        // Get SerpApi API key
        if (args.hasOwnProperty("login")) {
            settings.serpApiKey = await saveApiKey(envFilePath);
        } else if (env.SERPAPI_KEY) {
            settings.serpApiKey = env.SERPAPI_KEY;
        } else {
            settings.serpApiKey = await saveApiKey(envFilePath);
        }
        // Check account works
        let accountData;
        try {
            accountData = await getAccountInfo(settings.serpApiKey);
        } catch (e) {
            console.log("Error logging into SerpApi:", e.message);
            process.exit(1);
        }
        console.log(`Logged in with SerpApi account: ${accountData["account_email"] || "(unknown email)"}`);
        if (accountData?.total_searches_left !== undefined && accountData.total_searches_left < 2) {
            console.log('Not enough SerpApi searches remaining! Check your account here: https://serpapi.com/dashboard');
            process.exit(1);
        }
    } else if (settings.engine === "ytdlp") {
        const ytdlpInstalled = checkCmdExists("yt-dlp");
        if (!ytdlpInstalled) {
            console.log("yt-dlp is not installed. Get it from here: https://github.com/yt-dlp/yt-dlp#installation\n");
            process.exit(1);
        }
    }
    // Set default output directory, with override if specified
    settings.currentDir = path.resolve(process.cwd());
    if (args.hasOwnProperty("o")) {
        const customPath = path.resolve(process.cwd(), args.o);
        const customDir = path.dirname(customPath);
        if (fs.existsSync(customDir)) {
            settings.outputPath = customPath;
        } else {
            console.log(`Path does not exist: ${customDir}`);
            process.exit(1);
        }
    }
    // Check that valid URL is provided
    try {
        settings.videoId = youtubeRegex.exec(args.url)['groups']['videoID'];
        console.log(`Found video ID: ${settings.videoId}`);
    } catch (e) {
        console.log(`Could not extract video ID from URL: ${args.url}`);
        process.exit(1);
    }
    // Set the output format
    if (!args.hasOwnProperty("format")) {
        console.log("No output format specified, defaulting to ePub.");
        settings.outputFormat = "epub";
    } else if (outputFormats.includes(args.format)) {
        settings.outputFormat = args.format;
    } else {
        console.log(`Invalid format, try again with one of these options: ${outputFormats.join(', ')}`);
        process.exit(1);
    }
    // Set the requested language
    if (!args.hasOwnProperty("lang")) {
        console.log("No language specified, defaulting to US English (en-us).");
        settings.videoLang = "en-us";
    } else if (serpLangs.some(lang => lang.language_code.toLowerCase() === args.lang.toLowerCase())) {
        settings.videoLang = args.lang;
    } else {
        console.log(`Invalid language, try again with one of these options: ${serpLangs.map(lang => lang.language_code).join(', ')}`);
        process.exit(1);
    }
    // Get video information
    let videoInfo, bookText;
    console.log("Fetching video information...");
    if (settings.engine === "serpapi") {
        videoInfo = await getSerpVideoInfo(settings.videoId, settings.serpApiKey, settings.videoLang);
    } else if (settings.engine === "ytdlp") {
        videoInfo = getYtdlpVideoInfo(settings.videoId);
    }
    settings = { ...settings, ...videoInfo };
    // Get video transcript
    console.log('Fetching transcript...');
    // Allow yt-dlp engine to be tested before transcription support is finished
    if (settings.engine === "serpapi") {
        bookText = await getSerpTranscript(settings);
    } else if (settings.engine === "ytdlp") {
        bookText = await getYtdlpTranscript(settings);
    }
    // Write file
    let savedFilePath = saveFile(settings, bookText);
    console.log(`Saved file: ${savedFilePath}`);
}

// Listen for termination signals
const gracefulShutdown = function () {
    rl.close();
    process.exit(0);
};

process.on('SIGINT', gracefulShutdown);
process.on('SIGTERM', gracefulShutdown);

// Start main process
await main();
gracefulShutdown();