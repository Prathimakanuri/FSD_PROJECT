const express = require('express');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const Expense = require('../models/Expense');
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

// Add expense
router.post('/add', verifyToken, async (req, res) => {
  try {
    console.log('Received expense data:', req.body); // Debug log
    const { title, amount, paidByName, membersNames, category } = req.body;

    // Validation
    if (!title || !amount || !paidByName || !membersNames || membersNames.length === 0 || !category) {
      return res.status(400).json({ error: 'All fields are required' });
    }

    // Function to get or create user by name
    const getOrCreateUser = async (name) => {
      let user = await User.findOne({ name });
      if (!user) {
        let dummyEmail = `${name.toLowerCase().replace(/\s+/g, '')}@dummy.com`;
        let counter = 1;
        while (await User.findOne({ email: dummyEmail })) {
          dummyEmail = `${name.toLowerCase().replace(/\s+/g, '')}${counter}@dummy.com`;
          counter++;
        }
        const hashedPassword = await bcrypt.hash('defaultpass', 10);
        user = new User({ name, email: dummyEmail, password: hashedPassword });
        await user.save();
        console.log(`Created new user: ${name}`);
      }
      return user._id;
    };

    // Get or create paidBy user
    const paidBy = await getOrCreateUser(paidByName);

    // Get or create members users
    const members = [];
    for (let name of membersNames) {
      const userId = await getOrCreateUser(name.trim());
      members.push(userId);
    }

    const expense = new Expense({
      title,
      amount: Number(amount),
      paidBy,
      members,
      category,
    });
    await expense.save();
    console.log('Expense saved:', expense); // Debug log
    res.status(201).json({ message: 'Expense added successfully', expense });
  } catch (error) {
    console.error('Error saving expense:', error); // Debug log
    res.status(400).json({ error: error.message });
  }
});

// Get all expenses or by category
router.get('/', verifyToken, async (req, res) => {
  try {
    const filter = {};
    if (req.query.category) filter.category = req.query.category;
    const expenses = await Expense.find(filter).populate('paidBy', 'name email').populate('members', 'name email');
    res.json(expenses);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get balance summary
router.get('/balances', verifyToken, async (req, res) => {
  try {
    const expenses = await Expense.find({}).populate('paidBy', 'name').populate('members', 'name');
    const balance = {};
    expenses.forEach(exp => {
      const splitAmount = exp.amount / exp.members.length;
      exp.members.forEach(member => {
        if (!balance[member._id]) balance[member._id] = { name: member.name, balance: 0 };
        balance[member._id].balance -= splitAmount;
      });
      if (!balance[exp.paidBy._id]) balance[exp.paidBy._id] = { name: exp.paidBy.name, balance: 0 };
      balance[exp.paidBy._id].balance += splitAmount;
    });
    const result = Object.values(balance);
    res.json(result);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get balances for a group
router.get('/balances/:groupId', verifyToken, async (req, res) => {
  try {
    const expenses = await Expense.find({ groupId: req.params.groupId }).populate('paidBy', 'name').populate('splitBetween', 'name');
    // Simple balance calculation
    const balances = {};
    expenses.forEach(expense => {
      const splitAmount = expense.amount / expense.splitBetween.length;
      expense.splitBetween.forEach(user => {
        if (!balances[user._id]) balances[user._id] = { name: user.name, owes: 0 };
        balances[user._id].owes += splitAmount;
      });
      if (!balances[expense.paidBy._id]) balances[expense.paidBy._id] = { name: expense.paidBy.name, owes: 0 };
      balances[expense.paidBy._id].owes -= expense.amount;
    });
    res.json(Object.values(balances));
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get detailed balance settlements
router.get('/settlements', verifyToken, async (req, res) => {
  try {
    const expenses = await Expense.find({}).populate('paidBy', 'name').populate('members', 'name');
    const balances = {};
    const settlements = [];

    // Calculate net balances
    expenses.forEach(exp => {
      const splitAmount = exp.amount / exp.members.length;
      exp.members.forEach(member => {
        if (!balances[member._id]) balances[member._id] = { name: member.name, balance: 0 };
        balances[member._id].balance -= splitAmount;
      });
      if (!balances[exp.paidBy._id]) balances[exp.paidBy._id] = { name: exp.paidBy.name, balance: 0 };
      balances[exp.paidBy._id].balance += exp.amount - splitAmount; // Paid amount minus their share
    });

    // Convert to settlements
    const creditors = Object.values(balances).filter(b => b.balance > 0.01).sort((a, b) => b.balance - a.balance);
    const debtors = Object.values(balances).filter(b => b.balance < -0.01).sort((a, b) => a.balance - b.balance);

    let i = 0, j = 0;
    while (i < creditors.length && j < debtors.length) {
      const creditor = creditors[i];
      const debtor = debtors[j];
      const amount = Math.min(creditor.balance, -debtor.balance);

      settlements.push({
        from: debtor.name,
        to: creditor.name,
        amount: Math.round(amount * 100) / 100
      });

      creditor.balance -= amount;
      debtor.balance += amount;

      if (creditor.balance < 0.01) i++;
      if (debtor.balance > -0.01) j++;
    }

    res.json(settlements);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get expenses for a group
router.get('/expenses/:groupId', verifyToken, async (req, res) => {
  try {
    const expenses = await Expense.find({ groupId: req.params.groupId }).populate('paidBy', 'name').populate('splitBetween', 'name');
    res.json(expenses);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

module.exports = router;