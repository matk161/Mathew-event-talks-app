// BigQuery Release Notes - Frontend Controller

// Application State
let state = {
    releases: [],
    filteredReleases: [],
    activeFilter: 'ALL',
    searchQuery: '',
    selectedRelease: null,
    activePreset: 'formal', // formal, casual, short
    lastFetched: null
};

// DOM Elements
const elements = {
    refreshBtn: document.getElementById('refresh-btn'),
    exportCsvBtn: document.getElementById('export-csv-btn'),
    lastFetchedTime: document.getElementById('last-fetched-time'),
    feedContainer: document.getElementById('feed-container'),
    loadingContainer: document.getElementById('loading-container'),
    errorContainer: document.getElementById('error-container'),
    errorText: document.getElementById('error-text'),
    errorRetryBtn: document.getElementById('error-retry-btn'),
    emptyState: document.getElementById('empty-state'),
    searchInput: document.getElementById('search-input'),
    filterTabs: document.querySelectorAll('.filter-tab'),
    statCards: document.querySelectorAll('.stat-card'),
    
    // Stats elements
    statTotal: document.getElementById('stat-total'),
    statFeatures: document.getElementById('stat-features'),
    statAnnouncements: document.getElementById('stat-announcements'),
    statIssues: document.getElementById('stat-issues'),
    
    // Modal elements
    tweetModal: document.getElementById('tweet-modal'),
    closeModalBtn: document.getElementById('close-modal-btn'),
    tweetSourceBadge: document.getElementById('tweet-source-badge'),
    tweetSourceDate: document.getElementById('tweet-source-date'),
    tweetSourceContent: document.getElementById('tweet-source-content'),
    tweetSourceLink: document.getElementById('tweet-source-link'),
    tweetTextarea: document.getElementById('tweet-textarea'),
    presetFormalBtn: document.getElementById('preset-formal'),
    presetCasualBtn: document.getElementById('preset-casual'),
    presetShortBtn: document.getElementById('preset-short'),
    charProgress: document.getElementById('char-progress'),
    charCountText: document.getElementById('char-count-text'),
    copyTweetBtn: document.getElementById('copy-tweet-btn'),
    copyBtnText: document.getElementById('copy-btn-text'),
    publishTweetBtn: document.getElementById('publish-tweet-btn'),
    toastContainer: document.getElementById('toast-container')
};

// Initialize Application
document.addEventListener('DOMContentLoaded', () => {
    setupEventListeners();
    fetchReleases();
});

// Event Listeners Configuration
function setupEventListeners() {
    // Refresh feed
    elements.refreshBtn.addEventListener('click', () => fetchReleases(true));
    elements.exportCsvBtn.addEventListener('click', exportReleasesToCSV);
    elements.errorRetryBtn.addEventListener('click', () => fetchReleases(true));
    
    // Search filter
    elements.searchInput.addEventListener('input', (e) => {
        state.searchQuery = e.target.value.toLowerCase().trim();
        applyFiltersAndSearch();
    });
    
    // Category tabs
    elements.filterTabs.forEach(tab => {
        tab.addEventListener('click', () => {
            elements.filterTabs.forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
            state.activeFilter = tab.getAttribute('data-filter');
            applyFiltersAndSearch();
        });
    });

    // Stat cards filtering shortcut
    elements.statCards.forEach(card => {
        card.addEventListener('click', () => {
            const filterType = card.getAttribute('data-filter-type');
            if (filterType) {
                // Find matching filter tab and click it
                const tab = Array.from(elements.filterTabs).find(t => t.getAttribute('data-filter') === filterType);
                if (tab) tab.click();
            }
        });
    });
    
    // Modal management
    elements.closeModalBtn.addEventListener('click', closeModal);
    elements.tweetModal.addEventListener('click', (e) => {
        if (e.target === elements.tweetModal) closeModal();
    });
    
    // Preset composition buttons
    elements.presetFormalBtn.addEventListener('click', () => selectPreset('formal'));
    elements.presetCasualBtn.addEventListener('click', () => selectPreset('casual'));
    elements.presetShortBtn.addEventListener('click', () => selectPreset('short'));
    
    // Textarea input monitoring
    elements.tweetTextarea.addEventListener('input', handleTweetTextareaChange);
    
    // Share/Copy actions
    elements.copyTweetBtn.addEventListener('click', copyTweetToClipboard);
    elements.publishTweetBtn.addEventListener('click', publishTweet);
}

// Fetch releases API
async function fetchReleases(forceRefresh = false) {
    showLoading();
    setRefreshingSpinner(true);
    
    try {
        const url = `/api/releases${forceRefresh ? '?refresh=true' : ''}`;
        const response = await fetch(url);
        const result = await response.json();
        
        if (!response.ok || !result.success) {
            throw new Error(result.error || 'Server error occurred');
        }
        
        state.releases = result.data || [];
        state.lastFetched = result.last_fetched;
        
        // Calculate Statistics
        updateStats();
        
        // Render feed
        applyFiltersAndSearch();
        updateLastFetchedDisplay();
        
        hideError();
    } catch (error) {
        console.error('Error loading releases:', error);
        showError(error.message);
    } finally {
        hideLoading();
        setRefreshingSpinner(false);
    }
}

// Stats Calculation
function updateStats() {
    const total = state.releases.length;
    const features = state.releases.filter(r => r.type.toLowerCase() === 'feature').length;
    const announcements = state.releases.filter(r => r.type.toLowerCase() === 'announcement').length;
    const issues = state.releases.filter(r => r.type.toLowerCase() === 'issue').length;
    
    elements.statTotal.textContent = total;
    elements.statFeatures.textContent = features;
    elements.statAnnouncements.textContent = announcements;
    elements.statIssues.textContent = issues;
}

// Feed Filtering and Search Engine
function applyFiltersAndSearch() {
    state.filteredReleases = state.releases.filter(release => {
        // Filter match
        const matchesFilter = state.activeFilter === 'ALL' || 
                             release.type.toLowerCase() === state.activeFilter.toLowerCase();
        
        // Search match
        const matchesSearch = !state.searchQuery || 
                             release.text.toLowerCase().includes(state.searchQuery) ||
                             release.type.toLowerCase().includes(state.searchQuery) ||
                             release.date.toLowerCase().includes(state.searchQuery);
                             
        return matchesFilter && matchesSearch;
    });
    
    renderFeed();
}

// Render release notes feed cards
function renderFeed() {
    elements.feedContainer.innerHTML = '';
    
    if (state.filteredReleases.length === 0) {
        elements.emptyState.classList.remove('hidden');
        return;
    }
    
    elements.emptyState.classList.add('hidden');
    
    state.filteredReleases.forEach((release, index) => {
        const card = document.createElement('article');
        card.className = 'release-card';
        card.style.animationDelay = `${index * 0.04}s`; // Staggered entrance
        
        const typeClass = `badge-${release.type.toLowerCase()}`;
        
        card.innerHTML = `
            <div class="card-header">
                <span class="badge ${typeClass}">${escapeHtml(release.type)}</span>
                <div class="date-container">
                    <svg class="date-icon" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"/>
                    </svg>
                    <span>${escapeHtml(release.date)}</span>
                </div>
            </div>
            
            <div class="card-body">
                ${release.html}
            </div>
            
            <div class="card-footer">
                <a href="${release.link}" target="_blank" rel="noopener noreferrer" class="card-link">
                    <span>Docs Release</span>
                    <svg class="icon-sm" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"/>
                    </svg>
                </a>
                
                <div class="action-btn-group">
                    <button class="btn btn-secondary btn-sm copy-card-btn" data-id="${release.id}" title="Copy Note to Clipboard">
                        <svg class="icon" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" style="width: 14px; height: 14px;">
                            <path stroke-linecap="round" stroke-linejoin="round" d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2v-1M8 5a2 2 0 002 2h2a2 2 0 002-2M8 5a2 2 0 012-2h2a2 2 0 012 2m0 0h2a2 2 0 012 2v3m2 4H10m0 0l3-3m-3 3l3 3"/>
                        </svg>
                        <span>Copy</span>
                    </button>
                    <button class="btn btn-secondary btn-sm compose-tweet-btn" data-id="${release.id}" title="Compose Tweet">
                        <svg viewBox="0 0 24 24" class="icon" fill="currentColor" style="width: 14px; height: 14px;">
                            <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
                        </svg>
                        <span>Tweet</span>
                    </button>
                </div>
            </div>
        `;
        
        elements.feedContainer.appendChild(card);
    });
    
    // Re-attach listeners to copy buttons
    document.querySelectorAll('.copy-card-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const releaseId = btn.getAttribute('data-id');
            const release = state.releases.find(r => r.id === releaseId);
            if (release) copyReleaseToClipboard(release, btn);
        });
    });
    
    // Re-attach listeners to tweet drafting buttons
    document.querySelectorAll('.compose-tweet-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const releaseId = btn.getAttribute('data-id');
            const release = state.releases.find(r => r.id === releaseId);
            if (release) openTweetModal(release);
        });
    });
}

// Tweet Composer Modal Management
function openTweetModal(release) {
    state.selectedRelease = release;
    
    // Fill source detail card
    elements.tweetSourceBadge.textContent = release.type;
    elements.tweetSourceBadge.className = `badge badge-${release.type.toLowerCase()}`;
    elements.tweetSourceDate.textContent = release.date;
    elements.tweetSourceContent.innerHTML = release.html;
    elements.tweetSourceLink.href = release.link;
    
    // Generate initial tweet draft based on active preset
    selectPreset(state.activePreset);
    
    // Display modal
    elements.tweetModal.classList.remove('hidden');
    document.body.style.overflow = 'hidden'; // Lock background scrolling
}

function closeModal() {
    elements.tweetModal.classList.add('hidden');
    document.body.style.overflow = ''; // Restore scrolling
    state.selectedRelease = null;
}

// Selecting Tweet Tone Preset
function selectPreset(preset) {
    state.activePreset = preset;
    
    // Toggle active tabs
    elements.presetFormalBtn.classList.toggle('active', preset === 'formal');
    elements.presetCasualBtn.classList.toggle('active', preset === 'casual');
    elements.presetShortBtn.classList.toggle('active', preset === 'short');
    
    if (!state.selectedRelease) return;
    
    const tweetText = generateTweetDraft(state.selectedRelease, preset);
    elements.tweetTextarea.value = tweetText;
    updateCharacterCount(tweetText);
}

// Tweet generator algorithm
function generateTweetDraft(release, preset) {
    const date = release.date;
    const type = release.type.toUpperCase();
    const sourceLink = release.link;
    
    // Base templates
    let text = "";
    
    // Compute max length of release snippet:
    // 280 (Twitter limit) - Link space (23 chars) - Overhead (badging, dates, emojis, spaces)
    // We target a text length of around 160-200 chars.
    let cleanText = release.text;
    
    // Trim extra spaces and format inline code back to simple form if needed
    cleanText = cleanText.replace(/`([^`]+)`/g, '$1');

    if (preset === 'formal') {
        text = `Google Cloud BigQuery Update (${date})\nCategory: ${type}\n\n`;
        const budget = 280 - text.length - 25 - 24; // 25 is URL + spacing, 24 is hashtags
        
        let snippet = cleanText;
        if (snippet.length > budget) {
            snippet = snippet.substring(0, budget - 3) + "...";
        }
        text += `${snippet}\n\nDetails: ${sourceLink}\n#BigQuery #GoogleCloud`;
    } 
    else if (preset === 'casual') {
        text = `🚀 New #BigQuery update: ${type} (${date})!\n\n`;
        const budget = 280 - text.length - 25 - 13; // 25 URL/spacing, 13 hashtag
        
        let snippet = cleanText;
        if (snippet.length > budget) {
            snippet = snippet.substring(0, budget - 3) + "...";
        }
        text += `"${snippet}"\n\nCheck it out here: ${sourceLink}\n#GCP`;
    } 
    else if (preset === 'short') {
        // Fast snapshot style
        text = `BigQuery ${type} (${date}): `;
        const budget = 280 - text.length - 25 - 11; // 25 URL/spacing, 11 hashtag
        
        let snippet = cleanText;
        if (snippet.length > budget) {
            snippet = snippet.substring(0, budget - 3) + "...";
        }
        text += `${snippet} ${sourceLink} #BigQuery`;
    }
    
    return text;
}

// Tweet input tracking & validation
function handleTweetTextareaChange(e) {
    updateCharacterCount(e.target.value);
}

// Calculate Twitter-compliant Character Limit
// Core feature: Twitter treats URLs as 23 characters using the t.co wrapper.
function calculateTwitterCharacters(text) {
    const urlRegex = /https?:\/\/[^\s]+/g;
    let length = text.length;
    const urls = text.match(urlRegex) || [];
    
    urls.forEach(url => {
        length = length - url.length + 23;
    });
    
    return length;
}

function updateCharacterCount(text) {
    const charCount = calculateTwitterCharacters(text);
    const remaining = 280 - charCount;
    
    // Update Text indicator
    elements.charCountText.textContent = remaining;
    
    // Update visual warning colors
    if (remaining < 0) {
        elements.charCountText.className = 'danger';
        elements.charProgress.className.baseVal = 'circle-val danger';
        elements.publishTweetBtn.disabled = true;
    } else if (remaining <= 40) {
        elements.charCountText.className = 'warning';
        elements.charProgress.className.baseVal = 'circle-val warning';
        elements.publishTweetBtn.disabled = false;
    } else {
        elements.charCountText.className = '';
        elements.charProgress.className.baseVal = 'circle-val';
        elements.publishTweetBtn.disabled = charCount === 0;
    }
    
    // Update SVG Circle chart progress
    const pct = Math.min(100, (charCount / 280) * 100);
    const strokeDash = `${pct}, 100`;
    elements.charProgress.setAttribute('stroke-dasharray', strokeDash);
}

// Actions inside Modal
async function copyTweetToClipboard() {
    const text = elements.tweetTextarea.value;
    if (!text) return;
    
    try {
        await navigator.clipboard.writeText(text);
        
        // Visual Success Feedback
        elements.copyBtnText.textContent = 'Copied!';
        elements.copyTweetBtn.classList.remove('btn-secondary');
        elements.copyTweetBtn.classList.add('btn-primary');
        
        showToast('Success', 'Tweet text copied to clipboard!');
        
        setTimeout(() => {
            elements.copyBtnText.textContent = 'Copy';
            elements.copyTweetBtn.classList.remove('btn-primary');
            elements.copyTweetBtn.classList.add('btn-secondary');
        }, 2000);
    } catch (err) {
        console.error('Failed to copy text: ', err);
        showToast('Error', 'Failed to copy to clipboard.');
    }
}

function publishTweet() {
    const text = elements.tweetTextarea.value;
    if (!text) return;
    
    const twitterUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}`;
    window.open(twitterUrl, '_blank', 'width=550,height=420');
    showToast('Info', 'Opening X / Twitter Web Composer...');
}

// Toast notification trigger
function showToast(type, message) {
    const toast = document.createElement('div');
    toast.className = 'toast';
    
    // Check type
    if (type === 'Success') {
        toast.innerHTML = `
            <svg class="toast-success-icon" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/>
            </svg>
            <span>${escapeHtml(message)}</span>
        `;
    } else {
        toast.innerHTML = `
            <svg class="toast-success-icon" style="color:#0ea5e9" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/>
            </svg>
            <span>${escapeHtml(message)}</span>
        `;
    }
    
    elements.toastContainer.appendChild(toast);
    
    // Remove toast element from DOM after animation completes (3s total)
    setTimeout(() => {
        toast.remove();
    }, 3000);
}

// Helper display states
function showLoading() {
    elements.loadingContainer.classList.remove('hidden');
    elements.feedContainer.classList.add('hidden');
}

function hideLoading() {
    elements.loadingContainer.classList.add('hidden');
    elements.feedContainer.classList.remove('hidden');
}

function showError(msg) {
    elements.errorText.textContent = msg;
    elements.errorContainer.classList.remove('hidden');
}

function hideError() {
    elements.errorContainer.classList.add('hidden');
}

function setRefreshingSpinner(isRefreshing) {
    const spinner = elements.refreshBtn.querySelector('.spinner-icon');
    if (isRefreshing) {
        spinner.classList.add('spinning');
        elements.refreshBtn.disabled = true;
    } else {
        spinner.classList.remove('spinning');
        elements.refreshBtn.disabled = false;
    }
}

function updateLastFetchedDisplay() {
    if (!state.lastFetched) {
        elements.lastFetchedTime.textContent = 'Not synced';
        return;
    }
    
    const fetchDate = new Date(state.lastFetched);
    const hours = fetchDate.getHours();
    const minutes = fetchDate.getMinutes().toString().padStart(2, '0');
    const ampm = hours >= 12 ? 'PM' : 'AM';
    const formattedHour = hours % 12 || 12;
    
    elements.lastFetchedTime.textContent = `Synced: ${formattedHour}:${minutes} ${ampm}`;
}

// Helper utilities
function escapeHtml(unsafe) {
    return unsafe
         .replace(/&/g, "&amp;")
         .replace(/</g, "&lt;")
         .replace(/>/g, "&gt;")
         .replace(/"/g, "&quot;")
         .replace(/'/g, "&#039;");
}

// Copy Release details to clipboard
async function copyReleaseToClipboard(release, btn) {
    const formattedText = `BigQuery Release Note - ${release.date} (${release.type.toUpperCase()})\n\n${release.text}\n\nLink: ${release.link}`;
    try {
        await navigator.clipboard.writeText(formattedText);
        
        // Show success feedback on button
        const btnText = btn.querySelector('span');
        const originalText = btnText.textContent;
        btnText.textContent = 'Copied!';
        btn.classList.remove('btn-secondary');
        btn.classList.add('btn-primary');
        
        showToast('Success', 'Release note details copied to clipboard!');
        
        setTimeout(() => {
            btnText.textContent = originalText;
            btn.classList.remove('btn-primary');
            btn.classList.add('btn-secondary');
        }, 2000);
    } catch (err) {
        console.error('Failed to copy text: ', err);
        showToast('Error', 'Failed to copy to clipboard.');
    }
}

// Export currently loaded/filtered releases to CSV
function exportReleasesToCSV() {
    if (state.filteredReleases.length === 0) {
        showToast('Error', 'No releases available to export.');
        return;
    }
    
    // Header columns
    const headers = ['ID', 'Date', 'Category', 'URL', 'Content (Text)'];
    
    // Map releases into rows
    const rows = state.filteredReleases.map(release => [
        release.id,
        release.date,
        release.type,
        release.link,
        release.text
    ]);
    
    // Helper to escape values for CSV
    const escapeCsvValue = (val) => {
        if (val === null || val === undefined) return '';
        let formatted = val.toString().replace(/"/g, '""'); // Escape double quotes
        if (formatted.includes(',') || formatted.includes('\n') || formatted.includes('"')) {
            formatted = `"${formatted}"`;
        }
        return formatted;
    };
    
    // Combine headers and rows
    const csvContent = [
        headers.map(escapeCsvValue).join(','),
        ...rows.map(row => row.map(escapeCsvValue).join(','))
    ].join('\r\n');
    
    // Create blob and trigger download
    try {
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        
        // Use active filter/search in file name
        const filterName = state.activeFilter.toLowerCase();
        const searchName = state.searchQuery ? `_${state.searchQuery.replace(/[^a-z0-9]/g, '_')}` : '';
        const fileName = `bigquery_releases_${filterName}${searchName}.csv`;
        
        link.setAttribute('href', url);
        link.setAttribute('download', fileName);
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        
        showToast('Success', `Exported ${state.filteredReleases.length} releases to CSV!`);
    } catch (error) {
        console.error('CSV export failed: ', error);
        showToast('Error', 'Failed to export CSV file.');
    }
}
