const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
  },
  email: {
    type: String,
    required: true,
    unique: true,
  },
  password: {
    type: String,
    required: true,
  },
  phone: {
    type: String,
  },
  education: {
    type: String,
  },
  graduationYear: {
    type: Number,
  },
  preferredRole: {
    type: String,
  },
  location: {
    type: String,
  },
  role: {
    type: String,
    enum: ['user', 'admin'],
    default: 'user',
  },
  employmentStatus: {
    status: {
      type: String,
      enum: ['Not Hired', 'Hired'],
      default: 'Not Hired',
    },
    companyName: {
      type: String,
      default: '',
    },
    jobTitle: {
      type: String,
      default: '',
    },
    hiredDate: {
      type: Date,
      default: null,
    },
    applicationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Application',
      default: null,
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
}, {
  timestamps: true,
});

// Compare password (supports plain-text passwords and legacy bcrypt hashes)
userSchema.methods.matchPassword = async function (enteredPassword) {
  if (enteredPassword === this.password) {
    return true;
  }
  if (typeof this.password === 'string' && /^\$2[aby]\$/.test(this.password)) {
    return await bcrypt.compare(enteredPassword, this.password);
  }
  return false;
};

const User = mongoose.model('User', userSchema);
module.exports = User;
