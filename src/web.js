#!/usr/bin/env node

// Web interface/server for Scribe

import express, { json } from "express";
import serveStatic from "serve-static";
import path from 'path';
import fs from 'fs';
import { getArgs, supportedEngines, outputFormats, serpLangs } from "./main.js";

const publicDir = path.resolve(import.meta.dirname, '../public');
const booksDir = path.resolve(import.meta.dirname, '../books');
const args = getArgs();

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

// Set up home page
app.get(['/', '/index.html'], function (req, res) {
    // TODO: Only show engines that are working on initialization, auto-select language from browser's setting
    res.render("index", {
        outputFormats: outputFormats,
        supportedEngines: supportedEngines,
        supportedLangs: serpLangs
    });
});

// Start the HTTP server
const port = (args["port"] || 3500);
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