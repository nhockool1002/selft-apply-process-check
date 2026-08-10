const express = require('express');
const router = express.Router();
const db = require('./db');

// Helper to wrap db queries in Promises
const queryAll = (sql, params = []) => {
  return new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => {
      if (err) reject(err);
      else resolve(rows);
    });
  });
};

const queryGet = (sql, params = []) => {
  return new Promise((resolve, reject) => {
    db.get(sql, params, (err, row) => {
      if (err) reject(err);
      else resolve(row);
    });
  });
};

const queryRun = (sql, params = []) => {
  return new Promise((resolve, reject) => {
    db.run(sql, params, function (err) {
      if (err) reject(err);
      else resolve({ lastID: this.lastID, changes: this.changes });
    });
  });
};

// GET /api/applications - List with search & filter
router.get('/applications', async (req, res) => {
  try {
    const { search, status, sort } = req.query;
    let sql = 'SELECT * FROM applications WHERE 1=1';
    const params = [];

    if (status && status !== 'ALL') {
      sql += ' AND status = ?';
      params.push(status);
    }

    if (search) {
      sql += ' AND (company LIKE ? OR position LIKE ? OR notes LIKE ?)';
      const term = `%${search}%`;
      params.push(term, term, term);
    }

    if (sort === 'oldest') {
      sql += ' ORDER BY applied_date ASC, id ASC';
    } else if (sort === 'company') {
      sql += ' ORDER BY company ASC';
    } else {
      // Default newest first
      sql += ' ORDER BY applied_date DESC, id DESC';
    }

    const applications = await queryAll(sql, params);
    res.json({ success: true, data: applications });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// GET /api/stats - Statistical Summary
router.get('/stats', async (req, res) => {
  try {
    const totalRow = await queryGet('SELECT COUNT(*) AS total FROM applications');
    const statusRows = await queryAll('SELECT status, COUNT(*) AS count FROM applications GROUP BY status');

    const statusCounts = {
      APPLIED: 0,
      INTERVIEW: 0,
      OFFERED: 0,
      REJECTED: 0,
      WITHDRAWN: 0
    };

    statusRows.forEach(row => {
      if (statusCounts[row.status] !== undefined) {
        statusCounts[row.status] = row.count;
      }
    });

    res.json({
      success: true,
      data: {
        total: totalRow.total || 0,
        byStatus: statusCounts
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// GET /api/applications/:id - Single record
router.get('/applications/:id', async (req, res) => {
  try {
    const app = await queryGet('SELECT * FROM applications WHERE id = ?', [req.params.id]);
    if (!app) {
      return res.status(404).json({ success: false, message: 'Application not found' });
    }
    res.json({ success: true, data: app });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// POST /api/applications - Add new application
router.post('/applications', async (req, res) => {
  try {
    const { company, position, applied_date, status, interview_date, start_date, notes } = req.body;

    if (!company || !company.trim()) {
      return res.status(400).json({ success: false, message: 'Tên công ty là bắt buộc' });
    }

    const appliedDateFinal = applied_date || new Date().toISOString().split('T')[0];
    const statusFinal = status || 'APPLIED';

    const result = await queryRun(
      `INSERT INTO applications (company, position, applied_date, status, interview_date, start_date, notes, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)`,
      [company.trim(), (position || '').trim(), appliedDateFinal, statusFinal, interview_date || '', start_date || '', notes || '']
    );

    const newApp = await queryGet('SELECT * FROM applications WHERE id = ?', [result.lastID]);
    res.status(201).json({ success: true, data: newApp, message: 'Đã thêm lượt apply mới thành công' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// PUT /api/applications/:id - Update application
router.put('/applications/:id', async (req, res) => {
  try {
    const { company, position, applied_date, status, interview_date, start_date, notes } = req.body;
    const { id } = req.params;

    const existing = await queryGet('SELECT * FROM applications WHERE id = ?', [id]);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy ứng tuyển này' });
    }

    const updatedCompany = company !== undefined ? company.trim() : existing.company;
    const updatedPosition = position !== undefined ? position.trim() : existing.position;
    const updatedAppliedDate = applied_date !== undefined ? applied_date : existing.applied_date;
    const updatedStatus = status !== undefined ? status : existing.status;
    const updatedInterviewDate = interview_date !== undefined ? interview_date : existing.interview_date;
    const updatedStartDate = start_date !== undefined ? start_date : existing.start_date;
    const updatedNotes = notes !== undefined ? notes : existing.notes;

    await queryRun(
      `UPDATE applications 
       SET company = ?, position = ?, applied_date = ?, status = ?, interview_date = ?, start_date = ?, notes = ?, updated_at = CURRENT_TIMESTAMP
       WHERE id = ?`,
      [updatedCompany, updatedPosition, updatedAppliedDate, updatedStatus, updatedInterviewDate, updatedStartDate, updatedNotes, id]
    );

    const updatedApp = await queryGet('SELECT * FROM applications WHERE id = ?', [id]);
    res.json({ success: true, data: updatedApp, message: 'Đã cập nhật thành công' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// DELETE /api/applications/:id - Delete application
router.delete('/applications/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const result = await queryRun('DELETE FROM applications WHERE id = ?', [id]);

    if (result.changes === 0) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy mục cần xóa' });
    }

    res.json({ success: true, message: 'Đã xóa mục thành công' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// POST /api/applications/batch-import - Import array of applications
router.post('/applications/batch-import', async (req, res) => {
  try {
    const { items } = req.body;
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ success: false, message: 'Dữ liệu import không hợp lệ' });
    }

    let count = 0;
    for (const item of items) {
      if (item.company && item.company.trim()) {
        await queryRun(
          `INSERT INTO applications (company, position, applied_date, status, interview_date, start_date, notes)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
          [
            item.company.trim(),
            item.position || '',
            item.applied_date || new Date().toISOString().split('T')[0],
            item.status || 'APPLIED',
            item.interview_date || '',
            item.start_date || '',
            item.notes || ''
          ]
        );
        count++;
      }
    }

    res.json({ success: true, message: `Đã nhập thành công ${count} mục` });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
