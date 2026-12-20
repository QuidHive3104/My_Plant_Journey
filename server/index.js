const express = require('express');
const cors = require('cors');
require('dotenv').config();
const supabase = require('./supabaseClient');
//KAN-78
const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// Health check route
app.get('/', (req, res) => {
  res.status(200).json({ message: 'Plant Doctor Backend API is running!' });
});

//KAN-80
// GET /api/plants - Fetch all plants for the E-Garden / Dashboard
app.get('/api/plants', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('plants')
      .select('*');

    if (error) {
      return res.status(400).json({ success: false, error: error.message });
    }

    res.status(200).json({ success: true, data });
  } catch (err) {
    console.error('Server error in GET /api/plants:', err.message);
    res.status(500).json({ success: false, error: 'Internal Server Error' });
  }
});

// POST /api/plants - Add a new plant record
app.post('/api/plants', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('plants')
      .insert([req.body])
      .select();

    if (error) {
      return res.status(400).json({ success: false, error: error.message });
    }

    res.status(201).json({ success: true, data });
  } catch (err) {
    console.error('Server error in POST /api/plants:', err.message);
    res.status(500).json({ success: false, error: 'Internal Server Error' });
  }
});

// POST /api/care-log - Log a watering or care activity
app.post('/api/care-log', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('care_logs')
      .insert([req.body])
      .select();

    if (error) {
      return res.status(400).json({ success: false, error: error.message });
    }

    res.status(201).json({ success: true, data });
  } catch (err) {
    console.error('Server error in POST /api/care-log:', err.message);
    res.status(500).json({ success: false, error: 'Internal Server Error' });
  }
});

//KAN-68
// GET /api/care-logs?plant_id=... - list care history (newest first), optionally for one plant
app.get('/api/care-logs', async (req, res) => {
  try {
    let query = supabase
      .from('care_logs')
      .select('*')
      .order('timestamp', { ascending: false });

    if (req.query.plant_id) {
      query = query.eq('plant_id', req.query.plant_id);
    }

    const { data, error } = await query;

    if (error) {
      return res.status(400).json({ success: false, error: error.message });
    }

    res.status(200).json({ success: true, data });
  } catch (err) {
    console.error('Server error in GET /api/care-logs:', err.message);
    res.status(500).json({ success: false, error: 'Internal Server Error' });
  }
});

//KAN-51
// PATCH /api/plants/:id/diagnosis - Save AI diagnosis result to plants table
app.patch('/api/plants/:id/diagnosis', async (req, res) => {
  try {
    const { id } = req.params;
    const { diagnosis_result, health_status } = req.body;

    if (!diagnosis_result) {
      return res.status(400).json({
        success: false,
        error: 'diagnosis_result is required',
      });
    }

    const { data, error } = await supabase
      .from('plants')
      .update({
        diagnosis_result,
        health_status: health_status || 'Needs Care',
        diagnosed_at: new Date().toISOString(),
      })
      .eq('id', id)
      .select()
      .single();

    if (error) {
      return res.status(400).json({ success: false, error: error.message });
    }

    res.status(200).json({ success: true, data });
  } catch (err) {
    console.error('Server error in PATCH /api/plants/:id/diagnosis:', err.message);
    res.status(500).json({ success: false, error: 'Internal Server Error' });
  }
});

//KAN-68
// DELETE /api/plants/:id - Remove a plant from the garden
app.delete('/api/plants/:id', async (req, res) => {
  try {
    const { id } = req.params;

    // child rows first (their FK to plants has no ON DELETE CASCADE)
    for (const table of ['care_logs', 'reminders', 'diagnoses']) {
      const { error: childErr } = await supabase
        .from(table)
        .delete()
        .eq('plant_id', id);
      if (childErr && !/does not exist|schema cache/i.test(childErr.message)) {
        return res.status(400).json({ success: false, error: childErr.message });
      }
    }

    const { error } = await supabase
      .from('plants')
      .delete()
      .eq('id', id);

    if (error) {
      return res.status(400).json({ success: false, error: error.message });
    }

    res.status(200).json({ success: true });
  } catch (err) {
    console.error('Server error in DELETE /api/plants/:id:', err.message);
    res.status(500).json({ success: false, error: 'Internal Server Error' });
  }
});

//KAN-64
// GET /api/reminders - Fetch care reminders (optionally filtered by plant_id)
app.get('/api/reminders', async (req, res) => {
  try {
    const { plant_id } = req.query;
    let query = supabase
      .from('care_reminders')
      .select('*')
      .order('next_due_date', { ascending: true });

    if (plant_id) {
      query = query.eq('plant_id', plant_id);
    }

    const { data, error } = await query;

    if (error) {
      return res.status(400).json({ success: false, error: error.message });
    }

    res.status(200).json({ success: true, data: data || [] });
  } catch (err) {
    console.error('Server error in GET /api/reminders:', err.message);
    res.status(500).json({ success: false, error: 'Internal Server Error' });
  }
});

// POST /api/reminders - Create a new care reminder
app.post('/api/reminders', async (req, res) => {
  try {
    const { plant_id, task_type, frequency, next_due_date, is_active = true } = req.body;

    if (!plant_id || !task_type || !frequency || !next_due_date) {
      return res.status(400).json({
        success: false,
        error: 'plant_id, task_type, frequency, and next_due_date are required',
      });
    }

    const { data, error } = await supabase
      .from('care_reminders')
      .insert([{ plant_id, task_type, frequency, next_due_date, is_active }])
      .select()
      .single();

    if (error) {
      return res.status(400).json({ success: false, error: error.message });
    }

    res.status(201).json({ success: true, data });
  } catch (err) {
    console.error('Server error in POST /api/reminders:', err.message);
    res.status(500).json({ success: false, error: 'Internal Server Error' });
  }
});

// PATCH /api/reminders/:id - Toggle active/paused or update a reminder
app.patch('/api/reminders/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { task_type, frequency, next_due_date, is_active } = req.body;

    const updates = {};
    if (task_type !== undefined) updates.task_type = task_type;
    if (frequency !== undefined) updates.frequency = frequency;
    if (next_due_date !== undefined) updates.next_due_date = next_due_date;
    if (is_active !== undefined) updates.is_active = is_active;

    const { data, error } = await supabase
      .from('care_reminders')
      .update(updates)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      return res.status(400).json({ success: false, error: error.message });
    }

    res.status(200).json({ success: true, data });
  } catch (err) {
    console.error('Server error in PATCH /api/reminders/:id:', err.message);
    res.status(500).json({ success: false, error: 'Internal Server Error' });
  }
});

// DELETE /api/reminders/:id - Delete a care reminder
app.delete('/api/reminders/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const { error } = await supabase
      .from('care_reminders')
      .delete()
      .eq('id', id);

    if (error) {
      return res.status(400).json({ success: false, error: error.message });
    }

    res.status(200).json({ success: true });
  } catch (err) {
    console.error('Server error in DELETE /api/reminders/:id:', err.message);
    res.status(500).json({ success: false, error: 'Internal Server Error' });
  }
});

//KAN-87
// 404 handler for unknown API routes (KAN-87)
app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: `Route ${req.originalUrl} not found`,
  });
});

// Global error-handling middleware (KAN-87)
app.use((err, req, res, next) => {
  console.error('Unhandled server error:', err.stack);
  res.status(err.status || 500).json({
    success: false,
    error: err.message || 'Internal Server Error',
  });
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});