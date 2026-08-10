document.addEventListener('DOMContentLoaded', () => {
  // DOM Elements
  const appTableBody = document.getElementById('appTableBody');
  const searchInput = document.getElementById('searchInput');
  const sortSelect = document.getElementById('sortSelect');
  const filterBtns = document.querySelectorAll('.filter-btn');
  
  // Stats Elements
  const statTotal = document.getElementById('statTotal');
  const statInterview = document.getElementById('statInterview');
  const statOffered = document.getElementById('statOffered');
  const statRejected = document.getElementById('statRejected');

  // Modal & Form Elements
  const appModal = document.getElementById('appModal');
  const modalTitle = document.getElementById('modalTitle');
  const appForm = document.getElementById('appForm');
  const appIdInput = document.getElementById('appId');
  const companyInput = document.getElementById('company');
  const positionInput = document.getElementById('position');
  const appliedDateInput = document.getElementById('applied_date');
  const statusSelect = document.getElementById('status');
  const interviewDateInput = document.getElementById('interview_date');
  const startDateInput = document.getElementById('start_date');
  const notesInput = document.getElementById('notes');

  // View Switcher Elements
  const tabTableView = document.getElementById('tabTableView');
  const tabCalendarView = document.getElementById('tabCalendarView');
  const tableViewContainer = document.getElementById('tableView');
  const calendarViewContainer = document.getElementById('calendarView');

  // Calendar Elements
  const calTitle = document.getElementById('calTitle');
  const calGridBody = document.getElementById('calGridBody');
  const calPrevBtn = document.getElementById('calPrevBtn');
  const calTodayBtn = document.getElementById('calTodayBtn');
  const calNextBtn = document.getElementById('calNextBtn');
  let currentCalDate = new Date();

  const btnOpenAddModal = document.getElementById('btnOpenAddModal');
  const btnCloseModal = document.getElementById('btnCloseModal');
  const btnCancelModal = document.getElementById('btnCancelModal');
  
  // Quick Add Row Inputs
  const quickCompany = document.getElementById('quickCompany');
  const quickPosition = document.getElementById('quickPosition');
  const quickAppliedDate = document.getElementById('quickAppliedDate');
  const quickStatus = document.getElementById('quickStatus');
  const quickInterviewDate = document.getElementById('quickInterviewDate');
  const quickStartDate = document.getElementById('quickStartDate');
  const quickNotes = document.getElementById('quickNotes');
  const btnQuickAdd = document.getElementById('btnQuickAdd');

  // Export / Import
  const btnExport = document.getElementById('btnExport');
  const btnImport = document.getElementById('btnImport');
  const importFileInput = document.getElementById('importFileInput');
  const importModal = document.getElementById('importModal');
  const btnCloseImportModal = document.getElementById('btnCloseImportModal');
  const btnCancelImportModal = document.getElementById('btnCancelImportModal');
  const importTabFile = document.getElementById('importTabFile');
  const importTabPaste = document.getElementById('importTabPaste');
  const importPaneFile = document.getElementById('importPaneFile');
  const importPanePaste = document.getElementById('importPanePaste');
  const btnChooseFile = document.getElementById('btnChooseFile');
  const importFileName = document.getElementById('importFileName');
  const importJsonText = document.getElementById('importJsonText');
  const btnSubmitImportPaste = document.getElementById('btnSubmitImportPaste');

  // State
  let currentFilter = 'ALL';
  let currentSearch = '';
  let currentSort = 'newest';
  let applicationsData = [];

  // Set default today date for quick add
  const today = new Date().toISOString().split('T')[0];
  if (quickAppliedDate) quickAppliedDate.value = today;
  if (appliedDateInput) appliedDateInput.value = today;

  // Status mapping helper
  const STATUS_CONFIG = {
    APPLIED: { label: 'Đã nộp CV', class: 'status-APPLIED', icon: '🟡' },
    INTERVIEW: { label: 'Phỏng vấn', class: 'status-INTERVIEW', icon: '🟣' },
    OFFERED: { label: 'Nhận Offer', class: 'status-OFFERED', icon: '🟢' },
    REJECTED: { label: 'Bị từ chối', class: 'status-REJECTED', icon: '🔴' },
    WITHDRAWN: { label: 'Đã hủy', class: 'status-WITHDRAWN', icon: '⚪' }
  };

  // Fetch Stats
  async function fetchStats() {
    try {
      const res = await fetch('/api/stats');
      const json = await res.json();
      if (json.success) {
        const { total, byStatus } = json.data;
        statTotal.textContent = total;
        statInterview.textContent = byStatus.INTERVIEW || 0;
        statOffered.textContent = byStatus.OFFERED || 0;
        statRejected.textContent = byStatus.REJECTED || 0;
      }
    } catch (err) {
      console.error('Error fetching stats:', err);
    }
  }

  // Fetch Applications & Render
  async function fetchApplications() {
    try {
      const queryParams = new URLSearchParams({
        status: currentFilter,
        search: currentSearch,
        sort: currentSort
      });

      const res = await fetch(`/api/applications?${queryParams}`);
      const json = await res.json();

      if (json.success) {
        applicationsData = json.data;
        renderTable(applicationsData);
        renderCalendar();
      }
    } catch (err) {
      console.error('Error fetching applications:', err);
    }
  }

  // Format Date dd/mm/yyyy
  function formatDate(dateStr) {
    if (!dateStr) return '-';
    // If it's YYYY-MM-DD
    const parts = dateStr.split('-');
    if (parts.length === 3) {
      return `${parts[2]}/${parts[1]}/${parts[0]}`;
    }
    return dateStr;
  }

  // Render Table
  function renderTable(apps) {
    // Preserve quick add row
    const quickAddHtml = document.querySelector('.quick-add-row').outerHTML;
    
    if (apps.length === 0) {
      appTableBody.innerHTML = quickAddHtml + `
        <tr>
          <td colspan="7">
            <div class="empty-state">
              <div style="font-size: 2.5rem;">📭</div>
              <p>Chưa có dữ liệu nộp CV nào phù hợp với bộ lọc</p>
            </div>
          </td>
        </tr>
      `;
      rebindQuickAddEvents();
      return;
    }

    let rowsHtml = apps.map(app => {
      const statusObj = STATUS_CONFIG[app.status] || STATUS_CONFIG.APPLIED;
      
      return `
        <tr data-id="${app.id}">
          <td class="company-cell">${escapeHtml(app.company)}</td>
          <td class="position-cell">${escapeHtml(app.position || '-')}</td>
          <td>${formatDate(app.applied_date)}</td>
          <td>
            <select class="table-select inline-status-select ${statusObj.class}" data-id="${app.id}" style="font-weight: 600;">
              <option value="APPLIED" ${app.status === 'APPLIED' ? 'selected' : ''}>🟡 Đã nộp CV</option>
              <option value="INTERVIEW" ${app.status === 'INTERVIEW' ? 'selected' : ''}>🟣 Phỏng vấn</option>
              <option value="OFFERED" ${app.status === 'OFFERED' ? 'selected' : ''}>🟢 Nhận Offer</option>
              <option value="REJECTED" ${app.status === 'REJECTED' ? 'selected' : ''}>🔴 Bị từ chối</option>
              <option value="WITHDRAWN" ${app.status === 'WITHDRAWN' ? 'selected' : ''}>⚪ Đã hủy</option>
            </select>
          </td>
          <td>${escapeHtml(app.interview_date || '-')}</td>
          <td>${formatDate(app.start_date)}</td>
          <td class="notes-cell" title="${escapeHtml(app.notes || '')}">${escapeHtml(app.notes || '-')}</td>
          <td style="text-align: center;">
            <div class="actions-cell" style="justify-content: center;">
              <button class="btn btn-outline btn-edit" data-id="${app.id}" style="padding: 0.25rem 0.5rem; font-size: 0.8rem;" title="Chỉnh sửa">
                ✏️
              </button>
              <button class="btn btn-danger btn-delete" data-id="${app.id}" style="padding: 0.25rem 0.5rem; font-size: 0.8rem;" title="Xóa">
                🗑️
              </button>
            </div>
          </td>
        </tr>
      `;
    }).join('');

    appTableBody.innerHTML = quickAddHtml + rowsHtml;
    rebindQuickAddEvents();
    bindRowEvents();
  }

  // Escape HTML to prevent XSS
  function escapeHtml(str) {
    if (!str) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  // Bind Events for Quick Add
  function rebindQuickAddEvents() {
    const btnAdd = document.getElementById('btnQuickAdd');
    if (btnAdd) {
      btnAdd.onclick = handleQuickAdd;
    }

    const inputs = [
      document.getElementById('quickCompany'),
      document.getElementById('quickPosition'),
      document.getElementById('quickInterviewDate'),
      document.getElementById('quickNotes')
    ];

    inputs.forEach(input => {
      if (input) {
        input.onkeypress = (e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            handleQuickAdd();
          }
        };
      }
    });
  }

  // Handle Quick Add
  async function handleQuickAdd() {
    const company = document.getElementById('quickCompany').value.trim();
    const position = document.getElementById('quickPosition').value.trim();
    const applied_date = document.getElementById('quickAppliedDate').value;
    const status = document.getElementById('quickStatus').value;
    const interview_date = document.getElementById('quickInterviewDate').value.trim();
    const start_date = document.getElementById('quickStartDate').value;
    const notes = document.getElementById('quickNotes').value.trim();

    if (!company) {
      alert('Vui lòng nhập tên Công Ty!');
      document.getElementById('quickCompany').focus();
      return;
    }

    try {
      const res = await fetch('/api/applications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ company, position, applied_date, status, interview_date, start_date, notes })
      });
      const json = await res.json();

      if (json.success) {
        // Clear quick inputs
        document.getElementById('quickCompany').value = '';
        document.getElementById('quickPosition').value = '';
        document.getElementById('quickInterviewDate').value = '';
        document.getElementById('quickStartDate').value = '';
        document.getElementById('quickNotes').value = '';
        document.getElementById('quickCompany').focus();

        // Refresh data
        await fetchApplications();
        await fetchStats();
      } else {
        alert(json.message || 'Lỗi thêm dữ liệu');
      }
    } catch (err) {
      console.error(err);
      alert('Lỗi kết nối tới máy chủ');
    }
  }

  // Bind Events for Row Items (Edit, Delete, Inline Status Change)
  function bindRowEvents() {
    // Inline Status Change
    document.querySelectorAll('.inline-status-select').forEach(select => {
      select.addEventListener('change', async (e) => {
        const id = e.target.getAttribute('data-id');
        const newStatus = e.target.value;

        try {
          const res = await fetch(`/api/applications/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ status: newStatus })
          });
          const json = await res.json();
          if (json.success) {
            await fetchApplications();
            await fetchStats();
          }
        } catch (err) {
          console.error('Error updating status:', err);
        }
      });
    });

    // Edit Button
    document.querySelectorAll('.btn-edit').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const id = btn.getAttribute('data-id');
        const app = applicationsData.find(a => a.id == id);
        if (app) {
          openEditModal(app);
        }
      });
    });

    // Delete Button
    document.querySelectorAll('.btn-delete').forEach(btn => {
      btn.addEventListener('click', async (e) => {
        const id = btn.getAttribute('data-id');
        const app = applicationsData.find(a => a.id == id);
        if (confirm(`Bạn có chắc chắn muốn xóa lượt apply vào "${app.company}"?`)) {
          try {
            const res = await fetch(`/api/applications/${id}`, { method: 'DELETE' });
            const json = await res.json();
            if (json.success) {
              await fetchApplications();
              await fetchStats();
            }
          } catch (err) {
            console.error('Error deleting application:', err);
          }
        }
      });
    });
  }

  // Open Modal for Add / Edit
  function openAddModal() {
    modalTitle.textContent = 'Thêm Lượt Apply Mới';
    appForm.reset();
    appIdInput.value = '';
    appliedDateInput.value = today;
    statusSelect.value = 'APPLIED';
    appModal.classList.add('show');
    companyInput.focus();
  }

  function openEditModal(app) {
    modalTitle.textContent = `Chỉnh sửa: ${app.company}`;
    appIdInput.value = app.id;
    companyInput.value = app.company;
    positionInput.value = app.position || '';
    appliedDateInput.value = app.applied_date || today;
    statusSelect.value = app.status || 'APPLIED';
    interviewDateInput.value = app.interview_date || '';
    notesInput.value = app.notes || '';
    appModal.classList.add('show');
  }

  function closeModal() {
    appModal.classList.remove('show');
  }

  // Modal Submit Form
  appForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = appIdInput.value;
    const data = {
      company: companyInput.value.trim(),
      position: positionInput.value.trim(),
      applied_date: appliedDateInput.value,
      status: statusSelect.value,
      interview_date: interviewDateInput.value.trim(),
      start_date: startDateInput.value,
      notes: notesInput.value.trim()
    };

    const url = id ? `/api/applications/${id}` : '/api/applications';
    const method = id ? 'PUT' : 'POST';

    try {
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
      const json = await res.json();

      if (json.success) {
        closeModal();
        await fetchApplications();
        await fetchStats();
      } else {
        alert(json.message || 'Có lỗi xảy ra');
      }
    } catch (err) {
      console.error(err);
      alert('Không thể kết nối máy chủ');
    }
  });

  // Render Calendar View
  function renderCalendar() {
    if (!calGridBody || !calTitle) return;

    const year = currentCalDate.getFullYear();
    const month = currentCalDate.getMonth(); // 0-11

    const monthNames = ['Tháng 01', 'Tháng 02', 'Tháng 03', 'Tháng 04', 'Tháng 05', 'Tháng 06', 'Tháng 07', 'Tháng 08', 'Tháng 09', 'Tháng 10', 'Tháng 11', 'Tháng 12'];
    calTitle.textContent = `${monthNames[month]} / ${year}`;

    const firstDayIndex = new Date(year, month, 1).getDay(); // 0 is Sun
    const startDayOffset = (firstDayIndex === 0 ? 6 : firstDayIndex - 1);
    
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const daysInPrevMonth = new Date(year, month, 0).getDate();

    const todayStr = new Date().toISOString().split('T')[0];

    // Map events by date YYYY-MM-DD
    const eventsByDate = {};

    applicationsData.forEach(app => {
      // 1. Phỏng vấn
      if (app.interview_date) {
        const match = app.interview_date.match(/\d{4}-\d{2}-\d{2}/);
        const dateKey = match ? match[0] : null;
        if (dateKey) {
          if (!eventsByDate[dateKey]) eventsByDate[dateKey] = [];
          eventsByDate[dateKey].push({
            type: 'interview',
            title: `🟣 ${app.company}`,
            app
          });
        }
      }

      // 2. Start Date
      if (app.start_date) {
        const dateKey = app.start_date;
        if (!eventsByDate[dateKey]) eventsByDate[dateKey] = [];
        eventsByDate[dateKey].push({
          type: 'start',
          title: `🟢 Start: ${app.company}`,
          app
        });
      }

      // 3. Applied Date
      if (app.applied_date) {
        const dateKey = app.applied_date;
        if (!eventsByDate[dateKey]) eventsByDate[dateKey] = [];
        eventsByDate[dateKey].push({
          type: 'applied',
          title: `🟡 Apply: ${app.company}`,
          app
        });
      }
    });

    let cellsHtml = '';

    // Prev month days
    for (let i = startDayOffset; i > 0; i--) {
      const dayNum = daysInPrevMonth - i + 1;
      cellsHtml += `<div class="calendar-day-cell other-month"><div class="day-number">${dayNum}</div></div>`;
    }

    // Current month days
    for (let day = 1; day <= daysInMonth; day++) {
      const monthStr = String(month + 1).padStart(2, '0');
      const dayStr = String(day).padStart(2, '0');
      const dateKey = `${year}-${monthStr}-${dayStr}`;
      const isToday = dateKey === todayStr;

      const dayEvents = eventsByDate[dateKey] || [];

      let eventsHtml = dayEvents.map(evt => {
        return `
          <div class="calendar-event-chip event-type-${evt.type}" data-id="${evt.app.id}" title="${evt.title} - ${evt.app.position || ''}">
            ${evt.title}
          </div>
        `;
      }).join('');

      cellsHtml += `
        <div class="calendar-day-cell ${isToday ? 'is-today' : ''}">
          <div class="day-header-row">
            <span class="day-number">${day}</span>
          </div>
          <div class="events-list">
            ${eventsHtml}
          </div>
        </div>
      `;
    }

    // Next month padding
    const totalCells = startDayOffset + daysInMonth;
    const remainingCells = (totalCells > 35 ? 42 : 35) - totalCells;
    for (let i = 1; i <= remainingCells; i++) {
      cellsHtml += `<div class="calendar-day-cell other-month"><div class="day-number">${i}</div></div>`;
    }

    calGridBody.innerHTML = cellsHtml;

    // Click event chip
    calGridBody.querySelectorAll('.calendar-event-chip').forEach(chip => {
      chip.addEventListener('click', (e) => {
        e.stopPropagation();
        const id = chip.getAttribute('data-id');
        const app = applicationsData.find(a => a.id == id);
        if (app) openEditModal(app);
      });
    });
  }

  // Calendar Navigation
  if (calPrevBtn) {
    calPrevBtn.onclick = () => {
      currentCalDate.setMonth(currentCalDate.getMonth() - 1);
      renderCalendar();
    };
  }

  if (calNextBtn) {
    calNextBtn.onclick = () => {
      currentCalDate.setMonth(currentCalDate.getMonth() + 1);
      renderCalendar();
    };
  }

  if (calTodayBtn) {
    calTodayBtn.onclick = () => {
      currentCalDate = new Date();
      renderCalendar();
    };
  }

  // View Switcher Tabs
  if (tabTableView && tabCalendarView) {
    tabTableView.onclick = () => {
      tabTableView.classList.add('active');
      tabCalendarView.classList.remove('active');
      tableViewContainer.style.display = 'block';
      calendarViewContainer.style.display = 'none';
    };

    tabCalendarView.onclick = () => {
      tabCalendarView.classList.add('active');
      tabTableView.classList.remove('active');
      tableViewContainer.style.display = 'none';
      calendarViewContainer.style.display = 'block';
      renderCalendar();
    };
  }

  // Event Listeners for Filters
  filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      filterBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      currentFilter = btn.getAttribute('data-status');
      fetchApplications();
    });
  });

  // Search Input Debounce
  let searchTimeout = null;
  searchInput.addEventListener('input', (e) => {
    clearTimeout(searchTimeout);
    searchTimeout = setTimeout(() => {
      currentSearch = e.target.value.trim();
      fetchApplications();
    }, 300);
  });

  // Sort Select
  sortSelect.addEventListener('change', (e) => {
    currentSort = e.target.value;
    fetchApplications();
  });

  // Modal triggers
  btnOpenAddModal.onclick = openAddModal;
  btnCloseModal.onclick = closeModal;
  btnCancelModal.onclick = closeModal;

  appModal.addEventListener('click', (e) => {
    if (e.target === appModal) closeModal();
  });

  // Export to CSV
  btnExport.addEventListener('click', () => {
    if (applicationsData.length === 0) {
      alert('Không có dữ liệu để xuất file');
      return;
    }

    const headers = ['ID', 'Tên Công Ty', 'Vị Trí', 'Ngày Apply', 'Trạng Thái', 'Ngày Phỏng Vấn', 'Ghi Chú'];
    const csvRows = [headers.join(',')];

    applicationsData.forEach(app => {
      const row = [
        app.id,
        `"${(app.company || '').replace(/"/g, '""')}"`,
        `"${(app.position || '').replace(/"/g, '""')}"`,
        `"${app.applied_date || ''}"`,
        `"${app.status || ''}"`,
        `"${(app.interview_date || '').replace(/"/g, '""')}"`,
        `"${(app.notes || '').replace(/"/g, '""')}"`
      ];
      csvRows.push(row.join(','));
    });

    const csvContent = '\uFEFF' + csvRows.join('\n'); // Add BOM for Excel UTF-8 support
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `CV_Applications_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  });

  // Import JSON / CSV
  const normalizeImportItems = (parsed) => {
    if (Array.isArray(parsed)) return parsed;
    if (parsed && Array.isArray(parsed.items)) return parsed.items;
    return [];
  };

  const submitImportItems = async (items) => {
    if (!Array.isArray(items) || items.length === 0) {
      alert('Không tìm thấy dữ liệu hợp lệ để nhập');
      return;
    }
    try {
      const res = await fetch('/api/applications/batch-import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items })
      });
      const json = await res.json();
      alert(json.message);
      closeImportModal();
      fetchApplications();
      fetchStats();
    } catch (err) {
      alert('Lỗi nhập dữ liệu: ' + err.message);
    }
  };

  const switchImportTab = (tab) => {
    const isFile = tab === 'file';
    importTabFile.classList.toggle('active', isFile);
    importTabPaste.classList.toggle('active', !isFile);
    importPaneFile.style.display = isFile ? 'block' : 'none';
    importPanePaste.style.display = isFile ? 'none' : 'block';
    btnSubmitImportPaste.style.display = isFile ? 'none' : 'inline-flex';
  };

  const openImportModal = () => {
    importModal.classList.add('show');
    switchImportTab('file');
  };

  const closeImportModal = () => {
    importModal.classList.remove('show');
    importJsonText.value = '';
    importFileName.textContent = '';
    importFileInput.value = '';
  };

  btnImport.addEventListener('click', openImportModal);
  btnCloseImportModal.addEventListener('click', closeImportModal);
  btnCancelImportModal.addEventListener('click', closeImportModal);
  importModal.addEventListener('click', (e) => {
    if (e.target === importModal) closeImportModal();
  });

  importTabFile.addEventListener('click', () => switchImportTab('file'));
  importTabPaste.addEventListener('click', () => switchImportTab('paste'));

  btnChooseFile.addEventListener('click', () => {
    importFileInput.click();
  });

  importFileInput.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;
    importFileName.textContent = `Đã chọn: ${file.name}`;

    const reader = new FileReader();
    reader.onload = async (evt) => {
      try {
        const text = evt.target.result;
        let items = [];

        if (file.name.endsWith('.json')) {
          items = normalizeImportItems(JSON.parse(text));
        } else if (file.name.endsWith('.csv')) {
          // Simple CSV Parser
          const lines = text.split('\n').map(l => l.trim()).filter(l => l);
          if (lines.length > 1) {
            for (let i = 1; i < lines.length; i++) {
              const cols = lines[i].split(',').map(c => c.replace(/^"|"$/g, '').replace(/""/g, '"'));
              if (cols.length >= 2) {
                items.push({
                  company: cols[1] || cols[0],
                  position: cols[2] || '',
                  applied_date: cols[3] || today,
                  status: cols[4] || 'APPLIED',
                  interview_date: cols[5] || '',
                  notes: cols[6] || ''
                });
              }
            }
          }
        }

        await submitImportItems(items);
      } catch (err) {
        alert('Lỗi đọc file: ' + err.message);
        importFileInput.value = '';
      }
    };
    reader.readAsText(file);
  });

  btnSubmitImportPaste.addEventListener('click', async () => {
    const text = importJsonText.value.trim();
    if (!text) {
      alert('Vui lòng dán dữ liệu JSON trước khi nhập');
      return;
    }
    try {
      const items = normalizeImportItems(JSON.parse(text));
      await submitImportItems(items);
    } catch (err) {
      alert('JSON không hợp lệ: ' + err.message);
    }
  });

  // Initial Load
  fetchStats();
  fetchApplications();
});
