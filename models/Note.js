const mongoose = require('mongoose');

// Custom validator for title field - must not be entirely uppercase
const titleValidator = {
  validator: function(value) {
    return value !== value.toUpperCase();
  },
  message: 'Title must not be entirely uppercase'
};

const noteSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    validate: titleValidator
  },
  content: {
    type: String,
    required: true
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('Note', noteSchema);
