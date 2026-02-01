const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const Note = require('../models/Note');
const User = require('../models/User');
const authenticateToken = require('../middleware/auth');

// Create a Single Note
router.post('/notes', authenticateToken, async (req, res) => {
  try {
    const userId = req.userId;
    const { title, content } = req.body;

    const note = new Note({
      title,
      content,
      userId
    });

    await note.save();
    res.status(201).json({ message: 'Note created' });
  } catch (error) {
    if (error.name === 'ValidationError') {
      return res.status(400).json({ message: error.message });
    }
    res.status(500).json({ message: error.message });
  }
});

// Update a single Note by its id
router.patch('/notes/:noteId', authenticateToken, async (req, res) => {
  try {
    const userId = req.userId;
    const { noteId } = req.params;
    const { title, content } = req.body;

    const note = await Note.findById(noteId);
    if (!note) {
      return res.status(404).json({ message: 'Note not found' });
    }

    // Check if user is the owner
    if (note.userId.toString() !== userId) {
      return res.status(403).json({ message: 'You are not the owner' });
    }

    // Update note
    if (title) note.title = title;
    if (content) note.content = content;
    note.updatedAt = new Date();

    await note.save();

    res.json({
      message: 'updated',
      note: {
        id: note._id,
        title: note.title,
        content: note.content,
        userId: note.userId,
        createdAt: note.createdAt,
        updatedAt: note.updatedAt
      }
    });
  } catch (error) {
    if (error.name === 'ValidationError') {
      return res.status(400).json({ message: error.message });
    }
    res.status(500).json({ message: error.message });
  }
});

// Replace the entire note document with the new data provided in the request body
router.put('/notes/replace/:noteId', authenticateToken, async (req, res) => {
  try {
    const userId = req.userId;
    const { noteId } = req.params;
    const { title, content, userId: newUserId } = req.body;

    const note = await Note.findById(noteId);
    if (!note) {
      return res.status(404).json({ message: 'Note not found' });
    }

    // Check if user is the owner
    if (note.userId.toString() !== userId) {
      return res.status(403).json({ message: 'You are not the owner' });
    }

    // Replace entire document
    note.title = title;
    note.content = content;
    if (newUserId) note.userId = newUserId;
    note.updatedAt = new Date();

    await note.save();

    res.json({
      id: note._id,
      title: note.title,
      content: note.content,
      userId: note.userId,
      createdAt: note.createdAt,
      updatedAt: note.updatedAt
    });
  } catch (error) {
    if (error.name === 'ValidationError') {
      return res.status(400).json({ message: error.message });
    }
    res.status(500).json({ message: error.message });
  }
});

// Updates the title of all notes created by a logged-in user
router.patch('/notes/all', authenticateToken, async (req, res) => {
  try {
    const userId = req.userId;
    const { title } = req.body;

    const result = await Note.updateMany(
      { userId },
      { title, updatedAt: new Date() }
    );

    if (result.matchedCount === 0) {
      return res.status(404).json({ message: 'No note found' });
    }

    res.json({ message: 'All notes updated' });
  } catch (error) {
    if (error.name === 'ValidationError') {
      return res.status(400).json({ message: error.message });
    }
    res.status(500).json({ message: error.message });
  }
});

// Delete a single Note by its id and return the deleted note
router.delete('/notes/:noteId', authenticateToken, async (req, res) => {
  try {
    const userId = req.userId;
    const { noteId } = req.params;

    const note = await Note.findById(noteId);
    if (!note) {
      return res.status(404).json({ message: 'Note not found' });
    }

    // Check if user is the owner
    if (note.userId.toString() !== userId) {
      return res.status(403).json({ message: 'You are not the owner' });
    }

    await Note.findByIdAndDelete(noteId);

    res.json({
      message: 'deleted',
      note: {
        id: note._id,
        title: note.title,
        content: note.content,
        userId: note.userId,
        createdAt: note.createdAt,
        updatedAt: note.updatedAt
      }
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get a note by its id
router.get('/notes/:id', authenticateToken, async (req, res) => {
  try {
    const userId = req.userId;
    const { id } = req.params;

    const note = await Note.findById(id);
    if (!note) {
      return res.status(404).json({ message: 'Note not found' });
    }

    // Check if user is the owner
    if (note.userId.toString() !== userId) {
      return res.status(403).json({ message: 'You are not the owner' });
    }

    res.json({
      id: note._id,
      title: note.title,
      content: note.content,
      userId: note.userId,
      createdAt: note.createdAt,
      updatedAt: note.updatedAt
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get a note for logged-in user by its content
router.get('/notes/note-by-content', authenticateToken, async (req, res) => {
  try {
    const userId = req.userId;
    const { content } = req.query;

    const note = await Note.findOne({ userId, content });
    if (!note) {
      return res.status(404).json({ message: 'No note found' });
    }

    res.json({
      id: note._id,
      title: note.title,
      content: note.content,
      userId: note.userId,
      createdAt: note.createdAt,
      updatedAt: note.updatedAt
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Retrieve a paginated list of notes for the logged-in user, sorted by 'createdAt' in descending order
router.get('/notes/paginate-sort', authenticateToken, async (req, res) => {
  try {
    const userId = req.userId;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    const notes = await Note.find({ userId })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    res.json(notes.map(note => ({
      id: note._id,
      title: note.title,
      content: note.content,
      userId: note.userId,
      createdAt: note.createdAt,
      updatedAt: note.updatedAt
    })));
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Retrieves all notes for the logged-in user with user information
router.get('/notes/note-with-user', authenticateToken, async (req, res) => {
  try {
    const userId = req.userId;

    const notes = await Note.find({ userId })
      .select('title userId createdAt')
      .populate('userId', 'email')
      .lean();

    const formattedNotes = notes.map(note => ({
      _id: note._id,
      title: note.title,
      userId: {
        email: note.userId.email
      },
      createdAt: note.createdAt
    }));

    res.json(formattedNotes);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Using aggregation, retrieves all notes for the logged-in user with user information (name and email) and allows searching notes by title
router.get('/notes/aggregate', authenticateToken, async (req, res) => {
  try {
    const userId = req.userId;
    const { title } = req.query;

    const matchStage = { userId: new mongoose.Types.ObjectId(userId) };
    if (title) {
      matchStage.title = { $regex: title, $options: 'i' };
    }

    const notes = await Note.aggregate([
      { $match: matchStage },
      {
        $lookup: {
          from: 'users',
          localField: 'userId',
          foreignField: '_id',
          as: 'user'
        }
      },
      { $unwind: '$user' },
      {
        $project: {
          title: 1,
          userId: 1,
          createdAt: 1,
          user: {
            name: '$user.name',
            email: '$user.email'
          }
        }
      }
    ]);

    res.json(notes);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Delete all notes for the logged-in user
router.delete('/notes', authenticateToken, async (req, res) => {
  try {
    const userId = req.userId;

    await Note.deleteMany({ userId });

    res.json({ message: 'Deleted' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
