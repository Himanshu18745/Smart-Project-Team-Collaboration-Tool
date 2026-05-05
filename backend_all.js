// --- backend_all.js ---
// Run with: node backend_all.js

const express = require('express');
const http = require('http');
const mongoose = require('mongoose');
const cors = require('cors');
const dotenv = require('dotenv');
const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcrypt');

dotenv.config();

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: process.env.FRONTEND_URL || 'http://localhost:5173', methods: ['GET', 'POST', 'PUT', 'DELETE'] }
});

app.use(cors());
app.use(express.json());
app.set('io', io);

mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/collab-app')
  .then(() => console.log('Connected to MongoDB'))
  .catch(err => console.error('MongoDB error:', err));

// --- MODELS ---
const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  role: { type: String, enum: ['Admin', 'Member'], default: 'Member' }
}, { timestamps: true });
const User = mongoose.model('User', userSchema);

const projectSchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: { type: String },
  members: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }
}, { timestamps: true });
const Project = mongoose.model('Project', projectSchema);

const taskSchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: { type: String },
  status: { type: String, enum: ['To Do', 'In Progress', 'Done'], default: 'To Do' },
  priority: { type: String, enum: ['Low', 'Medium', 'High'], default: 'Medium' },
  assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  project: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true },
  deadline: { type: Date }
}, { timestamps: true });
const Task = mongoose.model('Task', taskSchema);

// --- MIDDLEWARE ---
const protect = (req, res, next) => {
  let token;
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    try {
      token = req.headers.authorization.split(' ')[1];
      req.user = jwt.verify(token, process.env.JWT_SECRET || 'supersecretkey_change_in_production');
      next();
    } catch (error) { res.status(401).json({ message: 'Not authorized, token failed' }); }
  }
  if (!token) res.status(401).json({ message: 'Not authorized, no token' });
};

// --- ROUTES & CONTROLLERS ---
// Auth Routes
const generateToken = (id, role) => jwt.sign({ id, role }, process.env.JWT_SECRET || 'supersecretkey_change_in_production', { expiresIn: '30d' });

app.post('/api/auth/register', async (req, res) => {
  try {
    const { name, email, password, role } = req.body;
    if (await User.findOne({ email })) return res.status(400).json({ message: 'User already exists' });
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);
    const user = await User.create({ name, email, password: hashedPassword, role: role || 'Member' });
    res.status(201).json({ _id: user._id, name: user.name, email: user.email, role: user.role, token: generateToken(user._id, user.role) });
  } catch (error) { res.status(500).json({ message: error.message }); }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email });
    if (user && (await bcrypt.compare(password, user.password))) {
      res.json({ _id: user._id, name: user.name, email: user.email, role: user.role, token: generateToken(user._id, user.role) });
    } else { res.status(401).json({ message: 'Invalid credentials' }); }
  } catch (error) { res.status(500).json({ message: error.message }); }
});

app.get('/api/auth/me', protect, async (req, res) => {
  try { res.json(await User.findById(req.user.id).select('-password')); } 
  catch (error) { res.status(500).json({ message: error.message }); }
});

// User Routes
app.get('/api/users', protect, async (req, res) => {
  try { res.json(await User.find({}).select('-password')); } 
  catch (error) { res.status(500).json({ message: error.message }); }
});

// Project Routes
app.post('/api/projects', protect, async (req, res) => {
  try {
    const { title, description, members } = req.body;
    const project = await Project.create({ title, description, members: members || [], createdBy: req.user.id });
    if (!project.members.includes(req.user.id)) { project.members.push(req.user.id); await project.save(); }
    res.status(201).json(project);
  } catch (error) { res.status(500).json({ message: error.message }); }
});

app.get('/api/projects', protect, async (req, res) => {
  try { res.json(await Project.find({ members: req.user.id }).populate('members', 'name email').populate('createdBy', 'name')); } 
  catch (error) { res.status(500).json({ message: error.message }); }
});

app.get('/api/projects/:id', protect, async (req, res) => {
  try {
    const project = await Project.findById(req.params.id).populate('members', 'name email').populate('createdBy', 'name');
    if (!project) return res.status(404).json({ message: 'Not found' });
    if (!project.members.some(m => m._id.toString() === req.user.id)) return res.status(403).json({ message: 'Not authorized' });
    res.json(project);
  } catch (error) { res.status(500).json({ message: error.message }); }
});

// Task Routes
app.post('/api/tasks', protect, async (req, res) => {
  try {
    const task = await Task.create({ ...req.body, project: req.body.projectId });
    const populatedTask = await Task.findById(task._id).populate('assignedTo', 'name');
    req.app.get('io').to(req.body.projectId).emit('task_created', populatedTask);
    res.status(201).json(populatedTask);
  } catch (error) { res.status(500).json({ message: error.message }); }
});

app.get('/api/tasks/my', protect, async (req, res) => {
  try { res.json(await Task.find({ assignedTo: req.user.id }).populate('project', 'title')); } 
  catch (error) { res.status(500).json({ message: error.message }); }
});

app.get('/api/tasks/project/:projectId', protect, async (req, res) => {
  try { res.json(await Task.find({ project: req.params.projectId }).populate('assignedTo', 'name')); } 
  catch (error) { res.status(500).json({ message: error.message }); }
});

app.put('/api/tasks/:id', protect, async (req, res) => {
  try {
    const task = await Task.findByIdAndUpdate(req.params.id, req.body, { new: true }).populate('assignedTo', 'name');
    req.app.get('io').to(task.project.toString()).emit('task_updated', task);
    res.json(task);
  } catch (error) { res.status(500).json({ message: error.message }); }
});

app.delete('/api/tasks/:id', protect, async (req, res) => {
  try {
    const task = await Task.findById(req.params.id);
    await task.deleteOne();
    req.app.get('io').to(task.project.toString()).emit('task_deleted', task._id);
    res.json({ message: 'Task removed' });
  } catch (error) { res.status(500).json({ message: error.message }); }
});

// --- SOCKET.IO ---
io.on('connection', (socket) => {
  socket.on('join_project', (projectId) => socket.join(projectId));
});

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => console.log(`Server running on port ${PORT}`));
