# AI Information Toolkit

A premium, universe-themed web dashboard for aggregating the latest news, updates, and research in Artificial Intelligence. 

**Live Demo:** [Insert Vercel Live Link Here](#)

## Features
- **Real-Time Data**: Automatically scrapes and fetches the latest AI updates from top sources via RSS and custom scrapers.
- **Infinite Scrolling**: Procedurally paginates and loads articles as you scroll to the bottom of the feed.
- **Persistent Bookmarks**: Save important articles to your local browser storage and view them later.
- **Cosmic UI**: A stunning, responsive space-themed design featuring an animated CSS orbital solar system loader and starfield background.

## Sources Included
- Google DeepMind Blog
- The Keyword (Google)
- Stanford HAI
- Hard Fork Podcast
- The Neuron Newsletter
- Official Google

## Getting Started

### Prerequisites
Make sure you have [Node.js](https://nodejs.org/) installed on your machine.

### Installation
1. Clone this repository:
   ```bash
   git clone https://github.com/sumankayal247/Ai-information-toolkit.git
   ```
2. Navigate to the project directory:
   ```bash
   cd Ai-information-toolkit
   ```
3. Install the dependencies:
   ```bash
   npm install
   ```

### Running Locally
To run the full stack (Frontend + Backend) locally:

1. Start the backend scraper API (runs on port 3001):
   ```bash
   node server.js
   ```
2. Open a new terminal and start the Vite frontend (runs on port 5173):
   ```bash
   npm run dev
   ```

### Deployment
This project is pre-configured to be deployed on Vercel as a full-stack application using Vercel Serverless Functions (`api/articles.js`).

1. Install Vercel CLI: `npm install -g vercel`
2. Run `vercel` in the root directory to deploy.
