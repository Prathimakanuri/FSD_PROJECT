const express = require('express');
const jwt = require('jsonwebtoken');
const Group = require('../models/Group');
const User = require('../models/User');

const router = express.Router();

// Middleware to verify JWT
const verifyToken = (req, res, next) => {
  const token = req.header('Authorization')?.replace('Bearer ', '');
  if (!token) return res.status(401).json({ error: 'Access denied' });
  try {
    const verified = jwt.verify(token, process.env.JWT_SECRET);
    req.user = verified;
    next();
  } catch (error) {
    res.status(400).json({ error: 'Invalid token' });
  }
};

// Create group
router.post('/create-group', verifyToken, async (req, res) => {
  try {
    const { name, members } = req.body;
    const group = new Group({ name, members: [req.user.id, ...members] });
    await group.save();
    res.status(201).json(group);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get groups for user
router.get('/groups', verifyToken, async (req, res) => {
  try {
    const groups = await Group.find({ members: req.user.id }).populate('members', 'name email');
    res.json(groups);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get group by id
router.get('/group/:id', verifyToken, async (req, res) => {
  try {
    const group = await Group.findById(req.params.id).populate('members', 'name email');
    if (!group) return res.status(404).json({ error: 'Group not found' });
    res.json(group);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

module.exports = router;