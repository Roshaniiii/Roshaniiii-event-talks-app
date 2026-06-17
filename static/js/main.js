document.addEventListener('DOMContentLoaded', () => {
    // DOM Elements
    const feedRoot = document.getElementById('feed-root');
    const initialLoading = document.getElementById('initial-loading');
    const errorContainer = document.getElementById('error-container');
    const errorMessageText = document.getElementById('error-message-text');
    const emptyContainer = document.getElementById('empty-container');
    const notesListSection = document.getElementById('notes-list-section');
    
    const btnRefresh = document.getElementById('btn-refresh');
    const btnExport = document.getElementById('btn-export');
    const spinnerIcon = document.getElementById('spinner-icon');
    const syncStatus = document.getElementById('sync-status');
    const statusLabel = document.getElementById('status-label');
    const statusDot = syncStatus.querySelector('.status-dot');
    
    const searchInput = document.getElementById('search-input');
    const clearSearchBtn = document.getElementById('clear-search-btn');
    const categoryFilters = document.getElementById('category-filters');
    const filtersSummary = document.getElementById('filters-summary-container');
    const summaryTextEl = document.getElementById('summary-text-el');
    const resetAllFiltersBtn = document.getElementById('reset-all-filters');
    const btnResetEmpty = document.getElementById('btn-reset-empty');
    const btnRetry = document.getElementById('btn-retry');
    
    // Tweet Modal Elements
    const tweetModal = document.getElementById('tweet-modal');
    const btnCloseModal = document.getElementById('btn-close-modal');
    const btnCancelTweet = document.getElementById('btn-cancel-tweet');
    const btnSubmitTweet = document.getElementById('btn-submit-tweet');
    const tweetTextarea = document.getElementById('tweet-textarea');
    const charCounterEl = document.getElementById('char-counter-el');

    // App State
    let allNotes = [];
    let activeCategory = 'all';
    let searchQuery = '';
    let isFetching = false;

    // Initialize
    fetchReleaseNotes();

    // Event Listeners
    btnRefresh.addEventListener('click', () => {
        if (!isFetching) fetchReleaseNotes();
    });

    btnExport.addEventListener('click', () => {
        exportToCSV();
    });

    btnRetry.addEventListener('click', () => {
        fetchReleaseNotes();
    });

    // Search input
    searchInput.addEventListener('input', (e) => {
        searchQuery = e.target.value.trim();
        if (searchQuery.length > 0) {
            clearSearchBtn.style.display = 'flex';
        } else {
            clearSearchBtn.style.display = 'none';
        }
        filterAndRender();
    });

    clearSearchBtn.addEventListener('click', () => {
        searchInput.value = '';
        searchQuery = '';
        clearSearchBtn.style.display = 'none';
        searchInput.focus();
        filterAndRender();
    });

    // Reset controls
    resetAllFiltersBtn.addEventListener('click', resetAllFilters);
    btnResetEmpty.addEventListener('click', resetAllFilters);

    // Category filter pills
    categoryFilters.querySelectorAll('.filter-tag').forEach(tag => {
        tag.addEventListener('click', () => {
            categoryFilters.querySelector('.filter-tag.active').classList.remove('active');
            tag.classList.add('active');
            activeCategory = tag.getAttribute('data-category');
            filterAndRender();
        });
    });

    // Modal Events
    btnCloseModal.addEventListener('click', closeTweetModal);
    btnCancelTweet.addEventListener('click', closeTweetModal);
    tweetModal.addEventListener('click', (e) => {
        if (e.target === tweetModal) closeTweetModal();
    });

    tweetTextarea.addEventListener('input', () => {
        updateCharCount();
    });

    // Fetch notes from Flask backend
    async function fetchReleaseNotes() {
        setLoadingState(true);
        try {
            const response = await fetch('/api/notes');
            if (!response.ok) {
                throw new Error(`Server returned status ${response.status}`);
            }
            const data = await response.json();
            
            if (data.status === 'success') {
                allNotes = data.notes;
                
                // Update Feed metadata if available
                if (data.title) {
                    document.getElementById('main-title').innerHTML = `BigQuery <span class="gradient-text">Release Notes</span>`;
                }
                
                setLoadingState(false);
                setSyncStatus('success');
                filterAndRender();
            } else {
                throw new Error(data.message || 'Unknown error occurred');
            }
        } catch (error) {
            console.error('Error fetching release notes:', error);
            setLoadingState(false);
            setSyncStatus('error');
            errorMessageText.textContent = error.message || 'Please check your connection and try again.';
            
            if (allNotes.length === 0) {
                // Only show big error page if we don't have any cached notes
                errorContainer.style.display = 'flex';
                feedRoot.style.display = 'none';
                emptyContainer.style.display = 'none';
            } else {
                // If we already have notes, show a subtle alert instead of breaking the page
                alert(`Failed to refresh feed: ${error.message}`);
            }
        }
    }

    // Set Loading UI State
    function setLoadingState(loading) {
        isFetching = loading;
        if (loading) {
            btnRefresh.disabled = true;
            spinnerIcon.classList.add('spinning');
            
            if (allNotes.length === 0) {
                initialLoading.style.display = 'flex';
                feedRoot.style.display = 'none';
                errorContainer.style.display = 'none';
                emptyContainer.style.display = 'none';
            }
        } else {
            btnRefresh.disabled = false;
            spinnerIcon.classList.remove('spinning');
            initialLoading.style.display = 'none';
        }
    }

    // Update synchronization status badge
    function setSyncStatus(status) {
        if (status === 'success') {
            statusDot.className = 'status-dot green';
            statusLabel.textContent = 'Synchronized';
        } else if (status === 'error') {
            statusDot.className = 'status-dot orange';
            statusLabel.textContent = 'Sync Failed';
        } else {
            statusDot.className = 'status-dot orange';
            statusLabel.textContent = 'Updating...';
        }
    }

    // Reset all filter controls
    function resetAllFilters() {
        searchInput.value = '';
        searchQuery = '';
        clearSearchBtn.style.display = 'none';
        
        categoryFilters.querySelector('.filter-tag.active').classList.remove('active');
        document.getElementById('filter-all').classList.add('active');
        activeCategory = 'all';
        
        filterAndRender();
    }

    // Core filtering and rendering logic
    function filterAndRender() {
        if (allNotes.length === 0) return;

        const filteredDays = [];
        let totalItemsCount = 0;

        allNotes.forEach(day => {
            const filteredItems = day.items.filter(item => {
                // 1. Filter by category
                const categoryMatch = (activeCategory === 'all' || item.type === activeCategory);
                
                // 2. Filter by search query
                let searchMatch = true;
                if (searchQuery.length > 0) {
                    const q = searchQuery.toLowerCase();
                    const textContentMatch = item.text_content.toLowerCase().includes(q);
                    const typeMatch = item.type.toLowerCase().includes(q);
                    const dateMatch = day.title.toLowerCase().includes(q);
                    searchMatch = textContentMatch || typeMatch || dateMatch;
                }
                
                return categoryMatch && searchMatch;
            });

            if (filteredItems.length > 0) {
                filteredDays.push({
                    ...day,
                    items: filteredItems
                });
                totalItemsCount += filteredItems.length;
            }
        });

        // Toggle active filters summary bar
        if (activeCategory !== 'all' || searchQuery.length > 0) {
            filtersSummary.style.display = 'flex';
            let filterDesc = `Showing ${totalItemsCount} update${totalItemsCount === 1 ? '' : 's'}`;
            if (activeCategory !== 'all') {
                filterDesc += ` in category "${activeCategory}"`;
            }
            if (searchQuery.length > 0) {
                filterDesc += ` matching "${searchQuery}"`;
            }
            summaryTextEl.textContent = filterDesc;
        } else {
            filtersSummary.style.display = 'none';
        }

        // Toggle app views based on results
        if (totalItemsCount === 0) {
            feedRoot.style.display = 'none';
            errorContainer.style.display = 'none';
            emptyContainer.style.display = 'flex';
        } else {
            emptyContainer.style.display = 'none';
            errorContainer.style.display = 'none';
            feedRoot.style.display = 'flex';
            renderFeed(filteredDays);
        }
    }

    // Render filtered days & items to HTML
    function renderFeed(days) {
        feedRoot.innerHTML = '';
        
        days.forEach(day => {
            const dateGroup = document.createElement('div');
            dateGroup.className = 'date-group';
            
            // Date Header
            const dateDivider = document.createElement('div');
            dateDivider.className = 'date-divider';
            
            const dateText = document.createElement('span');
            dateText.className = 'date-text';
            dateText.innerHTML = `<i class="fa-regular fa-calendar-days"></i> ${day.title}`;
            
            const dateLine = document.createElement('div');
            dateLine.className = 'date-line';
            
            dateDivider.appendChild(dateText);
            dateDivider.appendChild(dateLine);
            dateGroup.appendChild(dateDivider);

            // Cards for items
            day.items.forEach(item => {
                const card = document.createElement('article');
                // Set class based on category
                const cardClass = getCardClassForType(item.type);
                card.className = `update-card ${cardClass}`;
                
                // Card header with badge & date/time
                const cardHeader = document.createElement('div');
                cardHeader.className = 'card-header';
                
                const cardMeta = document.createElement('div');
                cardMeta.className = 'card-meta';
                
                const badge = document.createElement('span');
                badge.className = `badge badge-${item.type.toLowerCase()}`;
                badge.textContent = item.type;
                
                cardMeta.appendChild(badge);
                cardHeader.appendChild(cardMeta);
                
                // Add permanent link to day's release notes if available
                if (day.link) {
                    const timeLink = document.createElement('a');
                    timeLink.className = 'card-time';
                    timeLink.href = day.link;
                    timeLink.target = '_blank';
                    timeLink.rel = 'noopener noreferrer';
                    timeLink.innerHTML = `<i class="fa-solid fa-arrow-up-right-from-square"></i> Docs`;
                    timeLink.title = "View in official Google Cloud docs";
                    cardHeader.appendChild(timeLink);
                }

                // Card body content
                const cardBody = document.createElement('div');
                cardBody.className = 'card-body';
                cardBody.innerHTML = item.html_content;

                // Card actions (Tweet & Copy Buttons)
                const cardActions = document.createElement('div');
                cardActions.className = 'card-actions';
                
                const btnCopy = document.createElement('button');
                btnCopy.className = 'btn-copy';
                btnCopy.innerHTML = `<i class="fa-regular fa-copy"></i> Copy Text`;
                btnCopy.title = "Copy this update description to clipboard";
                
                btnCopy.addEventListener('click', async () => {
                    try {
                        await navigator.clipboard.writeText(item.text_content);
                        btnCopy.innerHTML = `<i class="fa-solid fa-check"></i> Copied!`;
                        btnCopy.style.color = '#10b981';
                        btnCopy.style.borderColor = 'rgba(16, 185, 129, 0.4)';
                        btnCopy.style.background = 'rgba(16, 185, 129, 0.08)';
                        setTimeout(() => {
                            btnCopy.innerHTML = `<i class="fa-regular fa-copy"></i> Copy Text`;
                            btnCopy.style.color = '';
                            btnCopy.style.borderColor = '';
                            btnCopy.style.background = '';
                        }, 1500);
                    } catch (err) {
                        console.error('Failed to copy text: ', err);
                        alert('Failed to copy to clipboard.');
                    }
                });

                const btnTweet = document.createElement('button');
                btnTweet.className = 'btn-tweet';
                btnTweet.innerHTML = `<i class="fa-brands fa-x-twitter"></i> Tweet Update`;
                btnTweet.title = "Share this specific update to X (Twitter)";
                
                btnTweet.addEventListener('click', () => {
                    openTweetModal(day.title, item, day.link);
                });
                
                cardActions.appendChild(btnCopy);
                cardActions.appendChild(btnTweet);
                
                // Assemble Card
                card.appendChild(cardHeader);
                card.appendChild(cardBody);
                card.appendChild(cardActions);
                
                dateGroup.appendChild(card);
            });
            
            feedRoot.appendChild(dateGroup);
        });
    }

    // Helper functions for class styling
    function getCardClassForType(type) {
        switch (type.toLowerCase()) {
            case 'feature': return 'feature-card';
            case 'announcement': return 'announcement-card';
            case 'issue': return 'issue-card';
            case 'changed': return 'changed-card';
            case 'deprecated': return 'deprecated-card';
            default: return '';
        }
    }

    // ==========================================================================
    // TWEET MODAL FUNCTIONS
    // ==========================================================================
    let currentTweetUrl = '';

    function openTweetModal(date, item, docLink) {
        // Build customized default tweet body
        let cleanText = item.text_content;
        
        // Truncate text block to fit in a tweet (leaving room for header, URL, and hashtags)
        // Max tweet: 280 chars. 
        // Formatting outline:
        // [BigQuery (Type)] (Date): (Text)
        // Link: (Doc URL)
        // Hashtags: #BigQuery #GoogleCloud
        
        const header = `[BigQuery ${item.type}] (${date}): `;
        const hashtags = `\n#BigQuery #GoogleCloud`;
        const linkStr = docLink ? `\n\nDocs: ${docLink}` : '';
        
        // Calculate remaining chars for the core message body
        const reservedLen = header.length + linkStr.length + hashtags.length;
        const maxBodyLen = 280 - reservedLen;
        
        if (cleanText.length > maxBodyLen) {
            cleanText = cleanText.substring(0, maxBodyLen - 3) + '...';
        }
        
        const tweetText = `${header}${cleanText}${linkStr}${hashtags}`;
        
        tweetTextarea.value = tweetText;
        updateCharCount();
        
        tweetModal.style.display = 'flex';
        tweetTextarea.focus();
        // Place cursor at the end of the text
        tweetTextarea.setSelectionRange(tweetTextarea.value.length, tweetTextarea.value.length);
        
        // Setup submit callback
        btnSubmitTweet.onclick = () => {
            const finalTweet = tweetTextarea.value.trim();
            if (finalTweet.length > 0) {
                // Open Twitter intent
                const twitterIntent = `https://twitter.com/intent/tweet?text=${encodeURIComponent(finalTweet)}`;
                window.open(twitterIntent, '_blank', 'noopener,noreferrer');
                closeTweetModal();
            }
        };
    }

    function closeTweetModal() {
        tweetModal.style.display = 'none';
        tweetTextarea.value = '';
    }

    function updateCharCount() {
        const textLen = tweetTextarea.value.length;
        const remaining = 280 - textLen;
        charCounterEl.textContent = remaining;
        
        // Style changes depending on character count status
        if (remaining < 0) {
            charCounterEl.className = 'char-counter danger';
            btnSubmitTweet.disabled = true;
        } else if (remaining < 25) {
            charCounterEl.className = 'char-counter warning';
            btnSubmitTweet.disabled = false;
        } else {
            charCounterEl.className = 'char-counter';
            btnSubmitTweet.disabled = false;
        }
    function exportToCSV() {
        if (allNotes.length === 0) {
            alert('No data to export.');
            return;
        }

        const rows = [];
        // Header row
        rows.push(['Date', 'Category', 'Description', 'Link']);

        allNotes.forEach(day => {
            day.items.forEach(item => {
                // Filter check using active state
                const categoryMatch = (activeCategory === 'all' || item.type === activeCategory);
                let searchMatch = true;
                if (searchQuery.length > 0) {
                    const q = searchQuery.toLowerCase();
                    const textContentMatch = item.text_content.toLowerCase().includes(q);
                    const typeMatch = item.type.toLowerCase().includes(q);
                    const dateMatch = day.title.toLowerCase().includes(q);
                    searchMatch = textContentMatch || typeMatch || dateMatch;
                }

                if (categoryMatch && searchMatch) {
                    // Escape CSV fields
                    const dateField = day.title.replace(/"/g, '""');
                    const categoryField = item.type.replace(/"/g, '""');
                    const descField = item.text_content.replace(/"/g, '""');
                    const linkField = day.link.replace(/"/g, '""');

                    rows.push([`"${dateField}"`, `"${categoryField}"`, `"${descField}"`, `"${linkField}"`]);
                }
            });
        });

        if (rows.length <= 1) {
            alert('No matching items to export.');
            return;
        }

        // Combine into CSV string
        const csvContent = rows.map(e => e.join(",")).join("\n");
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        
        const link = document.createElement("a");
        link.setAttribute("href", url);
        
        let filename = 'bigquery_release_notes';
        if (activeCategory !== 'all') {
            filename += `_${activeCategory.toLowerCase()}`;
        }
        if (searchQuery.length > 0) {
            filename += `_filtered`;
        }
        filename += '.csv';
        
        link.setAttribute("download", filename);
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    }
});
