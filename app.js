/* ── DATA LAYER ──────────────────────────────────────── */
const STORAGE_KEY = 'library_vault_v2';
const GOALS_KEY   = 'library_vault_goals';

const GENRES = [
  'Classic','Fiction','Non-Fiction','Horror','Mystery',
  'Thriller','Sci-Fi','Fantasy','Philosophy','Biography',
  'Self-Help','Indian Literature','Poetry','Romance','History',
  'Science','Travel','Cooking','Art','Other'
];

const STATUSES = ['Unread','Reading','Finished','Wishlist','Borrowed Out'];

const LANGUAGES = [
  'English','Gujarati','Hindi','Marathi','Bengali','Tamil',
  'Telugu','Kannada','Malayalam','Urdu','Sanskrit','French',
  'Spanish','German','Japanese','Other'
];

const STATUS_COLORS = {
  'Unread':      '#8FA3B8',
  'Reading':     '#4A90D9',
  'Finished':    '#5BA85A',
  'Wishlist':    '#D9A340',
  'Borrowed Out':'#C47A5A'
};

function loadBooks() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || []; }
  catch { return []; }
}
function saveBooks(books) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(books));
}
function loadGoals() {
  try { return JSON.parse(localStorage.getItem(GOALS_KEY)) || { year: new Date().getFullYear(), target: 12, notes: '' }; }
  catch { return { year: new Date().getFullYear(), target: 12, notes: '' }; }
}
function saveGoals(g) { localStorage.setItem(GOALS_KEY, JSON.stringify(g)); }

let books = loadBooks();
let currentPage = 'dashboard';
let searchTerm = '';
let filterGenre = '';
let filterStatus = '';
let filterLang = '';
let viewMode = 'grid'; // or 'table'
let bulkMode = false;
let selectedIds = new Set();
let editingId = null;

/* ── NAVIGATION ──────────────────────────────────────── */
function navigate(page) {
  currentPage = page;
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.getElementById('page-' + page).classList.add('active');
  document.querySelectorAll('.nav-item').forEach(n => {
    n.classList.toggle('active', n.dataset.page === page);
  });
  // Close sidebar on mobile
  document.getElementById('sidebar').classList.remove('open');
  renderPage(page);
}

function renderPage(page) {
  const el = document.getElementById('page-' + page);
  switch(page) {
    case 'dashboard': renderDashboard(el); break;
    case 'library':   renderLibrary(el); break;
    case 'add':       renderAddForm(el); break;
    case 'borrowed':  renderBorrowed(el); break;
    case 'reading':   renderReadingTracker(el); break;
    case 'stats':     renderStats(el); break;
    case 'goals':     renderGoals(el); break;
    case 'export':    renderExport(el); break;
  }
  updateBadges();
  document.getElementById('topbarTotal').textContent = books.length + ' Book' + (books.length !== 1 ? 's' : '');
}

function toggleSidebar() {
  document.getElementById('sidebar').classList.toggle('open');
}

/* ── THEME ───────────────────────────────────────────── */
function toggleTheme() {
  const html = document.documentElement;
  const isDark = html.getAttribute('data-theme') === 'dark';
  html.setAttribute('data-theme', isDark ? 'light' : 'dark');
  document.getElementById('themeIcon').textContent  = isDark ? '🌙' : '☀️';
  document.getElementById('themeLabel').textContent = isDark ? 'Dark Mode' : 'Light Mode';
}

/* ── SEARCH ──────────────────────────────────────────── */
function handleSearch(val) {
  searchTerm = val.toLowerCase();
  if (currentPage === 'library') renderLibrary(document.getElementById('page-library'));
  else navigate('library');
}

function filteredBooks() {
  return books.filter(b => {
    const matchSearch = !searchTerm ||
      b.title.toLowerCase().includes(searchTerm) ||
      b.author.toLowerCase().includes(searchTerm);
    const matchGenre  = !filterGenre  || b.genre === filterGenre;
    const matchStatus = !filterStatus || b.status === filterStatus;
    const matchLang   = !filterLang   || b.language === filterLang;
    return matchSearch && matchGenre && matchStatus && matchLang;
  });
}

/* ── BADGE ───────────────────────────────────────────── */
function updateBadges() {
  const borrowed = books.filter(b => b.status === 'Borrowed Out').length;
  const badge = document.getElementById('borrowedBadge');
  badge.textContent = borrowed;
  badge.style.display = borrowed ? 'flex' : 'none';
}

/* ── GENRE SPINE CLASS ───────────────────────────────── */
function genreClass(genre) {
  const safe = (genre || 'default').replace(/[^a-zA-Z]/g,'');
  return 'genre-' + safe;
}

/* ── BOOK COVER HTML ─────────────────────────────────── */
function coverHTML(book, size = 'full') {
  const icon = genreIcon(book.genre);
  if (book.coverUrl) {
    return `<img src="${escHtml(book.coverUrl)}" alt="${escHtml(book.title)}" onerror="this.parentNode.innerHTML='<span class=\\'book-cover-placeholder\\'>${icon}</span>'" />`;
  }
  return `<span class="book-cover-placeholder">${icon}</span>`;
}

function genreIcon(genre) {
  const m = {
    'Classic':'📜','Fiction':'📖','Non-Fiction':'📋','Horror':'👻',
    'Mystery':'🔍','Thriller':'⚡','Sci-Fi':'🚀','Fantasy':'🔮',
    'Philosophy':'🧠','Biography':'👤','Self-Help':'💡',
    'Indian Literature':'🪔','Poetry':'🪶','Romance':'💕',
    'History':'🏛️','Science':'🔬','Travel':'✈️',
    'Cooking':'👨‍🍳','Art':'🎨','Other':'📗'
  };
  return m[genre] || '📗';
}

function escHtml(s) {
  return String(s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

/* ── DASHBOARD ───────────────────────────────────────── */
function renderDashboard(el) {
  const total    = books.length;
  const unread   = books.filter(b=>b.status==='Unread').length;
  const reading  = books.filter(b=>b.status==='Reading').length;
  const finished = books.filter(b=>b.status==='Finished').length;
  const borrowed = books.filter(b=>b.status==='Borrowed Out').length;
  const wishlist = books.filter(b=>b.status==='Wishlist').length;

  const recent = [...books].sort((a,b)=>(b.addedAt||0)-(a.addedAt||0)).slice(0,8);

  // Currently reading
  const crBooks = books.filter(b=>b.status==='Reading');
  let crwHTML = '';
  if (crBooks.length > 0) {
    const crBook = crBooks[0];
    crwHTML = `
    <div class="currently-reading-widget">
      <div class="crw-book-cover">${coverHTML(crBook)}</div>
      <div class="crw-body">
        <div class="crw-label">Currently Reading</div>
        <div class="crw-title">${escHtml(crBook.title)}</div>
        <div class="crw-author">${escHtml(crBook.author)}</div>
        <div class="crw-actions">
          <button class="btn btn-primary btn-sm" onclick="openBookDetail('${crBook.id}')">📋 View</button>
          <button class="btn btn-secondary btn-sm" onclick="quickStatusChange('${crBook.id}','Finished')">✅ Mark Finished</button>
        </div>
      </div>
      ${crBooks.length > 1 ? `<div style="align-self:flex-start;background:rgba(255,255,255,0.15);color:#fff;font-size:11px;padding:3px 9px;border-radius:20px">+${crBooks.length-1} more</div>` : ''}
    </div>`;
  }

  // Overdue alert
  const today = Date.now();
  const overdue = books.filter(b => b.status === 'Borrowed Out' && b.returnDate && new Date(b.returnDate).getTime() < today);
  let overdueHTML = '';
  if (overdue.length > 0) {
    overdueHTML = `<div style="background:#FDECEA;border:1px solid #FFCDD2;border-radius:10px;padding:14px 18px;margin-bottom:20px;display:flex;align-items:center;gap:12px;">
      <span style="font-size:22px">⚠️</span>
      <div>
        <div style="font-weight:600;color:#c62828;font-size:14px">${overdue.length} overdue borrowed book${overdue.length>1?'s':''}</div>
        <div style="font-size:12px;color:#b71c1c;margin-top:2px">${overdue.map(b=>`"${b.title}" (${b.borrowerName})`).join(', ')}</div>
      </div>
      <button class="btn btn-sm" style="margin-left:auto;background:#c62828;color:#fff" onclick="navigate('borrowed')">View</button>
    </div>`;
  }

  el.innerHTML = `
    <div class="page-header">
      <div>
        <div class="section-title">Welcome to Your Library Vault 📚</div>
        <div class="section-sub">Your personal book collection at a glance</div>
      </div>
      <button class="btn btn-primary" onclick="navigate('add')">➕ Add Book</button>
    </div>

    ${overdueHTML}
    ${crwHTML}

    <div class="stat-grid">
      <div class="stat-card" style="--accent:var(--navy)">
        <div class="stat-label">Total Books</div>
        <div class="stat-value">${total}</div>
        <div class="stat-icon">📚</div>
      </div>
      <div class="stat-card" style="--accent:var(--sage)">
        <div class="stat-label">Finished</div>
        <div class="stat-value">${finished}</div>
        <div class="stat-icon">✅</div>
      </div>
      <div class="stat-card" style="--accent:#4A90D9">
        <div class="stat-label">Reading</div>
        <div class="stat-value">${reading}</div>
        <div class="stat-icon">📖</div>
      </div>
      <div class="stat-card" style="--accent:#8FA3B8">
        <div class="stat-label">Unread</div>
        <div class="stat-value">${unread}</div>
        <div class="stat-icon">📦</div>
      </div>
      <div class="stat-card" style="--accent:var(--terra)">
        <div class="stat-label">Borrowed Out</div>
        <div class="stat-value">${borrowed}</div>
        <div class="stat-icon">🤝</div>
      </div>
      <div class="stat-card" style="--accent:var(--gold)">
        <div class="stat-label">Wishlist</div>
        <div class="stat-value">${wishlist}</div>
        <div class="stat-icon">⭐</div>
      </div>
    </div>

    ${recent.length > 0 ? `
    <div class="section-title" style="margin-bottom:12px">Recently Added</div>
    <div class="recent-scroll">
      ${recent.map(b => `
        <div class="recent-card ${genreClass(b.genre)}" onclick="openBookDetail('${b.id}')">
          <div class="recent-cover">
            <div class="recent-spine"></div>
            ${b.coverUrl ? `<img src="${escHtml(b.coverUrl)}" onerror="this.style.display='none'" />` : `<span>${genreIcon(b.genre)}</span>`}
          </div>
          <div class="recent-body">
            <div class="recent-title">${escHtml(b.title)}</div>
            <div class="recent-author">${escHtml(b.author)}</div>
          </div>
        </div>
      `).join('')}
    </div>` : ''}

    ${total === 0 ? `
    <div class="empty-state">
      <div class="empty-state-icon">📚</div>
      <div class="empty-state-title">Your vault is empty</div>
      <p>Start building your personal library by adding your first book.</p>
      <button class="btn btn-primary" onclick="navigate('add')">➕ Add Your First Book</button>
    </div>` : ''}
  `;
}

/* ── LIBRARY ─────────────────────────────────────────── */
function renderLibrary(el) {
  const fb = filteredBooks();
  const genreOptions = GENRES.map(g => `<option value="${g}" ${filterGenre===g?'selected':''}>${g}</option>`).join('');
  const statusOptions = STATUSES.map(s => `<option value="${s}" ${filterStatus===s?'selected':''}>${s}</option>`).join('');
  const langOptions = LANGUAGES.map(l => `<option value="${l}" ${filterLang===l?'selected':''}>${l}</option>`).join('');

  el.innerHTML = `
    <div class="page-header">
      <div>
        <div class="section-title">My Library</div>
        <div class="section-sub">${fb.length} of ${books.length} book${books.length!==1?'s':''} shown</div>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <button class="btn btn-secondary btn-sm" onclick="toggleBulkMode()">☑️ Bulk Select</button>
        <button class="btn btn-primary" onclick="navigate('add')">➕ Add Book</button>
      </div>
    </div>

    <div class="filter-bar">
      <span class="filter-label">Filter:</span>
      <select class="filter-select" onchange="filterGenre=this.value;renderLibrary(document.getElementById('page-library'))">
        <option value="">All Genres</option>${genreOptions}
      </select>
      <select class="filter-select" onchange="filterStatus=this.value;renderLibrary(document.getElementById('page-library'))">
        <option value="">All Status</option>${statusOptions}
      </select>
      <select class="filter-select" onchange="filterLang=this.value;renderLibrary(document.getElementById('page-library'))">
        <option value="">All Languages</option>${langOptions}
      </select>
      <button class="btn btn-secondary btn-sm" onclick="filterGenre='';filterStatus='';filterLang='';searchTerm='';document.getElementById('globalSearch').value='';renderLibrary(document.getElementById('page-library'))">Clear</button>
      <div class="view-toggle">
        <button class="view-btn ${viewMode==='grid'?'active':''}" onclick="viewMode='grid';renderLibrary(document.getElementById('page-library'))">⊞</button>
        <button class="view-btn ${viewMode==='table'?'active':''}" onclick="viewMode='table';renderLibrary(document.getElementById('page-library'))">☰</button>
      </div>
    </div>

    <div class="bulk-bar ${bulkMode?'active':''}" id="bulkBar">
      <span class="bulk-count"><span id="selCount">0</span> selected</span>
      <select class="filter-select" id="bulkStatus" style="background:rgba(255,255,255,0.15);border-color:rgba(255,255,255,0.3);color:#fff">
        <option value="">Change Status…</option>
        ${STATUSES.map(s=>`<option value="${s}">${s}</option>`).join('')}
      </select>
      <button class="btn btn-sm" style="background:var(--gold);color:var(--navy)" onclick="applyBulkStatus()">Apply</button>
      <button class="btn btn-sm btn-danger" onclick="deleteBulk()">🗑 Delete</button>
      <button class="btn btn-sm" style="background:rgba(255,255,255,0.15);color:#fff;margin-left:auto" onclick="toggleBulkMode()">Cancel</button>
    </div>

    ${fb.length === 0 ? `
      <div class="empty-state">
        <div class="empty-state-icon">🔍</div>
        <div class="empty-state-title">No books found</div>
        <p>Try adjusting your filters or search term.</p>
        <button class="btn btn-secondary" onclick="filterGenre='';filterStatus='';filterLang='';searchTerm='';document.getElementById('globalSearch').value='';renderLibrary(document.getElementById('page-library'))">Clear Filters</button>
      </div>` :
      viewMode === 'grid' ? renderGridView(fb) : renderTableView(fb)
    }
  `;
}

function renderGridView(fb) {
  return `<div class="books-grid ${bulkMode?'bulk-mode':''}">
    ${fb.map(b => {
      const statusClass = 'status-' + b.status.replace(/\s/g,'-');
      const bc = genreClass(b.genre);
      return `
      <div class="book-card ${bc}" onclick="${bulkMode?`toggleSelect('${b.id}')`:`openBookDetail('${b.id}')`}">
        <div class="book-spine"></div>
        <input type="checkbox" class="book-checkbox" id="chk-${b.id}" ${selectedIds.has(b.id)?'checked':''} onchange="toggleSelect('${b.id}')" onclick="event.stopPropagation()" />
        <div class="book-cover">${coverHTML(b)}</div>
        <div class="book-body">
          <div class="book-title">${escHtml(b.title)}</div>
          <div class="book-author">${escHtml(b.author)}</div>
          <div class="book-tags">
            <span class="tag tag-genre">${escHtml(b.genre||'')}</span>
            <span class="tag tag-status ${statusClass}">${escHtml(b.status)}</span>
          </div>
          ${b.rating ? `<div>${'⭐'.repeat(b.rating)}</div>` : ''}
        </div>
        <div class="book-actions" onclick="event.stopPropagation()">
          <button class="btn-icon" title="Edit" onclick="editBook('${b.id}')">✏️</button>
          <button class="btn-icon" title="Delete" onclick="deleteBook('${b.id}')">🗑️</button>
          <select class="status-select" onchange="quickStatusChange('${b.id}',this.value)" title="Change Status">
            ${STATUSES.map(s=>`<option value="${s}" ${b.status===s?'selected':''}>${s}</option>`).join('')}
          </select>
        </div>
      </div>`;
    }).join('')}
  </div>`;
}

function renderTableView(fb) {
  return `<div class="table-wrap">
    <table>
      <thead>
        <tr>
          ${bulkMode ? '<th><input type="checkbox" onchange="toggleAllSelect(this)" /></th>' : ''}
          <th>Title</th><th>Author</th><th>Genre</th><th>Language</th><th>Status</th><th>Rating</th><th>Actions</th>
        </tr>
      </thead>
      <tbody>
        ${fb.map(b => {
          const statusClass = 'status-' + b.status.replace(/\s/g,'-');
          return `<tr onclick="${bulkMode?`toggleSelect('${b.id}')`:`openBookDetail('${b.id}')`}" style="cursor:pointer">
            ${bulkMode ? `<td><input type="checkbox" ${selectedIds.has(b.id)?'checked':''} onchange="toggleSelect('${b.id}')" onclick="event.stopPropagation()" /></td>` : ''}
            <td><strong>${escHtml(b.title)}</strong></td>
            <td>${escHtml(b.author)}</td>
            <td>${escHtml(b.genre||'')}</td>
            <td>${escHtml(b.language||'')}</td>
            <td><span class="tag tag-status ${statusClass}">${escHtml(b.status)}</span></td>
            <td>${b.rating ? '⭐'.repeat(b.rating) : '—'}</td>
            <td onclick="event.stopPropagation()">
              <button class="btn-icon" onclick="editBook('${b.id}')">✏️</button>
              <button class="btn-icon" onclick="deleteBook('${b.id}')">🗑️</button>
            </td>
          </tr>`;
        }).join('')}
      </tbody>
    </table>
  </div>`;
}

/* ── BULK ────────────────────────────────────────────── */
function toggleBulkMode() {
  bulkMode = !bulkMode;
  selectedIds.clear();
  renderLibrary(document.getElementById('page-library'));
}

function toggleSelect(id) {
  if (selectedIds.has(id)) selectedIds.delete(id);
  else selectedIds.add(id);
  const cnt = document.getElementById('selCount');
  if (cnt) cnt.textContent = selectedIds.size;
  const chk = document.getElementById('chk-' + id);
  if (chk) chk.checked = selectedIds.has(id);
}

function toggleAllSelect(chk) {
  const fb = filteredBooks();
  if (chk.checked) fb.forEach(b => selectedIds.add(b.id));
  else selectedIds.clear();
  renderLibrary(document.getElementById('page-library'));
}

function applyBulkStatus() {
  const sel = document.getElementById('bulkStatus').value;
  if (!sel || selectedIds.size === 0) { toast('Select books and a status'); return; }
  books.forEach(b => { if (selectedIds.has(b.id)) b.status = sel; });
  saveBooks(books);
  selectedIds.clear();
  bulkMode = false;
  renderLibrary(document.getElementById('page-library'));
  toast(`Updated ${selectedIds.size||'selected'} books to "${sel}"`);
}

function deleteBulk() {
  if (selectedIds.size === 0) { toast('No books selected'); return; }
  if (!confirm(`Delete ${selectedIds.size} selected book(s)?`)) return;
  books = books.filter(b => !selectedIds.has(b.id));
  saveBooks(books);
  selectedIds.clear();
  bulkMode = false;
  renderLibrary(document.getElementById('page-library'));
  toast('Books deleted');
}

/* ── ADD / EDIT FORM ─────────────────────────────────── */
function renderAddForm(el, data = null) {
  const b = data || { id:'', title:'', author:'', genre:'Fiction', language:'English', purchaseDate:'', notes:'', coverUrl:'', status:'Unread' };
  const isEdit = !!editingId;
  const genreOpts = GENRES.map(g=>`<option value="${g}" ${b.genre===g?'selected':''}>${g}</option>`).join('');
  const statusOpts = STATUSES.map(s=>`<option value="${s}" ${b.status===s?'selected':''}>${s}</option>`).join('');
  const langOpts = LANGUAGES.map(l=>`<option value="${l}" ${b.language===l?'selected':''}>${l}</option>`).join('');

  el.innerHTML = `
    <div class="section-title">${isEdit?'Edit Book ✏️':'Add New Book ➕'}</div>
    <div class="section-sub">${isEdit?'Update the details for this book':'Add a book to your personal library vault'}</div>

    <div class="form-section">
      <div class="form-section-title">📖 Book Details</div>
      <div class="form-grid">
        <div class="form-group form-full">
          <label class="form-label">Title *</label>
          <input class="form-input" id="f-title" placeholder="Enter book title" value="${escHtml(b.title)}" />
        </div>
        <div class="form-group form-full">
          <label class="form-label">Author *</label>
          <input class="form-input" id="f-author" placeholder="Author name" value="${escHtml(b.author)}" />
        </div>
        <div class="form-group">
          <label class="form-label">Genre</label>
          <select class="form-select" id="f-genre">${genreOpts}</select>
        </div>
        <div class="form-group">
          <label class="form-label">Language</label>
          <select class="form-select" id="f-language">${langOpts}</select>
        </div>
        <div class="form-group">
          <label class="form-label">Status</label>
          <select class="form-select" id="f-status" onchange="handleFormStatusChange(this.value)">${statusOpts}</select>
        </div>
        <div class="form-group">
          <label class="form-label">Purchase Date</label>
          <input class="form-input" type="date" id="f-purchaseDate" value="${b.purchaseDate||''}" />
        </div>
        <div class="form-group form-full">
          <label class="form-label">Cover Image URL (optional)</label>
          <input class="form-input" id="f-coverUrl" placeholder="https://…" value="${escHtml(b.coverUrl||'')}" />
        </div>
        <div class="form-group form-full">
          <label class="form-label">Notes</label>
          <textarea class="form-textarea" id="f-notes" placeholder="Any personal notes about this book…">${escHtml(b.notes||'')}</textarea>
        </div>
      </div>
    </div>

    <div class="form-section" id="borrowSection" style="display:${b.status==='Borrowed Out'?'block':'none'}">
      <div class="form-section-title">🤝 Borrow Details</div>
      <div class="form-grid">
        <div class="form-group form-full">
          <label class="form-label">Borrower Name *</label>
          <input class="form-input" id="f-borrowerName" placeholder="Who borrowed this book?" value="${escHtml(b.borrowerName||'')}" />
        </div>
        <div class="form-group">
          <label class="form-label">Borrow Date</label>
          <input class="form-input" type="date" id="f-borrowDate" value="${b.borrowDate||''}" />
        </div>
        <div class="form-group">
          <label class="form-label">Expected Return Date</label>
          <input class="form-input" type="date" id="f-returnDate" value="${b.returnDate||''}" />
        </div>
        <div class="form-group form-full">
          <label class="form-label">Borrow Notes</label>
          <input class="form-input" id="f-borrowNotes" placeholder="Any notes about lending…" value="${escHtml(b.borrowNotes||'')}" />
        </div>
      </div>
    </div>

    <div class="form-section">
      <div class="form-section-title">📑 Reading Info (optional)</div>
      <div class="form-grid">
        <div class="form-group">
          <label class="form-label">Start Date</label>
          <input class="form-input" type="date" id="f-startDate" value="${b.startDate||''}" />
        </div>
        <div class="form-group">
          <label class="form-label">Finish Date</label>
          <input class="form-input" type="date" id="f-finishDate" value="${b.finishDate||''}" />
        </div>
        <div class="form-group form-full">
          <label class="form-label">Personal Rating</label>
          <div class="star-rating" id="formStars">
            ${[1,2,3,4,5].map(i=>`<span class="star ${(b.rating||0)>=i?'active':''}" onclick="setFormRating(${i})">★</span>`).join('')}
          </div>
          <input type="hidden" id="f-rating" value="${b.rating||0}" />
        </div>
        <div class="form-group form-full">
          <label class="form-label">Review / Thoughts</label>
          <textarea class="form-textarea" id="f-review" placeholder="Your thoughts on this book…">${escHtml(b.review||'')}</textarea>
        </div>
      </div>
    </div>

    <div style="display:flex;gap:12px;flex-wrap:wrap">
      <button class="btn btn-primary" onclick="saveBook()" style="min-width:140px">${isEdit?'💾 Save Changes':'✅ Add to Library'}</button>
      <button class="btn btn-secondary" onclick="${isEdit?"editingId=null;navigate('library')":`navigate('dashboard')`}">Cancel</button>
      ${isEdit ? `<button class="btn btn-danger btn-sm" onclick="deleteBook('${editingId}')" style="margin-left:auto">🗑 Delete Book</button>` : ''}
    </div>
  `;
}

function handleFormStatusChange(val) {
  document.getElementById('borrowSection').style.display = val === 'Borrowed Out' ? 'block' : 'none';
}

function setFormRating(val) {
  document.getElementById('f-rating').value = val;
  document.querySelectorAll('#formStars .star').forEach((s, i) => {
    s.classList.toggle('active', i < val);
  });
}

function saveBook() {
  const title  = document.getElementById('f-title').value.trim();
  const author = document.getElementById('f-author').value.trim();
  if (!title) { toast('Please enter a title'); return; }
  if (!author) { toast('Please enter an author'); return; }

  const status = document.getElementById('f-status').value;
  if (status === 'Borrowed Out' && !document.getElementById('f-borrowerName').value.trim()) {
    toast('Please enter the borrower\'s name'); return;
  }

  const book = {
    id:           editingId || Date.now().toString(36) + Math.random().toString(36).slice(2,5),
    title, author,
    genre:        document.getElementById('f-genre').value,
    language:     document.getElementById('f-language').value,
    status,
    purchaseDate: document.getElementById('f-purchaseDate').value,
    notes:        document.getElementById('f-notes').value.trim(),
    coverUrl:     document.getElementById('f-coverUrl').value.trim(),
    borrowerName: document.getElementById('f-borrowerName').value.trim(),
    borrowDate:   document.getElementById('f-borrowDate').value,
    returnDate:   document.getElementById('f-returnDate').value,
    borrowNotes:  document.getElementById('f-borrowNotes').value.trim(),
    startDate:    document.getElementById('f-startDate').value,
    finishDate:   document.getElementById('f-finishDate').value,
    rating:       parseInt(document.getElementById('f-rating').value) || 0,
    review:       document.getElementById('f-review').value.trim(),
    addedAt:      editingId ? (books.find(b=>b.id===editingId)||{}).addedAt || Date.now() : Date.now()
  };

  if (editingId) {
    const idx = books.findIndex(b => b.id === editingId);
    if (idx > -1) books[idx] = book;
    toast('Book updated!');
  } else {
    books.unshift(book);
    toast('Book added to your vault!');
  }

  saveBooks(books);
  editingId = null;
  navigate('library');
}

function editBook(id) {
  const b = books.find(b => b.id === id);
  if (!b) return;
  editingId = id;
  navigate('add');
}

function deleteBook(id) {
  const b = books.find(b => b.id === id);
  if (!b) return;
  if (!confirm(`Delete "${b.title}"? This cannot be undone.`)) return;
  books = books.filter(b => b.id !== id);
  saveBooks(books);
  closeModal();
  editingId = null;
  toast('Book deleted');
  navigate('library');
}

function quickStatusChange(id, status) {
  const b = books.find(b => b.id === id);
  if (!b) return;
  if (status === 'Borrowed Out') {
    openBorrowModal(id);
    return;
  }
  b.status = status;
  saveBooks(books);
  toast(`"${b.title}" marked as ${status}`);
  renderPage(currentPage);
}

/* ── BOOK DETAIL MODAL ───────────────────────────────── */
function openBookDetail(id) {
  const b = books.find(b => b.id === id);
  if (!b) return;
  const statusClass = 'status-' + b.status.replace(/\s/g,'-');
  const today = Date.now();
  const isOverdue = b.status === 'Borrowed Out' && b.returnDate && new Date(b.returnDate).getTime() < today;
  const bc = genreClass(b.genre);

  const html = `
    <div class="modal-title">${escHtml(b.title)}</div>
    <div style="display:flex;gap:16px;align-items:flex-start;margin-bottom:18px">
      <div class="book-cover ${bc}" style="width:80px;height:110px;border-radius:8px;flex-shrink:0;position:relative">
        <div class="book-spine"></div>
        ${coverHTML(b)}
      </div>
      <div style="flex:1">
        <div style="font-size:14px;color:var(--ink-mid);margin-bottom:8px">by ${escHtml(b.author)}</div>
        <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px">
          <span class="tag tag-genre">${escHtml(b.genre||'')}</span>
          <span class="tag tag-status ${statusClass}">${escHtml(b.status)}</span>
          ${b.language ? `<span class="tag tag-genre">${escHtml(b.language)}</span>` : ''}
        </div>
        ${b.rating ? `<div style="margin-bottom:6px">${'⭐'.repeat(b.rating)}</div>` : ''}
        ${b.purchaseDate ? `<div style="font-size:12px;color:var(--ink-light)">🗓 Acquired: ${b.purchaseDate}</div>` : ''}
      </div>
    </div>

    ${b.status === 'Borrowed Out' ? `
    <div style="background:${isOverdue?'#FDECEA':'#FFF3E0'};border-radius:8px;padding:12px 14px;margin-bottom:14px;border:1px solid ${isOverdue?'#FFCDD2':'#FFE0B2'}">
      ${isOverdue ? '<span class="overdue-badge">⚠️ OVERDUE</span><br/>' : ''}
      <div style="font-weight:600;margin-top:${isOverdue?'6px':'0'};font-size:13px">Borrowed by: ${escHtml(b.borrowerName||'—')}</div>
      <div style="font-size:12px;color:var(--ink-mid);margin-top:4px;display:flex;gap:14px;flex-wrap:wrap">
        ${b.borrowDate ? `<span>📅 Lent: ${b.borrowDate}</span>` : ''}
        ${b.returnDate ? `<span>📅 Return by: ${b.returnDate}</span>` : ''}
      </div>
      ${b.borrowNotes ? `<div style="font-size:12px;color:var(--ink-mid);margin-top:4px">📝 ${escHtml(b.borrowNotes)}</div>` : ''}
    </div>` : ''}

    ${(b.startDate||b.finishDate) ? `
    <div style="display:flex;gap:14px;margin-bottom:14px;flex-wrap:wrap">
      ${b.startDate ? `<div style="font-size:12px;color:var(--ink-mid)">📖 Started: ${b.startDate}</div>` : ''}
      ${b.finishDate ? `<div style="font-size:12px;color:var(--ink-mid)">✅ Finished: ${b.finishDate}</div>` : ''}
    </div>` : ''}

    ${b.review ? `<div style="background:var(--bg);border-radius:8px;padding:12px 14px;margin-bottom:14px;font-size:13px;color:var(--ink-mid);font-style:italic;border-left:3px solid var(--gold)">"${escHtml(b.review)}"</div>` : ''}
    ${b.notes ? `<div style="font-size:13px;color:var(--ink-mid);margin-bottom:14px">📝 ${escHtml(b.notes)}</div>` : ''}

    <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:6px">
      <button class="btn btn-primary btn-sm" onclick="closeModal();editBook('${b.id}')">✏️ Edit</button>
      <select class="filter-select" onchange="quickStatusChange('${b.id}',this.value);closeModal()" style="font-size:12px">
        ${STATUSES.map(s=>`<option value="${s}" ${b.status===s?'selected':''}>${s}</option>`).join('')}
      </select>
      <button class="btn btn-danger btn-sm" onclick="deleteBook('${b.id}')">🗑 Delete</button>
    </div>
  `;
  openModal(html);
}

/* ── BORROW MODAL ────────────────────────────────────── */
function openBorrowModal(id) {
  const b = books.find(b => b.id === id);
  if (!b) return;
  const today = new Date().toISOString().split('T')[0];
  const html = `
    <div class="modal-title">🤝 Lend "${escHtml(b.title)}"</div>
    <div class="form-group" style="margin-bottom:14px">
      <label class="form-label">Borrower Name *</label>
      <input class="form-input" id="bm-name" placeholder="Who's borrowing?" value="${escHtml(b.borrowerName||'')}" />
    </div>
    <div class="form-grid" style="margin-bottom:14px">
      <div class="form-group">
        <label class="form-label">Borrow Date</label>
        <input class="form-input" type="date" id="bm-bdate" value="${b.borrowDate||today}" />
      </div>
      <div class="form-group">
        <label class="form-label">Return By</label>
        <input class="form-input" type="date" id="bm-rdate" value="${b.returnDate||''}" />
      </div>
    </div>
    <div class="form-group" style="margin-bottom:18px">
      <label class="form-label">Notes</label>
      <input class="form-input" id="bm-notes" placeholder="Any notes…" value="${escHtml(b.borrowNotes||'')}" />
    </div>
    <div style="display:flex;gap:10px">
      <button class="btn btn-primary" onclick="saveBorrow('${id}')">✅ Confirm Lending</button>
      <button class="btn btn-secondary" onclick="closeModal()">Cancel</button>
    </div>
  `;
  openModal(html);
}

function saveBorrow(id) {
  const name = document.getElementById('bm-name').value.trim();
  if (!name) { toast('Enter the borrower\'s name'); return; }
  const b = books.find(b => b.id === id);
  if (!b) return;
  b.status       = 'Borrowed Out';
  b.borrowerName = name;
  b.borrowDate   = document.getElementById('bm-bdate').value;
  b.returnDate   = document.getElementById('bm-rdate').value;
  b.borrowNotes  = document.getElementById('bm-notes').value.trim();
  saveBooks(books);
  closeModal();
  toast(`"${b.title}" marked as Borrowed Out`);
  renderPage(currentPage);
}

/* ── BORROWED PAGE ───────────────────────────────────── */
function renderBorrowed(el) {
  const borrowed = books.filter(b => b.status === 'Borrowed Out');
  const today = Date.now();

  // Group by person
  const byPerson = {};
  borrowed.forEach(b => {
    const name = b.borrowerName || 'Unknown';
    if (!byPerson[name]) byPerson[name] = [];
    byPerson[name].push(b);
  });

  const overdueCount = borrowed.filter(b => b.returnDate && new Date(b.returnDate).getTime() < today).length;

  el.innerHTML = `
    <div class="page-header">
      <div>
        <div class="section-title">Borrowed Out 🤝</div>
        <div class="section-sub">${borrowed.length} book${borrowed.length!==1?'s':''} currently lent out${overdueCount>0?` • <span style="color:var(--terra);font-weight:600">⚠️ ${overdueCount} overdue</span>`:''}</div>
      </div>
    </div>

    ${borrowed.length === 0 ? `
      <div class="empty-state">
        <div class="empty-state-icon">🤝</div>
        <div class="empty-state-title">No books lent out</div>
        <p>All your books are safely in your vault.</p>
      </div>` :
      Object.entries(byPerson).map(([person, pBooks]) => `
        <div class="person-group">
          <div class="person-name">👤 ${escHtml(person)} <span style="font-size:12px;color:var(--ink-light);font-weight:400">(${pBooks.length} book${pBooks.length!==1?'s':''})</span></div>
          ${pBooks.map(b => {
            const isOverdue = b.returnDate && new Date(b.returnDate).getTime() < today;
            return `
            <div class="borrowed-card ${isOverdue?'overdue':''}">
              <div class="borrowed-card-icon">${genreIcon(b.genre)}</div>
              <div class="borrowed-card-body">
                <div class="borrowed-book-title">${escHtml(b.title)}</div>
                <div style="font-size:12px;color:var(--ink-mid)">by ${escHtml(b.author)} • ${escHtml(b.genre||'')}</div>
                <div class="borrowed-meta">
                  ${b.borrowDate ? `<span>📅 Lent: ${b.borrowDate}</span>` : ''}
                  ${b.returnDate ? `<span>📅 Return: ${b.returnDate}</span>` : ''}
                  ${isOverdue ? '<span class="overdue-badge">⚠️ OVERDUE</span>' : ''}
                </div>
                ${b.borrowNotes ? `<div style="font-size:12px;color:var(--ink-light);margin-top:4px">📝 ${escHtml(b.borrowNotes)}</div>` : ''}
              </div>
              <div style="display:flex;flex-direction:column;gap:6px;flex-shrink:0">
                <button class="btn btn-sm btn-sage" onclick="returnBook('${b.id}')">↩ Returned</button>
                <button class="btn btn-sm btn-secondary" onclick="openBookDetail('${b.id}')">👁 View</button>
              </div>
            </div>`;
          }).join('')}
        </div>
      `).join('')
    }
  `;
}

function returnBook(id) {
  const b = books.find(b => b.id === id);
  if (!b) return;
  b.status = 'Unread';
  b.borrowerName = '';
  b.borrowDate = '';
  b.returnDate = '';
  b.borrowNotes = '';
  saveBooks(books);
  toast(`"${b.title}" returned — marked as Unread`);
  renderBorrowed(document.getElementById('page-borrowed'));
  updateBadges();
}

/* ── READING TRACKER ─────────────────────────────────── */
function renderReadingTracker(el) {
  const finished = books.filter(b => b.status === 'Finished' && b.finishDate).sort((a,b)=>b.finishDate.localeCompare(a.finishDate));
  const reading  = books.filter(b => b.status === 'Reading');
  const rated    = books.filter(b => b.rating > 0).sort((a,b)=>b.rating-a.rating);

  el.innerHTML = `
    <div class="section-title">Reading Tracker 📑</div>
    <div class="section-sub">Track your reading journey</div>

    ${reading.length > 0 ? `
    <div class="form-section">
      <div class="form-section-title">📖 Currently Reading</div>
      ${reading.map(b => `
        <div style="display:flex;align-items:center;gap:12px;margin-bottom:12px;padding-bottom:12px;border-bottom:1px solid var(--border)">
          <span style="font-size:24px">${genreIcon(b.genre)}</span>
          <div style="flex:1">
            <div style="font-family:Playfair Display,serif;font-weight:600;font-size:14px">${escHtml(b.title)}</div>
            <div style="font-size:12px;color:var(--ink-mid)">${escHtml(b.author)}</div>
            ${b.startDate ? `<div style="font-size:11px;color:var(--ink-light);margin-top:3px">Started: ${b.startDate}</div>` : ''}
          </div>
          <button class="btn btn-sm btn-sage" onclick="quickStatusChange('${b.id}','Finished')">✅ Finished</button>
        </div>
      `).join('')}
    </div>` : ''}

    ${rated.length > 0 ? `
    <div class="form-section">
      <div class="form-section-title">⭐ Top Rated Books</div>
      ${rated.slice(0,5).map(b => `
        <div style="display:flex;align-items:center;gap:12px;margin-bottom:10px">
          <span style="font-size:20px">${genreIcon(b.genre)}</span>
          <div style="flex:1">
            <div style="font-weight:600;font-size:13px">${escHtml(b.title)}</div>
            <div style="font-size:11px;color:var(--ink-mid)">${escHtml(b.author)}</div>
          </div>
          <div>${'⭐'.repeat(b.rating)}</div>
        </div>
      `).join('')}
    </div>` : ''}

    ${finished.length > 0 ? `
    <div class="form-section">
      <div class="form-section-title">📚 Reading History</div>
      <div class="timeline">
        ${finished.map(b => `
          <div class="timeline-item">
            <div class="timeline-dot"></div>
            <div class="timeline-date">${b.finishDate}</div>
            <div class="timeline-book">${escHtml(b.title)}</div>
            <div class="timeline-detail">${escHtml(b.author)} • ${escHtml(b.genre||'')} ${b.rating?'• '+'⭐'.repeat(b.rating):''}</div>
            ${b.review ? `<div style="font-size:12px;color:var(--ink-light);margin-top:4px;font-style:italic">"${escHtml(b.review.slice(0,120))}${b.review.length>120?'…':''}"</div>` : ''}
          </div>
        `).join('')}
      </div>
    </div>` : ''}

    ${finished.length === 0 && reading.length === 0 ? `
      <div class="empty-state">
        <div class="empty-state-icon">📑</div>
        <div class="empty-state-title">No reading history yet</div>
        <p>Start reading a book and mark it as finished to see your history here.</p>
        <button class="btn btn-primary" onclick="navigate('library')">Browse My Library</button>
      </div>` : ''}
  `;
}

/* ── STATISTICS ──────────────────────────────────────── */
function renderStats(el) {
  const total    = books.length;
  const finished = books.filter(b=>b.status==='Finished').length;
  const reading  = books.filter(b=>b.status==='Reading').length;
  const unread   = books.filter(b=>b.status==='Unread').length;
  const wishlist = books.filter(b=>b.status==='Wishlist').length;
  const borrowed = books.filter(b=>b.status==='Borrowed Out').length;

  // By genre
  const byGenre = {};
  books.forEach(b => { byGenre[b.genre||'Other'] = (byGenre[b.genre||'Other']||0)+1; });
  const genreSorted = Object.entries(byGenre).sort((a,b)=>b[1]-a[1]);
  const maxGenre = genreSorted[0]?.[1]||1;

  // By language
  const byLang = {};
  books.forEach(b => { byLang[b.language||'Unknown'] = (byLang[b.language||'Unknown']||0)+1; });
  const langSorted = Object.entries(byLang).sort((a,b)=>b[1]-a[1]);

  // By author
  const byAuthor = {};
  books.forEach(b => { byAuthor[b.author] = (byAuthor[b.author]||0)+1; });
  const authorSorted = Object.entries(byAuthor).sort((a,b)=>b[1]-a[1]).slice(0,5);
  const maxAuthor = authorSorted[0]?.[1]||1;

  // SVG donut for status
  const statusData = [
    {label:'Finished', val:finished, color:STATUS_COLORS['Finished']},
    {label:'Reading',  val:reading,  color:STATUS_COLORS['Reading']},
    {label:'Unread',   val:unread,   color:STATUS_COLORS['Unread']},
    {label:'Wishlist', val:wishlist, color:STATUS_COLORS['Wishlist']},
    {label:'Borrowed', val:borrowed, color:STATUS_COLORS['Borrowed Out']},
  ].filter(d=>d.val>0);

  const donutSVG = buildDonut(statusData, total);

  el.innerHTML = `
    <div class="section-title">Statistics 📊</div>
    <div class="section-sub">Insights about your collection</div>

    <div class="stat-grid">
      <div class="stat-card" style="--accent:var(--navy)"><div class="stat-label">Total</div><div class="stat-value">${total}</div><div class="stat-icon">📚</div></div>
      <div class="stat-card" style="--accent:var(--sage)"><div class="stat-label">Finished</div><div class="stat-value">${finished}</div><div class="stat-icon">✅</div></div>
      <div class="stat-card" style="--accent:#4A90D9"><div class="stat-label">Reading</div><div class="stat-value">${reading}</div><div class="stat-icon">📖</div></div>
      <div class="stat-card" style="--accent:#8FA3B8"><div class="stat-label">Unread</div><div class="stat-value">${unread}</div><div class="stat-icon">📦</div></div>
    </div>

    <div class="stats-grid">
      <div class="stats-card">
        <div class="stats-card-title">🎯 Reading Status</div>
        ${total === 0 ? '<div style="text-align:center;color:var(--ink-light);padding:20px">No data yet</div>' : `
        <div class="doughnut-wrap">
          ${donutSVG}
          <div class="doughnut-legend">
            ${statusData.map(d=>`
              <div class="legend-item">
                <div class="legend-dot" style="background:${d.color}"></div>
                <span>${d.label}: <strong>${d.val}</strong></span>
              </div>
            `).join('')}
          </div>
        </div>`}
      </div>

      <div class="stats-card">
        <div class="stats-card-title">🌐 By Language</div>
        <div class="chart-bar-wrap">
          ${langSorted.slice(0,6).map(([l,v])=>`
            <div class="chart-bar-row">
              <div class="chart-bar-label" title="${escHtml(l)}">${escHtml(l)}</div>
              <div class="chart-bar-track"><div class="chart-bar-fill" style="width:${(v/(langSorted[0][1]||1))*100}%"></div></div>
              <div class="chart-bar-count">${v}</div>
            </div>
          `).join('')}
          ${langSorted.length===0?'<div style="color:var(--ink-light);font-size:13px">No data yet</div>':''}
        </div>
      </div>

      <div class="stats-card">
        <div class="stats-card-title">📚 By Genre</div>
        <div class="chart-bar-wrap">
          ${genreSorted.slice(0,8).map(([g,v])=>`
            <div class="chart-bar-row">
              <div class="chart-bar-label" title="${escHtml(g)}">${genreIcon(g)} ${escHtml(g)}</div>
              <div class="chart-bar-track"><div class="chart-bar-fill" style="width:${(v/maxGenre)*100}%"></div></div>
              <div class="chart-bar-count">${v}</div>
            </div>
          `).join('')}
          ${genreSorted.length===0?'<div style="color:var(--ink-light);font-size:13px">No data yet</div>':''}
        </div>
      </div>

      <div class="stats-card">
        <div class="stats-card-title">✍️ Top Authors</div>
        <div class="chart-bar-wrap">
          ${authorSorted.map(([a,v])=>`
            <div class="chart-bar-row">
              <div class="chart-bar-label" title="${escHtml(a)}">${escHtml(a)}</div>
              <div class="chart-bar-track"><div class="chart-bar-fill" style="width:${(v/maxAuthor)*100}%"></div></div>
              <div class="chart-bar-count">${v}</div>
            </div>
          `).join('')}
          ${authorSorted.length===0?'<div style="color:var(--ink-light);font-size:13px">No data yet</div>':''}
        </div>
      </div>
    </div>
  `;
}

function buildDonut(data, total) {
  if (!total) return '';
  const r = 60, cx = 75, cy = 75, stroke = 22;
  const circ = 2 * Math.PI * r;
  let offset = 0;
  let segs = '';
  data.forEach(d => {
    const pct = d.val / total;
    const dashLen = pct * circ;
    segs += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${d.color}" stroke-width="${stroke}" stroke-dasharray="${dashLen} ${circ}" stroke-dashoffset="${-offset}" transform="rotate(-90 ${cx} ${cy})" />`;
    offset += dashLen;
  });
  return `<svg class="donut-svg" width="150" height="150" viewBox="0 0 150 150">
    <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="var(--border)" stroke-width="${stroke}" />
    ${segs}
    <text x="${cx}" y="${cy}" text-anchor="middle" dominant-baseline="middle" font-size="18" font-weight="700" fill="var(--ink)">${total}</text>
    <text x="${cx}" y="${cy+16}" text-anchor="middle" dominant-baseline="middle" font-size="9" fill="var(--ink-light)">books</text>
  </svg>`;
}

/* ── GOALS ───────────────────────────────────────────── */
function renderGoals(el) {
  const goals = loadGoals();
  const finished = books.filter(b => b.status === 'Finished' && b.finishDate && b.finishDate.startsWith(goals.year)).length;
  const pct = Math.min(100, Math.round((finished / (goals.target||1)) * 100));

  el.innerHTML = `
    <div class="section-title">Reading Goals 🎯</div>
    <div class="section-sub">Set and track your annual reading target</div>

    <div class="goal-card">
      <div class="goal-header">
        <div class="goal-title">📅 ${goals.year} Reading Goal</div>
        <div>
          <div class="goal-stat">${finished} / ${goals.target}</div>
          <div class="goal-sub">${pct}% complete</div>
        </div>
      </div>
      <div class="progress-wrap">
        <div class="progress-fill" style="width:${pct}%"></div>
      </div>
      <div style="font-size:12px;color:var(--ink-light);margin-top:8px">
        ${pct >= 100
          ? '🎉 Goal achieved! Outstanding reading!'
          : `${goals.target - finished} book${goals.target-finished!==1?'s':''} to go`}
      </div>
    </div>

    <div class="form-section">
      <div class="form-section-title">⚙️ Update Goal</div>
      <div class="form-grid">
        <div class="form-group">
          <label class="form-label">Year</label>
          <input class="form-input" type="number" id="g-year" value="${goals.year}" min="2000" max="2100" />
        </div>
        <div class="form-group">
          <label class="form-label">Books Target</label>
          <input class="form-input" type="number" id="g-target" value="${goals.target}" min="1" max="1000" />
        </div>
        <div class="form-group form-full">
          <label class="form-label">Notes</label>
          <input class="form-input" id="g-notes" placeholder="e.g. Read 1 Gujarati book per month…" value="${escHtml(goals.notes||'')}" />
        </div>
      </div>
      <button class="btn btn-primary" onclick="saveGoal()">💾 Save Goal</button>
    </div>

    ${books.filter(b=>b.status==='Finished'&&b.finishDate).length > 0 ? `
    <div class="form-section">
      <div class="form-section-title">📚 Finished Books This Year</div>
      <div class="chart-bar-wrap">
        ${['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'].map((m,i)=>{
          const count = books.filter(b=>b.status==='Finished'&&b.finishDate&&b.finishDate.startsWith(goals.year+'-'+(i+1).toString().padStart(2,'0'))).length;
          return `<div class="chart-bar-row">
            <div class="chart-bar-label">${m}</div>
            <div class="chart-bar-track"><div class="chart-bar-fill" style="width:${count>0?Math.max(8,(count/Math.max(1,...[0,1,2,3,4,5,6,7,8,9,10,11].map(j=>books.filter(b=>b.status==='Finished'&&b.finishDate&&b.finishDate.startsWith(goals.year+'-'+(j+1).toString().padStart(2,'0'))).length)))*100)+'%':'0%'}"></div></div>
            <div class="chart-bar-count">${count||''}</div>
          </div>`;
        }).join('')}
      </div>
    </div>` : ''}
  `;
}

function saveGoal() {
  const goals = {
    year:   parseInt(document.getElementById('g-year').value) || new Date().getFullYear(),
    target: parseInt(document.getElementById('g-target').value) || 12,
    notes:  document.getElementById('g-notes').value.trim()
  };
  saveGoals(goals);
  toast('Reading goal saved!');
  renderGoals(document.getElementById('page-goals'));
}

/* ── EXPORT / IMPORT ─────────────────────────────────── */
function renderExport(el) {
  el.innerHTML = `
    <div class="section-title">Import & Export ⬇️</div>
    <div class="section-sub">Backup your library or import from another source</div>

    <div class="export-card">
      <div class="export-icon">📄</div>
      <div class="export-body">
        <div class="export-title">Export as JSON</div>
        <div class="export-desc">Full export with all fields — ideal for backup and reimport</div>
      </div>
      <button class="btn btn-navy btn-sm" onclick="exportJSON()">⬇ Export</button>
    </div>

    <div class="export-card">
      <div class="export-icon">📊</div>
      <div class="export-body">
        <div class="export-title">Export as CSV</div>
        <div class="export-desc">Spreadsheet-friendly format — open in Excel, Google Sheets, etc.</div>
      </div>
      <button class="btn btn-navy btn-sm" onclick="exportCSV()">⬇ Export</button>
    </div>

    <div class="export-card">
      <div class="export-icon">📥</div>
      <div class="export-body">
        <div class="export-title">Import from JSON</div>
        <div class="export-desc">Restore or merge a previously exported JSON backup</div>
      </div>
      <div>
        <input type="file" id="importFile" accept=".json" onchange="importJSON(this)" style="display:none" />
        <button class="btn btn-primary btn-sm" onclick="document.getElementById('importFile').click()">📥 Import</button>
      </div>
    </div>

    <div class="export-card">
      <div class="export-icon">📑</div>
      <div class="export-body">
        <div class="export-title">Import from CSV</div>
        <div class="export-desc">Expected columns: title, author, genre, language, status, notes</div>
      </div>
      <div>
        <input type="file" id="importCSVFile" accept=".csv" onchange="importCSV(this)" style="display:none" />
        <button class="btn btn-primary btn-sm" onclick="document.getElementById('importCSVFile').click()">📥 Import</button>
      </div>
    </div>

    <hr class="divider" />
    <div style="color:var(--ink-light);font-size:12.5px">
      <strong>⚠️ Import Note:</strong> JSON import will merge with existing books (no duplicates by title+author). Your existing library is preserved.
    </div>
  `;
}

function exportJSON() {
  const blob = new Blob([JSON.stringify(books, null, 2)], { type: 'application/json' });
  downloadBlob(blob, 'library-vault-' + dateStr() + '.json');
  toast('Library exported as JSON!');
}

function exportCSV() {
  const headers = ['title','author','genre','language','status','rating','purchaseDate','startDate','finishDate','borrowerName','borrowDate','returnDate','notes','review','coverUrl'];
  const rows = books.map(b => headers.map(h => `"${String(b[h]||'').replace(/"/g,'""')}"`).join(','));
  const csv = [headers.join(','), ...rows].join('\n');
  const blob = new Blob([csv], { type: 'text/csv' });
  downloadBlob(blob, 'library-vault-' + dateStr() + '.csv');
  toast('Library exported as CSV!');
}

function importJSON(input) {
  const file = input.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = e => {
    try {
      const imported = JSON.parse(e.target.result);
      if (!Array.isArray(imported)) { toast('Invalid JSON format'); return; }
      let added = 0;
      imported.forEach(b => {
        if (!b.title || !b.author) return;
        const exists = books.find(x => x.title === b.title && x.author === b.author);
        if (!exists) {
          b.id = b.id || Date.now().toString(36) + Math.random().toString(36).slice(2,5);
          b.addedAt = b.addedAt || Date.now();
          books.push(b);
          added++;
        }
      });
      saveBooks(books);
      toast(`Imported ${added} new book${added!==1?'s':''}!`);
      navigate('library');
    } catch { toast('Failed to parse JSON file'); }
  };
  reader.readAsText(file);
  input.value = '';
}

function importCSV(input) {
  const file = input.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = e => {
    const lines = e.target.result.split('\n').filter(l => l.trim());
    if (lines.length < 2) { toast('CSV appears empty'); return; }
    const headers = lines[0].split(',').map(h => h.replace(/"/g,'').trim().toLowerCase());
    let added = 0;
    for (let i = 1; i < lines.length; i++) {
      const vals = lines[i].match(/(".*?"|[^,]+|(?<=,)(?=,)|^(?=,)|(?<=,)$)/g) || [];
      const row = {};
      headers.forEach((h, idx) => { row[h] = (vals[idx]||'').replace(/^"|"$/g,'').trim(); });
      if (!row.title) continue;
      const exists = books.find(x => x.title === row.title && x.author === row.author);
      if (!exists) {
        books.push({
          id: Date.now().toString(36) + Math.random().toString(36).slice(2,5),
          title: row.title, author: row.author||'Unknown', genre: row.genre||'Other',
          language: row.language||'English', status: row.status||'Unread',
          rating: parseInt(row.rating)||0, purchaseDate: row.purchasedate||'',
          startDate: row.startdate||'', finishDate: row.finishdate||'',
          borrowerName: row.borrowername||'', borrowDate: row.borrowdate||'',
          returnDate: row.returndate||'', notes: row.notes||'',
          review: row.review||'', coverUrl: row.coverurl||'',
          addedAt: Date.now()
        });
        added++;
      }
    }
    saveBooks(books);
    toast(`Imported ${added} new book${added!==1?'s':''} from CSV!`);
    navigate('library');
  };
  reader.readAsText(file);
  input.value = '';
}

function downloadBlob(blob, name) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}

function dateStr() {
  return new Date().toISOString().split('T')[0];
}

/* ── MODAL ───────────────────────────────────────────── */
function openModal(html) {
  document.getElementById('modalContent').innerHTML = html;
  document.getElementById('modalOverlay').classList.add('active');
}
function closeModal() {
  document.getElementById('modalOverlay').classList.remove('active');
}

/* ── TOAST ───────────────────────────────────────────── */
let toastTimer;
function toast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2800);
}

/* ── INIT ────────────────────────────────────────────── */
navigate('dashboard');
