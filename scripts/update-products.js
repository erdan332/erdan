#!/usr/bin/env node
/**
 * Daily update script for AI UI Gallery
 *
 * Usage:
 *   node update-products.js                     -- refresh dates + screenshots
 *   node update-products.js --add               -- also pull from Product Hunt
 *   PRODUCT_HUNT_TOKEN=xxx node update-products.js --add
 */

const fs = require('fs');
const path = require('path');
const https = require('https');

const DATA_FILE = path.join(__dirname, '..', 'data', 'products.json');
const TODAY = new Date().toISOString().split('T')[0];

// ── Helpers ──────────────────────────────────────────────────────────────────

function fetchJson(url, options = {}) {
  return new Promise((resolve, reject) => {
    const req = https.request(url, { ...options, headers: { 'User-Agent': 'AI-UI-Gallery/1.0', ...(options.headers || {}) } }, res => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try { resolve(JSON.parse(data)); }
        catch { reject(new Error(`Failed to parse JSON from ${url}`)); }
      });
    });
    req.on('error', reject);
    if (options.body) req.write(options.body);
    req.end();
  });
}

function postJson(url, body, headers = {}) {
  const bodyStr = JSON.stringify(body);
  return new Promise((resolve, reject) => {
    const urlObj = new URL(url);
    const req = https.request({
      hostname: urlObj.hostname,
      path: urlObj.pathname + urlObj.search,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(bodyStr),
        'User-Agent': 'AI-UI-Gallery/1.0',
        ...headers
      }
    }, res => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try { resolve(JSON.parse(data)); }
        catch { reject(new Error('Failed to parse response')); }
      });
    });
    req.on('error', reject);
    req.write(bodyStr);
    req.end();
  });
}

// ── Product Hunt API ──────────────────────────────────────────────────────────

async function fetchFromProductHunt(token) {
  const query = `{
    posts(first: 20, topic: "artificial-intelligence", order: VOTES) {
      edges {
        node {
          id name tagline
          url
          website
          votesCount
          thumbnail { url }
          topics { edges { node { name slug } } }
        }
      }
    }
  }`;

  try {
    const data = await postJson(
      'https://api.producthunt.com/v2/api/graphql',
      { query },
      { Authorization: `Bearer ${token}` }
    );
    return (data?.data?.posts?.edges || []).map(({ node }) => ({
      name: node.name,
      description: node.tagline,
      url: node.website || node.url,
      screenshot: `https://image.thum.io/get/width/1200/crop/675/noanimate/${node.website || node.url}`,
      logo: node.thumbnail?.url || `https://www.google.com/s2/favicons?domain=${new URL(node.website || node.url).hostname}&sz=64`,
      category: detectCategory(node.topics?.edges?.map(e => e.node.slug) || []),
      trending: node.votesCount > 200,
      isNew: true,
      tags: node.topics?.edges?.slice(0, 4).map(e => e.node.name) || [],
      featured: false,
      dateAdded: TODAY
    }));
  } catch (err) {
    console.warn('Product Hunt API error:', err.message);
    return [];
  }
}

function detectCategory(topics) {
  const t = topics.join(' ').toLowerCase();
  if (t.includes('video') || t.includes('film')) return 'video';
  if (t.includes('music') || t.includes('audio') || t.includes('voice')) return 'audio';
  if (t.includes('image') || t.includes('photo') || t.includes('design') || t.includes('art')) return 'image';
  if (t.includes('code') || t.includes('developer') || t.includes('programming')) return 'code';
  if (t.includes('writing') || t.includes('content') || t.includes('copywriting')) return 'writing';
  if (t.includes('search')) return 'search';
  if (t.includes('productivity') || t.includes('workflow') || t.includes('automation')) return 'productivity';
  return 'chat';
}

// ── Curated additions ─────────────────────────────────────────────────────────
// Add new products here — the script merges them on next run

const CURATED_NEW = [
  // Example:
  // {
  //   name: "New AI Tool",
  //   company: "Company",
  //   category: "chat",
  //   description: "...",
  //   url: "https://example.com",
  //   tags: ["tag1", "tag2"],
  //   trending: false,
  //   isNew: true,
  //   featured: false
  // }
];

// ── Main ──────────────────────────────────────────────────────────────────────

async function main() {
  const addMode = process.argv.includes('--add');

  console.log(`[${TODAY}] AI UI Gallery updater starting...`);

  // Load existing data
  let data = { lastUpdated: TODAY, totalCount: 0, products: [] };
  if (fs.existsSync(DATA_FILE)) {
    data = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
  }

  const existingUrls = new Set(data.products.map(p => p.url));
  const existingNames = new Set(data.products.map(p => p.name.toLowerCase()));
  let newCount = 0;
  let maxId = Math.max(0, ...data.products.map(p => p.id || 0));

  function addProduct(p) {
    if (existingUrls.has(p.url) || existingNames.has(p.name.toLowerCase())) return;
    maxId++;
    data.products.push({
      id: maxId,
      screenshot: `https://image.thum.io/get/width/1200/crop/675/noanimate/${p.url}`,
      logo: `https://www.google.com/s2/favicons?domain=${new URL(p.url).hostname}&sz=64`,
      dateAdded: TODAY,
      ...p,
      id: maxId
    });
    existingUrls.add(p.url);
    existingNames.add(p.name.toLowerCase());
    newCount++;
    console.log(`  + Added: ${p.name}`);
  }

  if (addMode) {
    // Merge curated additions
    for (const p of CURATED_NEW) {
      try { addProduct(p); } catch { /* skip invalid */ }
    }

    // Fetch from Product Hunt if token available
    const token = process.env.PRODUCT_HUNT_TOKEN;
    if (token) {
      console.log('  Fetching from Product Hunt...');
      const phProducts = await fetchFromProductHunt(token);
      for (const p of phProducts) {
        try { addProduct(p); } catch { /* skip */ }
      }
    }
  }

  // Update metadata
  data.lastUpdated = TODAY;
  data.totalCount = data.products.length;

  // Sort: featured first, then by date descending
  data.products.sort((a, b) => {
    if (a.featured && !b.featured) return -1;
    if (!a.featured && b.featured) return 1;
    return new Date(b.dateAdded) - new Date(a.dateAdded);
  });

  // Save
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
  console.log(`[${TODAY}] Done. ${newCount} new products added. Total: ${data.totalCount}`);
}

main().catch(err => {
  console.error('Update failed:', err.message);
  process.exit(1);
});
