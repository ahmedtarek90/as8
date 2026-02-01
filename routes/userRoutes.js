const express = require('express');
const router = express.Router();
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const authenticateToken = require('../middleware/auth');
const { encryptPhone } = require('../utils/encryption');

// Signup API
router.post('/users/signup', async (req, res) => {
  try {
    const { name, email, password, phone, age } = req.body;

    // Check if email already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: 'Email already exists.' });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Encrypt phone
    const encryptedPhone = encryptPhone(phone);

    // Create user
    const user = new User({
      name,
      email,
      password: hashedPassword,
      phone: encryptedPhone,
      age
    });

    await user.save();
    res.status(201).json({ message: 'User added successfully.' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Login API
router.post('/users/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    // Find user by email
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    // Check password
    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    // Generate JWT token with userId, expires in 1 hour
    const token = jwt.sign(
      { userId: user._id.toString() },
      process.env.JWT_SECRET || 'your-secret-key',
      { expiresIn: '1h' }
    );

    res.json({ message: 'Login successful', token });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Update logged-in user information (Except Password)
router.patch('/users', authenticateToken, async (req, res) => {
  try {
    const userId = req.userId;
    const { name, email, age } = req.body;

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // If email is being updated, check if it already exists
    if (email && email !== user.email) {
      const existingUser = await User.findOne({ email });
      if (existingUser) {
        return res.status(400).json({ message: 'Email already exists' });
      }
    }

    // Update user fields
    if (name) user.name = name;
    if (email) user.email = email;
    if (age) user.age = age;

    await user.save();
    res.json({ message: 'User updated' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Delete logged-in user
router.delete('/users', authenticateToken, async (req, res) => {
  try {
    const userId = req.userId;

    const user = await User.findByIdAndDelete(userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json({ message: 'User deleted' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get logged-in user data by his ID
router.get('/users', authenticateToken, async (req, res) => {
  try {
    const userId = req.userId;

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json(user);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
