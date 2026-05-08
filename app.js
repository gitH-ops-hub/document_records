// DOM Elements
const searchInput = document.getElementById('searchInput');
const clearSearch = document.getElementById('clearSearch');
const addNewBtn = document.getElementById('addNewBtn');
const recordsList = document.getElementById('recordsList');
const noRecords = document.getElementById('noRecords');
const modal = document.getElementById('modal');
const viewModal = document.getElementById('viewModal');
const modalTitle = document.getElementById('modalTitle');
const recordForm = document.getElementById('recordForm');
const closeModal = document.getElementById('closeModal');
const closeViewModal = document.getElementById('closeViewModal');
const cancelBtn = document.getElementById('cancelBtn');
const viewContent = document.getElementById('viewContent');
const editFromView = document.getElementById('editFromView');
const deleteFromView = document.getElementById('deleteFromView');

// State
let records = JSON.parse(localStorage.getItem('documentRecords')) || [];
let editingId = null;
let viewingId = null;

// Initialize
renderRecords();
registerServiceWorker();

// Event Listeners
searchInput.addEventListener('input', handleSearch);
clearSearch.addEventListener('click', () => {
  searchInput.value = '';
  renderRecords();
});

addNewBtn.addEventListener('click', () => openModal());
closeModal.addEventListener('click', closeModalHandler);
cancelBtn.addEventListener('click', closeModalHandler);
closeViewModal.addEventListener('click', closeViewModalHandler);

modal.addEventListener('click', (e) => {
  if (e.target === modal) closeModalHandler();
});

viewModal.addEventListener('click', (e) => {
  if (e.target === viewModal) closeViewModalHandler();
});

recordForm.addEventListener('submit', handleSubmit);

editFromView.addEventListener('click', () => {
  closeViewModalHandler();
  const record = records.find(r => r.id === viewingId);
  if (record) openModal(record);
});

deleteFromView.addEventListener('click', () => {
  if (confirm('Are you sure you want to delete this record?')) {
    deleteRecord(viewingId);
    closeViewModalHandler();
  }
});

// Functions
function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

function saveRecords() {
  localStorage.setItem('documentRecords', JSON.stringify(records));
}

function formatDate(dateStr) {
  if (!dateStr) return '';
  const date = new Date(dateStr);
  return date.toLocaleDateString('en-US', { 
    year: 'numeric', 
    month: 'short', 
    day: 'numeric' 
  });
}

function handleSearch() {
  const query = searchInput.value.toLowerCase().trim();
  renderRecords(query);
}

function renderRecords(searchQuery = '') {
  let filtered = records;
  
  if (searchQuery) {
    filtered = records.filter(r => 
      r.fileName.toLowerCase().includes(searchQuery) ||
      (r.regarding && r.regarding.toLowerCase().includes(searchQuery))
    );
  }
  
  // Sort by most recent first
  filtered.sort((a, b) => b.createdAt - a.createdAt);
  
  if (filtered.length === 0) {
    recordsList.innerHTML = '';
    noRecords.style.display = 'block';
    noRecords.textContent = searchQuery 
      ? 'No records match your search.' 
      : 'No records found. Add your first document record!';
    return;
  }
  
  noRecords.style.display = 'none';
  recordsList.innerHTML = filtered.map(record => `
    <div class="record-card" data-id="${record.id}">
      <h3>${escapeHtml(record.fileName)}</h3>
      <div class="meta">
        ${record.fromField ? `<span>📤 ${escapeHtml(record.fromField)}</span>` : ''}
        ${record.toField ? `<span>📥 ${escapeHtml(record.toField)}</span>` : ''}
        ${record.dateField ? `<span>📅 ${formatDate(record.dateField)}</span>` : ''}
        ${record.filedIn ? `<span>📁 ${escapeHtml(record.filedIn)}</span>` : ''}
      </div>
      ${record.regarding ? `<div class="regarding">Re: ${escapeHtml(record.regarding)}</div>` : ''}
    </div>
  `).join('');
  
  // Add click handlers
  document.querySelectorAll('.record-card').forEach(card => {
    card.addEventListener('click', () => {
      const id = card.dataset.id;
      openViewModal(id);
    });
  });
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

function openModal(record = null) {
  editingId = record ? record.id : null;
  modalTitle.textContent = record ? 'Edit Record' : 'Add New Record';
  
  document.getElementById('fileName').value = record?.fileName || '';
  document.getElementById('fromField').value = record?.fromField || '';
  document.getElementById('toField').value = record?.toField || '';
  document.getElementById('dateField').value = record?.dateField || '';
  document.getElementById('regarding').value = record?.regarding || '';
  document.getElementById('remarks').value = record?.remarks || '';
  document.getElementById('filedIn').value = record?.filedIn || '';
  document.getElementById('receivedOn').value = record?.receivedOn || '';
  document.getElementById('receivedFrom').value = record?.receivedFrom || '';
  
  modal.classList.add('active');
  document.getElementById('fileName').focus();
}

function closeModalHandler() {
  modal.classList.remove('active');
  editingId = null;
  recordForm.reset();
}

function openViewModal(id) {
  const record = records.find(r => r.id === id);
  if (!record) return;
  
  viewingId = id;
  
  const fields = [
    { label: 'File Name / Document Name', value: record.fileName },
    { label: 'From', value: record.fromField },
    { label: 'To', value: record.toField },
    { label: 'Date', value: formatDate(record.dateField) },
    { label: 'Regarding', value: record.regarding },
    { label: 'Received From', value: record.receivedFrom },
    { label: 'Received On', value: formatDate(record.receivedOn) },
    { label: 'Filed In', value: record.filedIn },
    { label: 'Remarks', value: record.remarks },
  ];
  
  viewContent.innerHTML = fields.map(f => `
    <div class="field">
      <div class="field-label">${f.label}</div>
      <div class="field-value ${f.value ? '' : 'empty'}">${f.value ? escapeHtml(f.value) : '—'}</div>
    </div>
  `).join('');
  
  viewModal.classList.add('active');
}

function closeViewModalHandler() {
  viewModal.classList.remove('active');
  viewingId = null;
}

function handleSubmit(e) {
  e.preventDefault();
  
  const recordData = {
    fileName: document.getElementById('fileName').value.trim(),
    fromField: document.getElementById('fromField').value.trim(),
    toField: document.getElementById('toField').value.trim(),
    dateField: document.getElementById('dateField').value,
    regarding: document.getElementById('regarding').value.trim(),
    remarks: document.getElementById('remarks').value.trim(),
    filedIn: document.getElementById('filedIn').value.trim(),
    receivedOn: document.getElementById('receivedOn').value,
    receivedFrom: document.getElementById('receivedFrom').value.trim(),
  };
  
  if (editingId) {
    const index = records.findIndex(r => r.id === editingId);
    if (index !== -1) {
      records[index] = { ...records[index], ...recordData };
    }
  } else {
    records.push({
      id: generateId(),
      ...recordData,
      createdAt: Date.now()
    });
  }
  
  saveRecords();
  renderRecords(searchInput.value.toLowerCase().trim());
  closeModalHandler();
}

function deleteRecord(id) {
  records = records.filter(r => r.id !== id);
  saveRecords();
  renderRecords(searchInput.value.toLowerCase().trim());
}

function registerServiceWorker() {
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js')
      .then(() => console.log('Service Worker registered'))
      .catch(err => console.log('SW registration failed:', err));
  }
}
